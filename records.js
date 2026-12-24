// Divide o estado em registros independentes. É a unidade de sincronização, de backup e de validação.
// O navegador e o servidor usam as mesmas regras.
const Records = (() => {
  const G=typeof module==='undefined'?Agenda:require('./agenda.js');
  const N=typeof module==='undefined'?Nutrition:require('./nutrition.js');
  const MAX_KEY=220, MAX_VALUE=60000;

  /* ---------- validação ---------- */
  const fail=()=>{throw Error('Registro inválido.');};
  const need=ok=>ok || fail();
  const text=(max,min=0)=>v=>{need(typeof v==='string' && v.length>=min && v.length<=max);return v;};
  const number=(min,max)=>v=>{need(Number.isFinite(v) && v>=min && v<=max);return v;};
  const integer=(min,max)=>v=>{need(Number.isSafeInteger(v));return number(min,max)(v);};
  const flag=v=>{need(typeof v==='boolean');return v;};
  const oneOf=list=>v=>{need(list.includes(v));return v;};
  const maybe=rule=>v=>v===null?null:rule(v);
  const optional=rule=>Object.assign(v=>rule(v),{optional:true});
  const list=(rule,max)=>v=>{need(Array.isArray(v) && v.length<=max);return v.map(rule);};
  const day=v=>{need(typeof v==='string' && G.valid(v));return v;};
  const time=v=>{need(v==='' || /^([01]\d|2[0-3]):[0-5]\d$/.test(v));return v;};
  const id=v=>{need(typeof v==='string' && /^[\w-]{1,80}$/.test(v));return v;};
  // Só os campos conhecidos passam. Um campo novo precisa entrar aqui para ser sincronizado.
  const shape=fields=>v=>{
    need(v && typeof v==='object' && !Array.isArray(v));
    const result={};
    for(const [name,rule] of Object.entries(fields)) {
      if(v[name]===undefined && rule.optional)continue;
      result[name]=rule(v[name]);
    }
    return result;
  };
  const exercise={n:text(200,1),eq:optional(text(200)),sets:integer(1,999),reps:integer(1,1e6),kg:number(0,1e6),
    rest:optional(integer(0,86400)),group:optional(text(60)),unit:optional(oneOf(['s','min']))};
  const plan={t:text(200),ex:list(shape(exercise),200)};
  const goals=shape({...Object.fromEntries(N.FIELDS.map(f=>[f.key,maybe(number(0,f.max))])),water:maybe(integer(0,40*N.CUP))});
  const moved=v=>{
    need(v && typeof v==='object' && !Array.isArray(v));
    return Object.fromEntries(Object.entries(v).map(([i,to])=>{need(/^\d{1,3}$/.test(i));return [i,day(to)];}));
  };
  const activity=shape({kind:text(60,1),distance:maybe(number(0,1e8)),hr:maybe(integer(1,300)),kcal:maybe(integer(0,1e6))});
  const RULES={
    profile:[null,shape({name:text(80),bio:text(400)})],
    prefs:[null,shape({parts:shape({series:flag,nutri:flag,comu:flag,dicas:flag,sono:optional(flag)}),privacy:oneOf(['Público','Só amigos','Privado']),tourDone:flag})],
    session:[id,shape({id,title:text(200),day,startedAt:number(0,1e14),durationMs:number(0,1e12),track:flag,partial:flag,
      log:list(shape({i:integer(0,999),set:integer(1,999),n:text(200,1),eq:optional(text(200)),kg:maybe(number(0,1e6)),
        reps:maybe(integer(1,Number.MAX_SAFE_INTEGER)),unit:optional(oneOf(['s','min']))}),1000),
      // Registros trazidos de outro aplicativo ou relógio.
      activity:optional(activity),from:optional(shape({app:text(60,1),at:number(0,1e14)}))})],
    plan:[day,shape(plan)],
    moved:[day,moved],
    exercise:[text(200,1),shape(exercise)],
    template:[id,shape({id,at:number(0,1e14),...plan})],
    favorite:[text(210,1),v=>{need(v===true);return v;}],
    meal:[id,shape({id,day,type:oneOf(N.TYPES),desc:text(300),time,
      ...Object.fromEntries(N.FIELDS.map(f=>[f.key,maybe(number(0,f.max))])),photo:maybe(id)})],
    drink:[id,shape({id,day,type:oneOf(N.DRINKS),ml:integer(1,5000),count:integer(1,99),time})],
    diet:[id,shape({id,name:text(200,1),notes:text(4000),goals})],
    goals:[id,goals],
    checkin:[day,shape({sleep:maybe(integer(0,1440)),energy:maybe(integer(1,5)),soreness:maybe(integer(1,5))})],
    period:[day,shape({from:day,plan:id,name:text(200),goals})]
  };
  const cut=key=>{const i=key.indexOf(':');return i<0?[key,null]:[key.slice(0,i),key.slice(i+1)];};
  // Devolve uma cópia limpa ou lança erro. Valor nulo representa um registro excluído.
  function check(key,value) {
    need(typeof key==='string' && key.length<=MAX_KEY);
    const [kind,name]=cut(key);
    const rule=Object.hasOwn(RULES,kind)?RULES[kind]:fail();
    if(rule[0])need(name!==null) && rule[0](name);else need(name===null);
    if(value===null)return null;
    const clean=rule[1](value);
    if(Object.hasOwn(clean,'id'))need(clean.id===name);
    if(kind==='period')need(clean.from===name);
    need(JSON.stringify(clean).length<=MAX_VALUE);
    return clean;
  }
  const clean=(key,value)=>{try{return check(key,value);}catch{return undefined;}};

  /* ---------- estado e registros ---------- */
  function decompose(state) {
    const map=new Map();
    const put=(kind,name,value)=>map.set(name===null?kind:kind+':'+name,value);
    const n=state.nutri;
    if(state.profile.name || state.profile.bio)put('profile',null,{...state.profile});
    put('prefs',null,{parts:{...state.parts},privacy:state.privacy,tourDone:state.tourDone});
    state.sessions.forEach(s=>put('session',s.id,s));
    Object.entries(state.agenda).forEach(([key,value])=>put('plan',key,value));
    Object.entries(state.moved).forEach(([key,value])=>put('moved',key,value));
    state.customExercises.forEach(e=>put('exercise',G.normalize(e.n),e));
    state.templates.forEach(t=>put('template',t.id,t));
    state.favorites.forEach(key=>put('favorite',key,true));
    for(const [key,{meals,drinks}] of Object.entries(n.days)) {
      meals.forEach(m=>put('meal',m.id,{day:key,...m}));
      drinks.forEach(d=>put('drink',d.id,{day:key,...d}));
    }
    n.diets.forEach(d=>put('diet',d.id,d));
    Object.entries(n.goals).forEach(([key,value])=>put('goals',key,value));
    n.periods.forEach(p=>put('period',p.from,p));
    Object.entries(state.recovery || {}).forEach(([key,value])=>put('checkin',key,value));
    return map;
  }
  // Troca as partes sincronizadas pelo conteúdo do mapa. O resto do estado não muda.
  function compose(state,map) {
    const of=kind=>[...map].filter(([key])=>cut(key)[0]===kind).map(([key,value])=>[cut(key)[1],value]);
    // Itens sem data própria mantêm a ordem do aparelho. Os que chegam vão para o fim.
    const kept=(kind,current)=>{
      const items=new Map(of(kind));
      const names=[...new Set([...current,...items.keys()])];
      return names.filter(name=>items.has(name)).map(name=>[name,items.get(name)]);
    };
    const days={};
    for(const [kind,field] of [['meal','meals'],['drink','drinks']])
      for(const [,{day:key,...item}] of of(kind))
        (days[key]??={meals:[],drinks:[]})[field].push(item);
    const byTime=(a,b)=>(a.time||'99').localeCompare(b.time||'99');
    for(const content of Object.values(days)) {content.meals.sort(byTime);content.drinks.sort(byTime);}
    const {parts,privacy,tourDone}=map.get('prefs') || state;
    return {...state,parts,privacy,tourDone,
      profile:map.get('profile') || {name:'',bio:''},
      sessions:of('session').map(([,s])=>s).sort((a,b)=>b.startedAt-a.startedAt),
      agenda:Object.fromEntries(of('plan')),moved:Object.fromEntries(of('moved')),recovery:Object.fromEntries(of('checkin')),
      customExercises:kept('exercise',state.customExercises.map(e=>G.normalize(e.n))).map(([,e])=>e),
      templates:of('template').map(([,t])=>t).sort((a,b)=>b.at-a.at),
      favorites:kept('favorite',state.favorites).map(([name])=>name),
      nutri:{...state.nutri,days,diets:kept('diet',state.nutri.diets.map(d=>d.id)).map(([,d])=>d),
        goals:Object.fromEntries(of('goals')),
        periods:of('period').map(([,p])=>p).sort((a,b)=>a.from.localeCompare(b.from))}};
  }
  // Fichas pessoais antigas eram identificadas pela posição, que muda entre aparelhos.
  function migrate(state,newId=G.newId,now=Date.now()) {
    if(state.templates.every(t=>t.id))return state;
    const size=state.templates.length;
    const templates=state.templates.map((t,i)=>t.id?t:{id:newId(),at:now-i,...t});
    const favorites=state.favorites.flatMap(key=>{
      const old=/^own-(\d+)$/.exec(key);
      if(!old)return [key];
      const item=templates[size-old[1]];
      return item?['own-'+item.id]:[];
    });
    return {...state,templates,favorites};
  }

  /* ---------- comparação ---------- */
  function stable(value) {
    if(Array.isArray(value))return '['+value.map(stable).join()+']';
    if(value && typeof value==='object')
      return '{'+Object.keys(value).filter(k=>value[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+stable(value[k])).join()+'}';
    return JSON.stringify(value);
  }
  // Resumo curto para detectar mudanças. Não serve para segurança.
  function hash(value) {
    if(value==null)return '';
    let a=0xdeadbeef,b=0x41c6ce57;
    for(const c of stable(value)) {
      const code=c.codePointAt(0);
      a=Math.imul(a^code,2654435761);b=Math.imul(b^code,1597334677);
    }
    a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);
    b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);
    return ((b>>>0).toString(36)+(a>>>0).toString(36));
  }
  // Uma edição prevalece sobre uma exclusão. Entre duas edições vale a mais recente e, no empate, a da conta.
  function localWins(local,remote,localAt,remoteAt) {
    if(local===null)return false;
    if(remote===null)return true;
    return (localAt||0)>(remoteAt||0);
  }

  return {check,clean,decompose,compose,migrate,stable,hash,localWins,kind:key=>cut(key)[0],name:key=>cut(key)[1]};
})();
if(typeof module!=='undefined')module.exports=Records;
