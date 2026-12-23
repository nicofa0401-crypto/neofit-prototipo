// Diário alimentar por data civil local. As funções devolvem um novo estado e nunca alteram o recebido.
const Nutrition = (() => {
  const G=typeof module==='undefined'?Agenda:require('./agenda.js');
  const CUP=250, WATER=2000;
  const TYPES=['Café da manhã','Almoço','Lanche','Jantar','Outra'];
  const DRINKS=['Água','Café','Chá','Shake','Refrigerante','Outra'];
  const FREE='livre';
  const PHASES=[
    {id:'bulking',name:'Bulking',desc:'Ganhar massa'},
    {id:'cutting',name:'Cutting',desc:'Perder gordura'},
    {id:'manutencao',name:'Manutenção',desc:'Manter o peso'},
    {id:'recomposicao',name:'Recomposição',desc:'Perder gordura e ganhar massa'},
    {id:'lowcarb',name:'Low carb',desc:'Menos carboidratos'},
    {id:'vegetariana',name:'Vegetariana',desc:'Sem carne'},
    {id:'vegana',name:'Vegana',desc:'Sem alimentos de origem animal'},
    {id:FREE,name:'Sem fase',desc:'Só registrar, com ou sem metas'}
  ];
  const FIELDS=[
    {key:'kcal',name:'Energia',unit:'kcal',max:20000},
    {key:'prot',name:'Proteínas',unit:'g',max:2000},
    {key:'carb',name:'Carboidratos',unit:'g',max:2000},
    {key:'fat',name:'Gorduras',unit:'g',max:2000}
  ];

  const fresh=()=>({version:2,days:{},diets:[],goals:{},periods:[]});
  const round=n=>Math.round(n*10)/10;
  // Aceita 2.400, 2400, 12,5 e 12.5. Vazio é ausência de valor, não zero.
  function parse(text) {
    const s=String(text??'').trim();
    if(!s)return null;
    const plain=/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)?s.replaceAll('.',''):s;
    return /^\d+([.,]\d+)?$/.test(plain)?Number(plain.replace(',','.')):NaN;
  }
  const noValues=()=>({kcal:null,prot:null,carb:null,fat:null});
  function values(source,min=0) {
    const result=noValues();
    for(const {key,name,unit,max} of FIELDS) {
      const value=source[key]??null;
      if(value===null)continue;
      if(!Number.isFinite(value) || value<min || value>max)
        throw Error(`${name}: informe de ${min} a ${max.toLocaleString('pt-BR')} ${unit} ou deixe em branco.`);
      result[key]=round(value);
    }
    return result;
  }
  function goals(source) {
    const water=source.water??null;
    if(water!==null && (!Number.isInteger(water/CUP) || water<CUP || water>40*CUP))
      throw Error('Água: informe de 1 a 40 copos inteiros ou deixe em branco.');
    return {...values(source,1),water};
  }

  const day=(n,key)=>n.days[key] || {meals:[],drinks:[]};
  const hasRecord=(n,key)=>day(n,key).meals.length>0 || day(n,key).drinks.length>0;
  const byTime=(a,b)=>(a.time||'99').localeCompare(b.time||'99');
  function checkDay(key,today) {
    if(!G.valid(key) || key>today)throw Error('Escolha hoje ou uma data anterior.');
  }
  const checkTime=time=>{
    if(time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error('Confira o horário.');
  };
  // Dias sem registros saem do estado para que o calendário não os marque.
  function put(n,key,content) {
    const days={...n.days};
    if(content.meals.length || content.drinks.length)days[key]=content;else delete days[key];
    return {...n,days};
  }
  function saveMeal(n,key,meal,today=G.today()) {
    checkDay(key,today);
    checkTime(meal.time);
    if(!TYPES.includes(meal.type))throw Error('Escolha a refeição.');
    const item={id:meal.id,type:meal.type,desc:(meal.desc||'').trim(),time:meal.time||'',
      ...values(meal),photo:meal.photo||null};
    if(!item.desc && !item.photo && FIELDS.every(f=>item[f.key]===null))
      throw Error('Escreva o que comeu, adicione uma foto ou preencha um valor.');
    const current=day(n,key);
    return put(n,key,{...current,meals:[...current.meals.filter(m=>m.id!==item.id),item].sort(byTime)});
  }
  function removeMeal(n,key,id) {
    const current=day(n,key);
    return put(n,key,{...current,meals:current.meals.filter(m=>m.id!==id)});
  }
  function saveDrink(n,key,drink,today=G.today()) {
    checkDay(key,today);
    checkTime(drink.time);
    const {id,type,ml,count,time}=drink;
    if(!DRINKS.includes(type))throw Error('Escolha a bebida.');
    if(!Number.isInteger(ml) || ml<1 || ml>5000 || !Number.isInteger(count) || count<1 || count>99)
      throw Error('Confira o volume e a quantidade.');
    const current=day(n,key);
    return put(n,key,{...current,drinks:[...current.drinks.filter(d=>d.id!==id),{id,type,ml,count,time:time||''}].sort(byTime)});
  }
  function removeDrink(n,key,id) {
    const current=day(n,key);
    return put(n,key,{...current,drinks:current.drinks.filter(d=>d.id!==id)});
  }
  // sum nulo significa que ninguém preencheu o valor. missing conta refeições que ficaram fora da soma.
  function totals(meals) {
    return Object.fromEntries(FIELDS.map(({key})=>{
      const known=meals.filter(m=>m[key]!=null);
      return [key,{sum:known.length?round(known.reduce((a,m)=>a+m[key],0)):null,missing:meals.length-known.length}];
    }));
  }
  const volume=drinks=>drinks.reduce((sum,d)=>sum+d.ml*d.count,0);

  // Cada período guarda uma cópia das metas. Trocar de fase hoje não muda a leitura dos dias anteriores.
  const plan=(n,id)=>{
    const diet=n.diets.find(d=>d.id===id);
    if(diet)return {id,name:diet.name,goals:diet.goals};
    const phase=PHASES.find(p=>p.id===id);
    return phase && {id,name:phase.name,goals:n.goals[id] || {...noValues(),water:WATER}};
  };
  function target(n,key) {
    const period=n.periods.filter(p=>p.from<=key).at(-1);
    return period?{id:period.plan,name:period.name,goals:period.goals}:{...plan({diets:[],goals:{}},FREE)};
  }
  function choose(n,id,today=G.today()) {
    const chosen=plan(n,id);
    if(!chosen)throw Error('Essa dieta não existe mais.');
    const period={from:today,plan:id,name:chosen.name,goals:{...chosen.goals}};
    return {...n,periods:[...n.periods.filter(p=>p.from!==today),period].sort((a,b)=>a.from.localeCompare(b.from))};
  }
  const refresh=(n,id,today)=>target(n,today).id===id?choose(n,id,today):n;
  function saveGoals(n,id,source,today=G.today()) {
    if(!PHASES.some(p=>p.id===id))throw Error('Escolha uma fase.');
    return refresh({...n,goals:{...n.goals,[id]:goals(source)}},id,today);
  }
  function saveDiet(n,diet,today=G.today()) {
    const name=diet.name.trim();
    if(!name)throw Error('Dê um nome à dieta.');
    const same=s=>G.normalize(s)===G.normalize(name);
    if(PHASES.some(p=>same(p.name)) || n.diets.some(d=>d.id!==diet.id && same(d.name)))
      throw Error('Já existe uma fase ou dieta com esse nome.');
    const item={id:diet.id,name,notes:(diet.notes||'').trim(),goals:goals(diet.goals)};
    const exists=n.diets.some(d=>d.id===item.id);
    const next={...n,diets:exists?n.diets.map(d=>d.id===item.id?item:d):[...n.diets,item]};
    return exists?refresh(next,item.id,today):choose(next,item.id,today);
  }
  function removeDiet(n,id,today=G.today()) {
    const active=target(n,today).id===id;
    const next={...n,diets:n.diets.filter(d=>d.id!==id)};
    return active?choose(next,FREE,today):next;
  }
  const photos=n=>new Set(Object.values(n.days).flatMap(d=>d.meals.map(m=>m.photo)).filter(Boolean));

  // A demonstração antiga usava índices de 0 a 6 para a semana de 14 a 20 de dezembro de 2026.
  const OLD_WEEK='2026-12-14';
  const SAMPLES=[['Café da manhã','Ovos, pão integral e banana',420,28,52,14,'08:10'],
    ['Almoço','Arroz, feijão, frango e salada',780,52,96,18,'12:40']].map(String);
  const isSample=m=>SAMPLES.includes(String([m.type,m.desc,m.kcal,m.prot,m.carb,m.fat,m.time]));
  function migrate(state,today=G.today()) {
    const old=state.nutri;
    if(old?.version===2)return state;
    if(!old)return {...state,nutri:fresh()};
    const known=(value,max)=>{const n=parse(value);return n!==null && n<=max?round(n):null;};
    let n=fresh();
    for(let i=0;i<7;i++) {
      const meals=(old.meals?.[i]||[]).filter(m=>!isSample(m)).map((m,j)=>({
        id:`v1-${i}-${j}`,type:TYPES.includes(m.type)?m.type:'Outra',desc:String(m.desc||''),
        time:/^([01]\d|2[0-3]):[0-5]\d$/.test(m.time)?m.time:'',
        ...Object.fromEntries(FIELDS.map(f=>[f.key,known(m[f.key],f.max)])),photo:null}));
      const cups=(old.water?.[i]||0)-(i===4?5:0);
      const drinks=cups>0?[{id:`v1-${i}`,type:'Água',ml:CUP,count:cups,time:''}]:[];
      n=put(n,G.shift(OLD_WEEK,i),{meals,drinks});
    }
    const custom=old.custom;
    if(custom) {
      const cups=known(custom.water,40);
      const limits=Object.fromEntries(FIELDS.map(f=>[f.key,known(custom[f.key],f.max)||null]));
      n.diets.push({id:'v1',name:String(custom.name||'Minha dieta'),notes:String(custom.obs||''),
        goals:{...limits,water:cups>=1?Math.round(cups)*CUP:WATER}});
    }
    const id=old.phase==='custom'?'v1':PHASES.find(p=>p.name===old.phase)?.id;
    if(id && plan(n,id))n=choose(n,id,today<OLD_WEEK?today:OLD_WEEK);
    return {...state,nutri:n,legacyNutri:old};
  }

  return {CUP,TYPES,DRINKS,PHASES,FIELDS,FREE,fresh,parse,day,hasRecord,saveMeal,removeMeal,saveDrink,removeDrink,
    totals,volume,plan,target,choose,saveGoals,saveDiet,removeDiet,photos,migrate};
})();
if(typeof module!=='undefined')module.exports=Nutrition;
