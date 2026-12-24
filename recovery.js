// Sono, disposição e dor muscular por dia. Tudo é informado pela pessoa e um campo em branco continua em branco.
const Recovery=(() => {
  const G=typeof module==='undefined'?Agenda:require('./agenda.js');
  const ENERGY=['Muito baixa','Baixa','Normal','Boa','Muito boa'], SORENESS=['Nenhuma','Leve','Moderada','Forte','Muito forte'];
  const MAX_SLEEP=1440, SHORT=360;
  const blank=()=>({sleep:null,energy:null,soreness:null});
  function save(state,day,item,now=G.today()) {
    if(!G.valid(day) || day>now)throw Error('Escolha hoje ou um dia passado.');
    const {sleep,energy,soreness}=item, level=v=>v===null || (Number.isInteger(v) && v>=1 && v<=5);
    if(sleep===null && energy===null && soreness===null)throw Error('Informe pelo menos um item.');
    if(sleep!==null && !(Number.isInteger(sleep) && sleep>=0 && sleep<=MAX_SLEEP))throw Error('Informe de 0 a 24 horas de sono.');
    if(!level(energy) || !level(soreness))throw Error('Escolha um dos cinco níveis.');
    return {...state,recovery:{...state.recovery,[day]:{sleep,energy,soreness}}};
  }
  function remove(state,day) {
    const {[day]:gone,...recovery}=state.recovery;
    return {...state,recovery};
  }
  const time=minutes=>{
    const hours=Math.floor(minutes/60), rest=minutes%60;
    return hours?`${hours} h${rest?' '+String(rest).padStart(2,'0'):''}`:`${rest} min`;
  };
  const days=(state,count,today=G.today())=>Array.from({length:count},(_,i)=>{
    const day=G.shift(today,i-count+1);
    return {day,...(state.recovery[day] || blank())};
  });
  const mean=(items,key)=>{
    const values=items.map(i=>i[key]).filter(v=>v!==null);
    return values.length?{value:values.reduce((a,b)=>a+b,0)/values.length,count:values.length}:null;
  };
  // A comparação descreve os registros. Ela não prova causa e só aparece com três noites de cada lado.
  function compare(items) {
    const both=items.filter(i=>i.sleep!==null && i.energy!==null);
    const short=mean(both.filter(i=>i.sleep<SHORT),'energy'), long=mean(both.filter(i=>i.sleep>=SHORT),'energy');
    return short?.count>=3 && long?.count>=3?{short,long}:null;
  }
  function summary(state,today=G.today()) {
    const month=days(state,28,today), week=month.slice(-7);
    return {days:month.slice(-14),sleep:mean(week,'sleep'),before:mean(month.slice(-14,-7),'sleep'),energy:mean(week,'energy'),
      soreness:mean(week,'soreness'),compare:compare(month)};
  }
  return {ENERGY,SORENESS,MAX_SLEEP,blank,save,remove,time,days,summary};
})();
if(typeof module!=='undefined')module.exports=Recovery;
