// Indicadores derivados do histórico. Uma correção vale na próxima consulta.
const Progress = (() => {
  const G=typeof module==='undefined'?Agenda:require('./agenda.js');
  const monday=key=>G.shift(key,-G.offset(key));
  function completed(sessions,today) {
    const seen=new Set();
    return sessions.filter(s=>{
      if(s.partial || !(s.log.length || s.activity) || s.day>today || !G.valid(s.day) || seen.has(s.id))return false;
      seen.add(s.id);
      return true;
    }).sort((a,b)=>a.day.localeCompare(b.day)||a.startedAt-b.startedAt);
  }

  // Só comparar cargas do mesmo movimento, equipamento e número de repetições.
  function lifts(records) {
    const groups=new Map();
    for(const session of records) {
      if(!session.track)continue;
      const best=new Map();
      for(const {n,eq,kg,reps,unit} of session.log) {
        if(unit||!Number.isFinite(kg)||kg<0||!Number.isInteger(reps)||reps<1)continue;
        const key=JSON.stringify([G.normalize(n),G.normalize(eq||''),reps]);
        if(!groups.has(key))groups.set(key,{key,n,eq,reps,points:[]});
        best.set(key,Math.max(kg,best.get(key)??0));
      }
      for(const [key,kg] of best) {
        const group=groups.get(key);
        const record=group.peak!=null && kg>group.peak;
        group.peak=Math.max(group.peak??0,kg);
        group.points.push({day:session.day,id:session.id,kg,record});
      }
    }
    return [...groups.values()].sort((a,b)=>b.points.at(-1).day.localeCompare(a.points.at(-1).day)
      || b.points.length-a.points.length || a.n.localeCompare(b.n,'pt-BR'));
  }

  function summary(sessions,today=G.today()) {
    const records=completed(sessions,today);
    const days=[...new Set(records.map(s=>s.day))];
    const weeks=new Map();
    for(const day of days) {
      const key=monday(day);
      if(!weeks.has(key))weeks.set(key,day);
    }
    let last,sequence=0,longest=0;
    const earned=[];
    const award=(name,day,icon)=>{if(day)earned.push({name,day,icon});};
    for(const [key,day] of weeks) {
      sequence=last && G.shift(last,7)===key?sequence+1:1;
      if(sequence===4 && longest<4)award('4 semanas seguidas',day,'calendario');
      longest=Math.max(sequence,longest);
      last=key;
    }
    if(last && last<G.shift(monday(today),-7))sequence=0;
    const count=records.length;
    const milestones=[1,5,10,25,50,100];
    for(let i=200;i<=count+100;i+=100)milestones.push(i);
    const goal=milestones.find(n=>n>count);
    for(const n of milestones)award(n===1?'Primeiro treino':`${n} treinos`,records[n-1]?.day,'trofeu');
    award('7 dias de treino',days[6],'feito');
    const groups=lifts(records);
    const firstPR=groups.map(g=>g.points.find(p=>p.record)?.day).filter(Boolean).sort()[0];
    award('Primeiro recorde de carga',firstPR,'progresso');
    earned.sort((a,b)=>b.day.localeCompare(a.day));
    return {count,days:days.length,sequence,longest,goal,earned,groups};
  }

  // Períodos civis, incluindo a semana ou o mês corrente. Lacunas não são zeros.
  function chart(points,period,today=G.today()) {
    const monthly=period==='year';
    const anchor=monthly?G.month(today)[0]:monday(today);
    const cutoff=period==='quarter'?G.month(today,-2)[0]:null;
    const start=monthly?G.month(anchor,-11)[0]:cutoff?monday(cutoff):G.shift(anchor,-35);
    const bars=new Map();
    for(let key=start;key<=anchor;key=monthly?G.month(key,1)[0]:G.shift(key,7)){
      bars.set(key,{day:cutoff && key<cutoff?cutoff:key,kg:null});
    }
    for(const p of points) {
      if(p.day>today || p.day<(cutoff||start))continue;
      const bar=bars.get(monthly?p.day.slice(0,7)+'-01':monday(p.day));
      if(bar.kg==null||p.kg>bar.kg){bar.kg=p.kg;bar.id=p.id;bar.date=p.day;}
    }
    const series=[...bars.values()];
    const values=series.filter(p=>p.kg!=null).map(p=>p.kg);
    return {series,monthly,peak:values.length?Math.max(...values):null,
      delta:values.length<2?null:Math.round((values.at(-1)-values[0])*1000)/1000};
  }

  return {summary,chart,completed,lifts};
})();
if(typeof module!=='undefined')module.exports=Progress;
