// Datas civis locais. Avançar um dia pelo calendário também funciona nas trocas de horário.
const Agenda = (() => {
  const {localDay} = typeof module === 'undefined' ? Workout : require('./workout.js');
  const today = () => localDay(Date.now());
  const date = key => new Date(key+'T12:00:00');
  const valid = key => /^\d{4}-\d\d-\d\d$/.test(key) && localDay(date(key))===key;
  function shift(key,days) {
    const d=date(key);
    d.setDate(d.getDate()+days);
    return localDay(d);
  }
  const offset = key => (date(key).getDay()+6)%7;
  function week(key) {
    const start=shift(key,-offset(key));
    return Array.from({length:7},(_,i)=>shift(start,i));
  }
  function month(key,delta=0) {
    const first=date(key);
    first.setMonth(first.getMonth()+delta,1);
    const end=new Date(first);
    end.setMonth(end.getMonth()+1,0);
    return Array.from({length:end.getDate()},(_,i)=>shift(localDay(first),i));
  }

  const clone = plan => ({t:plan.t,ex:plan.ex.map(e=>({...e}))});
  function migrate(state,key=today()) {
    const {today:legacy,todayTitle, ...rest}=state;
    if(rest.agenda) return rest;
    const plan=clone({t:todayTitle || 'Peito e Tríceps',ex:legacy});
    return {...rest,agenda:plan.ex.length?{[key]:plan}:{},customExercises:[],templates:[],moved:{}};
  }
  const draft = (state,key) => clone(state.agenda[key] || {t:'',ex:[]});
  const normalize = s => s.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ');
  function entry(state,key,now=today()) {
    const plan=state.agenda[key];
    const records=state.sessions.filter(s=>s.day===key);
    // Uma corrida importada não conclui o treino de força planejado, só um dia livre ou uma ficha de cardio.
    const cardio=!plan || plan.ex.every(e=>e.unit==='min');
    const activity=records.find(s=>!s.log.length);
    const done=records.find(s=>!s.partial && s.log.length) || (cardio?activity:undefined);
    const active=state.run?.day===key;
    const partial=records.find(s=>s.partial);
    const pending=!!plan && !done && !active && !partial && key<now;
    const remaining=pending ? plan.ex.map((_,i)=>i).filter(i=>!state.moved[key]?.[i]) : [];
    const status=done?'Concluído':active?'Em andamento':partial?'Parcial':pending?
      (remaining.length?'Pendente':'Reagendado'):plan?'Planejado':'Livre';
    return {key,date:date(key),today:key===now,plan,done,partial,activity:done===activity?undefined:activity,status,remaining};
  }

  // Prancha e cardio guardam tempo no lugar das repetições. unit diz a medida.
  const UNITS={s:'s',min:'min'};
  const amount=({reps,unit})=>unit?`${reps} ${UNITS[unit]}`:String(reps);
  const volume=ex=>`${ex.sets} × ${amount(ex)}`;
  function validate(ex) {
    if(!ex.n.trim() || !ex.eq.trim()) throw Error('Informe o nome e o equipamento.');
    if(ex.unit!==undefined && !UNITS[ex.unit]) throw Error('Escolha repetições, segundos ou minutos.');
    if(!Number.isInteger(ex.sets) || ex.sets<1 || ex.sets>99 ||
       !Number.isInteger(ex.reps) || ex.reps<1 || ex.reps>999)
      throw Error('Use de 1 a 99 séries e de 1 a 999 repetições, segundos ou minutos inteiros.');
    if(!Number.isFinite(ex.kg) || ex.kg<0 || ex.kg>9999)
      throw Error('Informe uma carga de 0 a 9999 kg.');
    if(!Number.isInteger(ex.rest ?? 90) || (ex.rest ?? 90)<0 || ex.rest>3600)
      throw Error('Use de 0 a 3600 segundos inteiros de descanso.');
    return ex;
  }
  const newId=()=>globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)+Math.random().toString(36).slice(2);
  function save(state,key,plan,{custom=[],bookmark=false}={},now=today()) {
    if(!valid(key) || key<now) throw Error('Escolha hoje ou uma data futura.');
    if(!plan.t.trim() || !plan.ex.length) throw Error('Dê um nome ao treino e inclua um exercício.');
    plan.ex.forEach(validate);
    const copy=clone({...plan,t:plan.t.trim()});
    const templates=bookmark?[{id:newId(),at:Date.now(),...clone(copy)},...state.templates]:state.templates;
    return {...state,agenda:{...state.agenda,[key]:copy},templates,
      customExercises:[...state.customExercises,...custom.map(item=>({...item}))]};
  }
  // O índice identifica o exercício na ficha de origem, que já é de um dia passado.
  function reschedule(state,from,to,indices,now=today()) {
    const {plan,remaining}=entry(state,from,now);
    if(!indices.length || new Set(indices).size!==indices.length || indices.some(i=>!remaining.includes(i)))
      throw Error('Selecione exercícios pendentes.');
    if(state.sessions.some(s=>s.day===to && s.log.length) || state.run?.day===to)
      throw Error('Já existe uma sessão nesse dia. Escolha outra data.');
    const target=draft(state,to);
    if(!target.t) target.t=plan.t;
    const moved={...state.moved[from]};
    for(const i of indices) {
      target.ex.push(plan.ex[i]);
      moved[i]=to;
    }
    const next=save(state,to,target,{},now);
    return {...next,moved:{...state.moved,[from]:moved}};
  }

  return {amount,volume,newId,today,date,valid,shift,offset,week,month,clone,migrate,draft,normalize,entry,validate,save,reschedule};
})();
if(typeof module !== 'undefined') module.exports=Agenda;
