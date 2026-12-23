// Consolida o histórico local sem criar outra cópia persistida dos dados.
const Recap=(()=>{
  const G=typeof module==='undefined'?Agenda:require('./agenda.js');
  const P=typeof module==='undefined'?Progress:require('./progress.js');
  const monthOf=day=>day.slice(0,7);
  const shift=(month,n)=>monthOf(G.month(month+'-01',n)[0]);
  const latest=(today=G.today())=>shift(monthOf(today),-1);
  const name=month=>G.date(month+'-01').toLocaleDateString('pt-BR',{month:'long'});
  const title=month=>name(month)[0].toUpperCase()+name(month).slice(1)+' de '+month.slice(0,4);
  const countLabel=n=>n===1?'1 treino':n+' treinos';
  const recordLabel=n=>n===1?'1 recorde':n+' recordes';
  function time(ms) {
    if(ms>0 && ms<60000)return 'Menos de 1 min';
    const minutes=Math.floor(ms/60000);
    const hours=Math.floor(minutes/60);
    return hours?hours+' h'+(minutes%60?' '+minutes%60+' min':''):minutes+' min';
  }
  function blank(month) {
    return {month,count:0,duration:0,partial:0,days:new Set(),marks:new Map(),ranking:new Map()};
  }
  function archive(sessions,today=G.today()) {
    const last=latest(today);
    const records=P.completed(sessions,G.month(last+'-01').at(-1));
    const months=new Map();
    const get=key=>{
      if(!months.has(key))months.set(key,blank(key));
      return months.get(key);
    };
    for(const s of sessions) {
      if(s.partial && G.valid(s.day) && monthOf(s.day)<=last)get(monthOf(s.day)).partial++;
    }
    for(const s of records) {
      const item=get(monthOf(s.day));
      item.count++;
      item.days.add(s.day);
      item.duration+=s.durationMs;
      const visited=new Set();
      for(const {n} of s.log) {
        const key=G.normalize(n);
        if(visited.has(key))continue;
        visited.add(key);
        if(!item.ranking.has(key))item.ranking.set(key,{n,count:0});
        item.ranking.get(key).count++;
      }
    }
    // Progress já separa equipamento e repetições. Exibir a última superação de cada exercício.
    for(const group of P.lifts(records)) {
      for(const point of group.points) {
        if(!point.record)continue;
        const marks=get(monthOf(point.day)).marks;
        const key=G.normalize(group.n);
        const old=marks.get(key);
        if(!old || old.day<point.day || (old.day===point.day && old.kg<point.kg))
          marks.set(key,{...point,n:group.n,eq:group.eq,reps:group.reps});
      }
    }
    const first=[...months.keys(),shift(last,-2)].sort()[0];
    const list=[];
    for(let key=last;key>=first;key=shift(key,-1)){
      const raw=get(key);
      const days=[...raw.days];
      const stamps=G.month(key+'-01').filter(day=>G.offset(day)===0 && monthOf(G.shift(day,6))===key)
        .map(monday=>G.week(monday).map(day=>raw.days.has(day)));
      list.push({...raw,days,stamps,marks:[...raw.marks.values()].sort((a,b)=>b.day.localeCompare(a.day)||a.n.localeCompare(b.n,'pt-BR')),
        ranking:[...raw.ranking.values()].sort((a,b)=>b.count-a.count||a.n.localeCompare(b.n,'pt-BR'))});
    }
    return list;
  }
  // Autorizar explicitamente os campos exportáveis. Nunca enviar o perfil ao gerador do pôster.
  function poster(item,includeWeights=false) {
    return {month:item.month,count:item.count,duration:item.duration,days:item.days.slice(),
      marks:includeWeights?item.marks.slice(0,3).map(({n,reps,kg})=>({n,reps,kg})):[]};
  }
  return {archive,latest,name,title,time,countLabel,recordLabel,poster};
})();
if(typeof module!=='undefined')module.exports=Recap;
