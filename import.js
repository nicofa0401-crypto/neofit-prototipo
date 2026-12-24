// Lê treinos exportados por relógios e outros aplicativos. O arquivo é aberto no aparelho e nada é enviado para fora.
// Aceita CSV (Hevy, Strong, Fitbod, listas de atividades), FIT, TCX, GPX, a exportação do Apple Saúde e ZIP com esses arquivos.
const Importer=(() => {
  const node=typeof module!=='undefined';
  const W=node?require('./workout.js'):Workout, L=node?require('./library.js'):Library, R=node?require('./records.js'):Records;
  const MB=1048576, MAX_FILE=30*MB, MAX_ZIP=4000*MB, MAX_ENTRIES=5000, MAX_SESSIONS=5000, MAX_LOG=1000, DAY=864e5;
  const plain=L.plain;
  const fail=text=>{throw Error(text);};

  /* ---------- números, datas e durações ---------- */
  // Vírgula seguida de três casas separa milhar só quando o campo não tem decimais, como calorias.
  function number(text,whole=false) {
    let clean=String(text ?? '').trim().replace(/\s/g,'');
    if(!clean || !/^-?[\d.,]+$/.test(clean))return null;
    const comma=clean.lastIndexOf(','), dot=clean.lastIndexOf('.');
    if(comma>=0 && dot>=0)clean=comma>dot?clean.replace(/\./g,'').replace(',','.'):clean.replace(/,/g,'');
    else if(comma>=0)clean=whole && /^\d{1,3}(,\d{3})+$/.test(clean)?clean.replace(/,/g,''):clean.replace(',','.');
    else if(whole && /^\d{1,3}(\.\d{3})+$/.test(clean))clean=clean.replace(/\./g,'');
    const value=Number(clean);
    return Number.isFinite(value)?value:null;
  }
  const MONTHS={jan:1,feb:2,fev:2,mar:3,apr:4,abr:4,may:5,mai:5,jun:6,jul:7,aug:8,ago:8,sep:9,set:9,oct:10,out:10,nov:11,dec:12,dez:12};
  // Sem fuso no arquivo, a hora vale como hora local. monthFirst segue a ordem usada pelo próprio arquivo.
  function date(text,monthFirst=false) {
    const value=String(text ?? '').trim();
    const build=(y,mo,d,h=0,mi=0,s=0,half)=>{
      let hour=Number(h);
      if(half)hour=hour%12+(/p/i.test(half)?12:0);
      const [year,month,day]=[y,mo,d].map(Number), at=new Date(year,month-1,day,hour,Number(mi),Number(s));
      return at.getFullYear()===year && at.getMonth()===month-1 && at.getDate()===day?at.getTime():null;
    };
    let m=/^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d?):(\d\d)(?::(\d\d)(?:\.\d+)?)?)?\s*(Z|[+-]\d\d:?\d\d)?$/.exec(value);
    if(m) {
      if(!m[7])return build(...m.slice(1,7));
      const zone=m[7]==='Z'?'Z':m[7].slice(0,3)+':'+m[7].slice(-2);
      const at=Date.parse(`${m[1]}-${m[2]}-${m[3]}T${(m[4] || '0').padStart(2,'0')}:${m[5] || '00'}:${m[6] || '00'}${zone}`);
      return Number.isFinite(at)?at:null;
    }
    const clock='(?:,?\\s*(?:às\\s*)?(\\d\\d?):(\\d\\d)(?::(\\d\\d))?\\s*([ap]\\.?m\\.?)?)?$';
    m=new RegExp('^(\\d\\d?)(?: de)? ([a-zç]{3})[a-zç]*\\.?(?: de)?,? (\\d{4})'+clock,'i').exec(value);
    if(m && MONTHS[m[2].toLowerCase()])return build(m[3],MONTHS[m[2].toLowerCase()],m[1],...m.slice(4));
    m=new RegExp('^([a-z]{3})[a-z]*\\.? (\\d\\d?),? (\\d{4})'+clock,'i').exec(value);
    if(m && MONTHS[m[1].toLowerCase()])return build(m[3],MONTHS[m[1].toLowerCase()],m[2],...m.slice(4));
    m=new RegExp('^(\\d\\d?)[/.-](\\d\\d?)[/.-](\\d{4})'+clock,'i').exec(value);
    if(m)return monthFirst?build(m[3],m[1],m[2],...m.slice(4)):build(m[3],m[2],m[1],...m.slice(4));
    return null;
  }
  function duration(text) {
    const value=String(text ?? '').trim().toLowerCase();
    let m=/^(?:(\d+):)?(\d+):(\d+)(?:[.,]\d+)?$/.exec(value);
    if(m)return ((Number(m[1] || 0)*60+Number(m[2]))*60+Number(m[3]))*1000;
    m=/^(?:(\d+)\s*h(?:r|rs|oras?)?)?\s*(?:(\d+)\s*m(?:in)?)?\s*(?:(\d+)\s*s(?:ec|eg)?)?$/.exec(value);
    if(m && value)return ((Number(m[1] || 0)*60+Number(m[2] || 0))*60+Number(m[3] || 0))*1000;
    const seconds=number(value);
    return seconds===null?null:Math.round(seconds*1000);
  }

  /* ---------- montagem da sessão ---------- */
  const EQUIPMENT={barbell:'barra',dumbbell:'halteres',dumbbells:'halteres',cable:'polia',machine:'máquina',bodyweight:'peso do corpo',kettlebell:'kettlebell',
    band:'elástico','smith machine':'smith','weighted bodyweight':'peso do corpo','assisted bodyweight':'peso do corpo',plate:'anilha'};
  // O mesmo exercício com outro nome precisa cair no nome da biblioteca, para o progresso continuar de onde parou.
  function exercise(name) {
    const text=String(name).trim().slice(0,200), [,base,inside]=/^(.*?)\s*\(([^()]*)\)\s*$/.exec(text) || [];
    const eq=EQUIPMENT[plain(inside || '')], known=L.find(text) || (base && [L.find(`${inside} ${base}`),L.find(base)].find(item=>item && (!eq || item.eq===eq)));
    return known?{n:known.n,eq:known.eq}:{n:text,eq:eq || 'livre'};
  }
  const amount=seconds=>seconds>=600?{reps:Math.round(seconds/60),unit:'min'}:{reps:Math.max(1,Math.round(seconds)),unit:'s'};
  const round=(value,places=0)=>value==null?null:Number(value.toFixed(places));
  // Devolve null quando o registro não tem dados suficientes para virar um treino.
  function session({app,title,startedAt,durationMs=0,sets=[],activity=null},now=Date.now()) {
    if(!Number.isFinite(startedAt) || startedAt<Date.UTC(1990,0,1) || startedAt>now+DAY)return null;
    const order=new Map();
    for(const set of sets) {
      if(!order.has(set.n))order.set(set.n,[]);
      order.get(set.n).push(set);
    }
    // Séries alternadas de dois exercícios ficam juntas na revisão.
    const log=[...order.values()].flatMap((list,i)=>list.map(({n,eq,kg,reps,unit},j)=>({i,set:j+1,n,eq,kg,reps,...(unit?{unit}:{})})));
    if((!log.length && !activity) || log.length>MAX_LOG)return null;
    const name=String(title || '').trim().slice(0,200) || activity?.kind || 'Treino importado';
    const extra=activity && {kind:activity.kind.slice(0,60),distance:round(activity.distance),hr:round(activity.hr) || null,kcal:round(activity.kcal)};
    const item={id:'imp-'+R.hash([app,Math.floor(startedAt/1000),name]),title:name,day:W.localDay(startedAt),startedAt,
      durationMs:Math.min(Math.max(0,Math.round(durationMs || 0)),7*DAY),track:true,partial:false,log,...(extra?{activity:extra}:{}),from:{app,at:0}};
    return R.clean('session:'+item.id,item) ?? null;
  }
  const result=(app,extra={})=>({app,sessions:[],warmup:0,ignored:0,unit:null,...extra});
  const add=(into,item)=>{if(item)into.sessions.push(item);else into.ignored++;};

  /* ---------- atividades ---------- */
  // [termo procurado no nome original, nome mostrado]. A ordem importa: os mais específicos vêm antes.
  const KINDS=[['strength','Musculação'],['weight','Musculação'],['força','Musculação'],['forca','Musculação'],['musculacao','Musculação'],['treadmill','Corrida na esteira'],['esteira','Corrida na esteira'],
    ['trail run','Corrida em trilha'],['run','Corrida'],['corrida','Corrida'],['indoor cycling','Bicicleta ergométrica'],['spin','Bicicleta ergométrica'],['cycl','Bicicleta'],['bik','Bicicleta'],['ride','Bicicleta'],
    ['ciclismo','Bicicleta'],['bicicleta','Bicicleta'],['pedalada','Bicicleta'],['swim','Natação'],['natacao','Natação'],['hik','Trilha a pé'],['trilha','Trilha a pé'],['walk','Caminhada'],['caminhada','Caminhada'],
    ['row','Remo'],['remo','Remo'],['elliptical','Elíptico'],['eliptico','Elíptico'],['stair','Escada'],['yoga','Yoga'],['ioga','Yoga'],['pilates','Pilates'],['high intensity','Treino intervalado'],['hiit','Treino intervalado'],
    ['cross training','Treino funcional'],['crossfit','CrossFit'],['functional','Treino funcional'],['core','Abdômen'],['danc','Dança'],['soccer','Futebol'],['futebol','Futebol'],['tennis','Tênis'],['tenis','Tênis'],
    ['basketball','Basquete'],['basquete','Basquete'],['volleyball','Vôlei'],['volei','Vôlei'],['boxing','Boxe'],['martial','Artes marciais'],['jump rope','Pular corda'],['flexibility','Alongamento'],['cooldown','Volta à calma'],
    ['cardio','Cardio'],['fitness equipment','Academia'],['training','Treino'],['treino','Treino'],['workout','Treino']];
  function kindOf(text) {
    const name=plain(String(text || '').replace(/([a-z])([A-Z])/g,'$1 $2'));
    return KINDS.find(([part])=>name.includes(plain(part)))?.[1] || 'Atividade';
  }

  /* ---------- CSV ---------- */
  function table(text) {
    const first=text.split(/\r?\n/,1)[0].replace(/"[^"]*"/g,'');
    const mark=[',',';','\t'].map(c=>[c,first.split(c).length]).sort((a,b)=>b[1]-a[1])[0][0];
    const rows=[];
    let row=[], cell='', quoted=false;
    for(let i=0;i<text.length;i++) {
      const c=text[i];
      if(quoted) {
        if(c!=='"')cell+=c;
        else if(text[i+1]==='"') {cell+='"';i++;}
        else quoted=false;
      } else if(c==='"' && !cell)quoted=true;
      else if(c===mark) {row.push(cell);cell='';}
      else if(c==='\n' || c==='\r') {
        if(c==='\r' && text[i+1]==='\n')i++;
        row.push(cell);cell='';
        if(row.some(v=>v.trim()))rows.push(row);
        row=[];
      } else cell+=c;
    }
    row.push(cell);
    if(row.some(v=>v.trim()))rows.push(row);
    return rows;
  }
  const COLUMNS={
    exercise:['exercise title','exercise name','exercise','exercicio','nome do exercicio'],
    start:['start time','activity date','date','data','data da atividade','inicio'],end:['end time','fim'],
    title:['title','workout name','activity name','workout','titulo','nome da atividade','treino'],
    length:['duration','workout duration','duration sec','duracao','moving time','elapsed time','time','tempo','tempo decorrido'],
    order:['set order','set index'],type:['set type'],warmup:['iswarmup','is warmup','warmup'],
    kg:['weight kg','peso kg','carga kg'],lb:['weight lbs','weight lb'],weight:['weight','peso','carga'],weightUnit:['weight unit'],
    reps:['reps','repetitions','repeticoes'],seconds:['duration seconds','seconds','duration s','segundos'],
    km:['distance km'],miles:['distance miles','distance mi'],meters:['distance m','distance meters'],distance:['distance','distancia'],distanceUnit:['distance unit'],
    kind:['activity type','tipo de atividade'],hr:['avg hr','average heart rate','fc media','frequencia cardiaca media'],kcal:['calories','calorias']
  };
  function csv(text,into) {
    const [header,...rows]=table(text.replace(/^\ufeff/,''));
    if(!header || !rows.length)fail('O arquivo não traz treinos.');
    const names=header.map(plain), at={};
    for(const [key,list] of Object.entries(COLUMNS)) {
      const found=list.map(name=>names.indexOf(name)).find(i=>i>=0);
      if(found!==undefined)at[key]=found;
    }
    const has=key=>at[key]!==undefined, cell=(row,key)=>has(key)?(row[at[key]] ?? '').trim():'';
    if(!has('start') || !(has('exercise') || has('kind')))fail('Não reconheci as colunas. Use o arquivo exportado pelo aplicativo, sem editar.');
    // Datas como 05/13/2026 mostram que o arquivo usa mês antes do dia.
    const parts=rows.map(row=>/^(\d\d?)[/.-](\d\d?)[/.-]\d{4}/.exec(cell(row,'start'))).filter(Boolean);
    const monthFirst=parts.some(p=>Number(p[2])>12) && !parts.some(p=>Number(p[1])>12);
    const when=(row,key)=>date(cell(row,key),monthFirst);
    if(!has('exercise')) {
      into.app=names.includes('activity id')?'Strava':names.some(n=>['favorite','favorito'].includes(n))?'Garmin':'Lista de atividades';
      // O Strava grava a lista no horário universal.
      const shift=at=>{const d=new Date(at);return into.app==='Strava'?Date.UTC(d.getFullYear(),d.getMonth(),d.getDate(),d.getHours(),d.getMinutes(),d.getSeconds()):at;};
      for(const row of rows) {
        const kind=kindOf(cell(row,'kind')), distance=number(cell(row,'distance'));
        // As listas trazem quilômetros. A natação em piscina vem em metros.
        const meters=distance===null?null:kind==='Natação' && distance>50?distance:distance*1000;
        add(into,session({app:into.app,title:cell(row,'title'),startedAt:shift(when(row,'start') ?? NaN),durationMs:duration(cell(row,'length')),
          activity:{kind,distance:meters || null,hr:number(cell(row,'hr')),kcal:number(cell(row,'kcal'),true)}}));
      }
      return into;
    }
    into.app=has('type') && names.includes('exercise title')?'Hevy':has('order') && names.includes('workout name')?'Strong':has('warmup')?'Fitbod':'Arquivo CSV';
    const groups=new Map();
    for(const row of rows) {
      const start=when(row,'start'), name=cell(row,'exercise');
      if(start===null) {into.ignored++;continue;}
      const key=start+'|'+cell(row,'title');
      if(!groups.has(key))groups.set(key,{app:into.app,title:cell(row,'title'),startedAt:start,sets:[],distance:0,last:start,
        durationMs:has('end') && when(row,'end')!==null?when(row,'end')-start:has('length')?duration(cell(row,'length')):0});
      const group=groups.get(key), order=plain(cell(row,'order')), type=plain(cell(row,'type'));
      if(!name || /^(rest timer|note|descanso)$/.test(order))continue;
      if(order==='w' || /^(warmup|warm up)$/.test(type) || /^(true|1|yes)$/.test(plain(cell(row,'warmup')))) {into.warmup++;continue;}
      const kg=number(cell(row,'kg')), lb=number(cell(row,'lb')), raw=number(cell(row,'weight')), unit=plain(cell(row,'weightUnit'));
      const pounds=lb!==null?lb:raw!==null && /^lb/.test(unit)?raw:null;
      let load=kg ?? (pounds===null?raw:pounds*0.45359237);
      if(kg===null && pounds===null && raw && !/^kg/.test(unit))into.unit='?';
      const reps=number(cell(row,'reps')), seconds=number(cell(row,'seconds'));
      const far=(number(cell(row,'km')) ?? 0)*1000+(number(cell(row,'miles')) ?? 0)*1609.344+(number(cell(row,'meters')) ?? 0)+
        (number(cell(row,'distance')) ?? 0)*(/^mi/.test(plain(cell(row,'distanceUnit')))?1609.344:/^m$|^met/.test(plain(cell(row,'distanceUnit')))?1:1000);
      group.distance+=far;
      if(reps>=1)group.sets.push({...exercise(name),kg:round(Math.max(0,load ?? 0),2),reps:Math.round(reps)});
      else if(seconds>=1)group.sets.push({...exercise(name),kg:0,...amount(seconds)});
      else if(!far)into.ignored++;
    }
    for(const {distance,...group} of groups.values()) {
      const timed=group.sets.every(s=>s.unit);
      if(!group.sets.length && !distance)continue;
      add(into,session({...group,activity:distance && timed?{kind:group.sets[0]?.n || 'Atividade',distance,hr:null,kcal:null}:null}));
    }
    return into;
  }

  /* ---------- TCX e GPX ---------- */
  const unescape=text=>text.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&(lt|gt|quot|apos|amp|#\d+);/g,(all,code)=>
    ({lt:'<',gt:'>',quot:'"',apos:"'",amp:'&'})[code] ?? String.fromCodePoint(Math.min(0x10ffff,Number(code.slice(1)))));
  const tag=(xml,name)=>{const m=new RegExp(`<(?:\\w+:)?${name}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${name}>`).exec(xml);return m?unescape(m[1]).trim():null;};
  const blocks=(xml,name)=>[...xml.matchAll(new RegExp(`<${name}(\\s[^>]*)?>([\\s\\S]*?)</${name}>`,'g'))];
  function tcx(xml,into) {
    into.app='Arquivo TCX';
    for(const [,attributes,inner] of blocks(xml,'Activity')) {
      const kind=kindOf(/Sport="([^"]*)"/.exec(attributes || '')?.[1]);
      let seconds=0, distance=0, kcal=0, beats=0, timed=0;
      // Os pontos do percurso ficam de fora. Só os totais de cada volta interessam.
      for(const [,,lap] of blocks(inner.replace(/<Track>[\s\S]*?<\/Track>/g,''),'Lap')) {
        const time=number(tag(lap,'TotalTimeSeconds')) ?? 0, hr=number(tag(lap,'AverageHeartRateBpm')?.replace(/<[^>]*>/g,''));
        seconds+=time;distance+=number(tag(lap,'DistanceMeters')) ?? 0;kcal+=number(tag(lap,'Calories')) ?? 0;
        if(hr) {beats+=hr*time;timed+=time;}
      }
      add(into,session({app:into.app,title:'',startedAt:date(tag(inner,'Id')) ?? NaN,durationMs:seconds*1000,
        activity:{kind,distance:distance || null,hr:timed?beats/timed:null,kcal:kcal || null}}));
    }
    return into;
  }
  function gpx(xml,into) {
    into.app='Arquivo GPX';
    const rad=Math.PI/180;
    for(const [,,track] of blocks(xml,'trk')) {
      let first=null, last=null, distance=0, beats=0, count=0;
      for(const [,,segment] of blocks(track,'trkseg')) {
        let before=null;
        for(const [,where,inner] of blocks(segment,'trkpt')) {
          const lat=number(/lat="([^"]*)"/.exec(where)?.[1]), lon=number(/lon="([^"]*)"/.exec(where)?.[1]), time=date(tag(inner,'time')), hr=number(tag(inner,'hr'));
          if(time!==null) {first??=time;last=time;}
          if(hr) {beats+=hr;count++;}
          if(lat===null || lon===null)continue;
          if(before) {
            const a=Math.sin((lat-before[0])*rad/2)**2+Math.cos(lat*rad)*Math.cos(before[0]*rad)*Math.sin((lon-before[1])*rad/2)**2;
            distance+=12742000*Math.asin(Math.min(1,Math.sqrt(a)));
          }
          before=[lat,lon];
        }
      }
      const kind=kindOf(tag(track,'type') || tag(track,'name'));
      add(into,session({app:into.app,title:tag(track,'name'),startedAt:first ?? NaN,durationMs:last-first,
        activity:{kind,distance:distance || null,hr:count?beats/count:null,kcal:null}}));
    }
    return into;
  }

  /* ---------- Apple Saúde ---------- */
  // O arquivo pode passar de 1 GB. A leitura segue em pedaços e guarda só os trechos de treino.
  async function apple(stream,into) {
    into.app='Apple Saúde';
    const reader=stream.pipeThrough(new TextDecoderStream()).getReader();
    let text='';
    for(;;) {
      const {done,value}=await reader.read();
      text+=value || '';
      for(;;) {
        const start=text.indexOf('<Workout ');
        if(start<0) {text=text.slice(-9);break;}
        const open=text.indexOf('>',start);
        const end=open<0?-1:text[open-1]==='/'?open+1:text.indexOf('</Workout>',open);
        if(end<0) {
          text=text.slice(start);
          if(text.length>20*MB)fail('O arquivo do Apple Saúde está danificado.');
          break;
        }
        workout(text.slice(start,end),into);
        text=text.slice(end);
      }
      if(done)return into;
    }
  }
  function workout(xml,into) {
    const read=(source,name)=>{const m=new RegExp(`\\s${name}="([^"]*)"`).exec(source);return m && unescape(m[1]);};
    const head=xml.slice(0,xml.indexOf('>')), kind=read(head,'workoutActivityType')?.replace('HKWorkoutActivityType','');
    const startedAt=date(read(head,'startDate')), endedAt=date(read(head,'endDate'));
    let distance=number(read(head,'totalDistance')), distanceUnit=read(head,'totalDistanceUnit');
    let kcal=number(read(head,'totalEnergyBurned')), hr=null;
    for(const [stats] of xml.matchAll(/<WorkoutStatistics [^>]*>/g)) {
      const type=read(stats,'type') || '';
      if(type.includes('Distance')) {distance=number(read(stats,'sum'));distanceUnit=read(stats,'unit');}
      if(type.includes('ActiveEnergyBurned'))kcal=number(read(stats,'sum'));
      if(type.endsWith('HeartRate'))hr=number(read(stats,'average'));
    }
    const length=number(read(head,'duration')), scale={min:60000,s:1000,hr:36e5}[read(head,'durationUnit') || 'min'] ?? 60000;
    add(into,session({app:into.app,startedAt:startedAt ?? NaN,durationMs:length===null?endedAt-startedAt:length*scale,
      activity:{kind:kindOf(kind),distance:distance?distance*({km:1000,mi:1609.344,m:1,yd:.9144}[distanceUnit] ?? 1000):null,hr,kcal:kcal || null}}));
  }

  /* ---------- FIT ---------- */
  const SPORTS={1:'running',2:'cycling',4:'fitness equipment',5:'swimming',6:'basketball',7:'soccer',8:'tennis',10:'training',11:'walking',15:'rowing',17:'hiking',47:'boxing',62:'hiit'};
  const SUBSPORTS={1:'treadmill',3:'trail run',6:'indoor cycling',14:'rowing',15:'elliptical',16:'stair',19:'flexibility',20:'strength',26:'cardio',43:'yoga',44:'pilates'};
  // O relógio registra a família do movimento, não a variação. Os nomes seguem esse limite.
  const MOVES=['Supino','Panturrilha','Cardio','Caminhada com carga','Rotação com carga','Core','Abdominal','Rosca','Levantamento terra','Crucifixo','Elevação de quadril','Estabilidade de quadril',
    'Balanço de quadril','Extensão lombar','Elevação lateral','Flexão de pernas','Elevação de pernas','Afundo','Levantamento olímpico','Prancha','Salto','Barra fixa','Flexão de braço','Remada','Desenvolvimento',
    'Estabilidade de ombro','Encolhimento','Abdominal completo','Agachamento','Corpo todo','Extensão de tríceps','Aquecimento','Corrida'];
  function fit(data,into) {
    into.app='Arquivo FIT';
    const view=new DataView(data.buffer,data.byteOffset,data.byteLength), size=view.getUint8(0);
    if(data.length<14 || String.fromCharCode(...data.subarray(8,12))!=='.FIT')fail('O arquivo FIT está danificado.');
    const end=Math.min(data.length,size+view.getUint32(4,true)), kinds=new Map(), sessions=[], sets=[];
    // Tipos de dado do formato: tamanho, leitura e valor usado para "sem informação".
    const TYPES={0:[1,'getUint8',0xff],1:[1,'getInt8',0x7f],2:[1,'getUint8',0xff],0x83:[2,'getInt16',0x7fff],0x84:[2,'getUint16',0xffff],0x85:[4,'getInt32',0x7fffffff],0x86:[4,'getUint32',0xffffffff],
      0x0a:[1,'getUint8',0],0x8b:[2,'getUint16',0],0x8c:[4,'getUint32',0]};
    let at=size;
    while(at<end) {
      const head=view.getUint8(at++), compressed=head&0x80, local=compressed?head>>5&3:head&15;
      if(!compressed && head&0x40) {
        const little=view.getUint8(at+1)===0, number=view.getUint16(at+2,little), count=view.getUint8(at+4), fields=[];
        at+=5;
        for(let i=0;i<count;i++,at+=3)fields.push([view.getUint8(at),view.getUint8(at+1),view.getUint8(at+2)]);
        if(head&0x20) {
          const extra=view.getUint8(at++);
          for(let i=0;i<extra;i++,at+=3)fields.push([null,view.getUint8(at+1),0]);
        }
        kinds.set(local,{little,number,fields});
        continue;
      }
      const kind=kinds.get(local) || fail('O arquivo FIT está danificado.'), values={};
      for(const [name,length,type] of kind.fields) {
        const rule=TYPES[type];
        if(name!==null && rule && length>=rule[0] && (kind.number===18 || kind.number===225)) {
          const value=view[rule[1]](at,kind.little);
          if(value!==rule[2])values[name]=value;
        }
        at+=length;
      }
      if(kind.number===18)sessions.push(values);
      if(kind.number===225)sets.push(values);
    }
    if(!sessions.length)fail('O arquivo FIT não traz um treino concluído.');
    const time=value=>value===undefined?NaN:(value+631065600)*1000;
    sessions.forEach((s,i)=>{
      const from=s[2], until=sessions[i+1]?.[2] ?? Infinity;
      const own=sets.filter(x=>x[5]===1 && (sessions.length===1 || (x[6]>=from && x[6]<until)));
      const known=SUBSPORTS[s[6]] || SPORTS[s[5]], strength=s[6]===20 || own.some(x=>x[3]);
      add(into,session({app:into.app,startedAt:time(from),durationMs:s[8] ?? s[7],
        sets:own.flatMap(x=>{
          const n=MOVES[x[7]] || 'Exercício não identificado', kg=round((x[4] ?? 0)/16,2);
          return x[3]?[{...exercise(n),kg,reps:x[3]}]:x[0]>=1000?[{...exercise(n),kg:0,...amount(x[0]/1000)}]:[];
        }),
        activity:{kind:strength?'Musculação':kindOf(known),distance:s[9]?s[9]/100:null,hr:s[16] ?? null,kcal:s[11] || null}}));
    });
    return into;
  }

  /* ---------- ZIP ---------- */
  const slice=async (blob,from,to)=>new DataView(await blob.slice(from,to).arrayBuffer());
  async function entries(blob) {
    const start=Math.max(0,blob.size-65557), tail=await slice(blob,start,blob.size);
    let at=tail.byteLength-22;
    while(at>=0 && tail.getUint32(at,true)!==0x06054b50)at--;
    if(at<0)fail('O arquivo ZIP está danificado.');
    const count=tail.getUint16(at+10,true), size=tail.getUint32(at+12,true), offset=tail.getUint32(at+16,true);
    if(offset===0xffffffff || count===0xffff)fail('Este ZIP é grande demais. Extraia e escolha só o arquivo de treinos.');
    const list=[], view=await slice(blob,offset,offset+size), decoder=new TextDecoder();
    for(let i=0,p=0;i<count && p+46<=view.byteLength;i++) {
      if(view.getUint32(p,true)!==0x02014b50)break;
      const [name,extra,comment]=[28,30,32].map(o=>view.getUint16(p+o,true));
      list.push({name:decoder.decode(new Uint8Array(view.buffer,p+46,name)),method:view.getUint16(p+10,true),flags:view.getUint16(p+8,true),
        packed:view.getUint32(p+20,true),size:view.getUint32(p+24,true),offset:view.getUint32(p+42,true)});
      p+=46+name+extra+comment;
    }
    return list;
  }
  async function unpack(blob,entry) {
    if(entry.flags&1)fail('O arquivo ZIP tem senha.');
    const head=await slice(blob,entry.offset,entry.offset+30), from=entry.offset+30+head.getUint16(26,true)+head.getUint16(28,true);
    const raw=blob.slice(from,from+entry.packed).stream();
    if(entry.method===0)return raw;
    if(entry.method!==8)fail('Este tipo de ZIP não é aceito.');
    return raw.pipeThrough(new DecompressionStream('deflate-raw'));
  }
  // O tamanho informado no arquivo pode ser falso, então a contagem acontece durante a leitura.
  async function collect(stream,max=MAX_FILE) {
    const chunks=[], reader=stream.getReader();
    let size=0;
    for(;;) {
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.length;
      if(size>max) {await reader.cancel();fail('O arquivo é grande demais.');}
      chunks.push(value);
    }
    const all=new Uint8Array(size);
    let at=0;
    for(const chunk of chunks) {all.set(chunk,at);at+=chunk.length;}
    return all;
  }
  function decode(data) {
    if(data[0]===0xff && data[1]===0xfe)return new TextDecoder('utf-16le').decode(data);
    try {return new TextDecoder('utf-8',{fatal:true}).decode(data);} catch {return new TextDecoder('windows-1252').decode(data);}
  }
  const TYPE=/\.(csv|fit|tcx|gpx|xml)(\.gz)?$/i;
  async function single(name,stream) {
    const [,type,packed]=TYPE.exec(name) || fail('Este tipo de arquivo não é aceito. Use CSV, FIT, TCX, GPX, XML ou ZIP.');
    const source=packed?stream.pipeThrough(new DecompressionStream('gzip')):stream, kind=type.toLowerCase();
    if(kind==='xml')return apple(source,result('Apple Saúde'));
    const data=await collect(source);
    if(!data.length)fail('O arquivo está vazio.');
    const into=result('');
    try {return kind==='fit'?fit(data,into):kind==='csv'?csv(decode(data),into):kind==='tcx'?tcx(decode(data),into):gpx(decode(data),into);}
    catch(error) {throw error instanceof RangeError?Error('O arquivo está incompleto ou danificado.'):error;}
  }
  async function zip(blob) {
    if(blob.size>MAX_ZIP)fail('O arquivo é grande demais.');
    const all=(await entries(blob)).filter(e=>TYPE.test(e.name) && !/(^|\/)(__MACOSX\/|\.)/.test(e.name));
    // Do Apple Saúde interessa só o arquivo principal. De uma exportação completa, a lista de atividades já resume os arquivos de cada treino.
    const main=all.find(e=>/(^|\/)(export|exportar|exportação|exportacao)\.xml$/i.test(e.name)) || all.find(e=>/(^|\/)activities\.csv$/i.test(e.name));
    const list=main?[main]:all.slice(0,MAX_ENTRIES), found=[];
    if(!list.length)fail('O ZIP não traz arquivos de treino.');
    let problem=null, failed=0;
    for(const entry of list) {
      try {found.push(await single(entry.name,await unpack(blob,entry)));} catch(error) {problem=error;failed++;}
    }
    if(!found.length)throw problem;
    return merge(found,failed+all.length-(main?all.length:list.length));
  }
  function merge(list,failed=0) {
    const apps=[...new Set(list.map(r=>r.app))], into=result(apps.length===1?apps[0]:'Vários arquivos'), seen=new Set();
    into.ignored=failed;
    for(const part of list) {
      into.warmup+=part.warmup;into.ignored+=part.ignored;into.unit??=part.unit;
      for(const item of part.sessions)if(!seen.has(item.id)) {seen.add(item.id);into.sessions.push(item);}
    }
    into.sessions.sort((a,b)=>b.startedAt-a.startedAt);
    return into;
  }
  // files: objetos File ou Blob com nome. O arquivo original não é guardado.
  async function read(files) {
    const found=[];
    for(const file of files) {
      const head=new Uint8Array(await file.slice(0,4).arrayBuffer());
      try {found.push(head[0]===0x50 && head[1]===0x4b?await zip(file):merge([await single(file.name,file.stream())]));}
      catch(error) {throw Error(error instanceof TypeError?`${file.name}: o arquivo está danificado.`:`${file.name}: ${error.message}`);}
    }
    const all=merge(found);
    if(!all.sessions.length)fail('Nenhum treino encontrado no arquivo.');
    if(all.sessions.length>MAX_SESSIONS) {all.ignored+=all.sessions.length-MAX_SESSIONS;all.sessions.length=MAX_SESSIONS;}
    return all;
  }

  /* ---------- gravação ---------- */
  // igual: já importado · parecido: outro registro começou quase junto, como a mesma corrida em dois aplicativos.
  function compare(items,sessions) {
    const ids=new Set(sessions.map(s=>s.id)), starts=sessions.map(s=>s.startedAt).sort((a,b)=>a-b);
    const near=at=>{
      let low=0, high=starts.length;
      while(low<high) {const mid=low+high>>1;if(starts[mid]<at-3e5)low=mid+1;else high=mid;}
      return low<starts.length && starts[low]<=at+3e5;
    };
    let before=null;
    return items.map(item=>{
      const twin=before!==null && before-item.startedAt<=3e5;
      before=item.startedAt;
      return ids.has(item.id)?'igual':near(item.startedAt) || twin?'parecido':'novo';
    });
  }
  function save(state,items,{pounds=false,now=Date.now()}={}) {
    const known=new Set(state.sessions.map(s=>s.id));
    const fresh=items.filter(s=>!known.has(s.id)).map(s=>({...s,from:{...s.from,at:now},
      log:pounds?s.log.map(e=>({...e,kg:round(e.kg*0.45359237,2)})):s.log}));
    return {...state,sessions:[...fresh,...state.sessions].sort((a,b)=>b.startedAt-a.startedAt)};
  }
  // Cada importação pode ser desfeita inteira.
  function batches(sessions) {
    const map=new Map();
    for(const s of sessions)if(s.from) {
      const key=s.from.at+'|'+s.from.app;
      if(!map.has(key))map.set(key,{key,app:s.from.app,at:s.from.at,count:0});
      map.get(key).count++;
    }
    return [...map.values()].sort((a,b)=>b.at-a.at);
  }
  const undo=(state,key)=>({...state,sessions:state.sessions.filter(s=>!s.from || s.from.at+'|'+s.from.app!==key)});
  return {read,compare,save,batches,undo,date,duration,number,exercise,kindOf};
})();
if(typeof module!=='undefined')module.exports=Importer;
