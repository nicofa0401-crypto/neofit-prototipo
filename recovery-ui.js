// Registro diário de sono, disposição e dor. Dois ou três toques bastam e tudo é opcional.
function mountRecovery({SCREENS,A,read,persist,render,go,back,toast,fmt,icon,button,body,dayName}) {
  const G=Agenda, R=Recovery;
  const one=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:1});
  const enabled=()=>read().parts.sono!==false;
  const head=(title,right='')=>`<header class="nf-bar"><button aria-label="Voltar" data-act="back">${icon('voltar')}</button><h2>${title}</h2>${right}</header>`;
  const brief=({sleep,energy,soreness})=>[sleep===null?'':R.time(sleep)+' de sono',energy===null?'':'disposição '+R.ENERGY[energy-1].toLowerCase(),
    soreness===null?'':'dor '+R.SORENESS[soreness-1].toLowerCase()].filter(Boolean).join(' · ');
  // Entrada curta na página Treino.
  function card() {
    if(!enabled())return '';
    const today=read().recovery[G.today()];
    return `<button class="nf-row rv-card" data-act="${today?'recovery':'checkin'}">${icon('descanso')}<span>${today?'Sono e recuperação':'Como você está hoje?'}
      <small>${today?brief(today):'Registre sono, disposição e dor'}</small></span>${icon('avancar',18)}</button>`;
  }
  let draft=null, day=null;
  const scale=(key,title,names)=>`<fieldset class="rv-scale"><legend>${title}</legend><div>${names.map((name,i)=>
    `<button data-act="level" data-key="${key}" data-i="${i+1}" aria-pressed="${draft[key]===i+1}" aria-label="${name}">${i+1}</button>`).join('')}</div>
    <p aria-live="polite">${draft[key]===null?`De ${names[0].toLowerCase()} a ${names[4].toLowerCase()}`:names[draft[key]-1]}</p></fieldset>`;
  SCREENS.checkin=()=>body(`${head(day===G.today()?'Como você está hoje?':dayName(G.date(day)))}
    <div class="nf-step"><p>Quanto você dormiu${day===G.today()?' esta noite':''}?</p><div>
      <button data-act="sleep" data-key="less" aria-label="Diminuir sono">−</button>
      <b aria-live="polite">${draft.sleep===null?'<span class="rv-none">Toque em + ou −</span>':R.time(draft.sleep)}</b>
      <button data-act="sleep" data-key="more" aria-label="Aumentar sono">+</button></div></div>
    ${scale('energy','Disposição',R.ENERGY)}${scale('soreness','Dor muscular',R.SORENESS)}
    ${draft.soreness>=4?'<p>Se a dor for forte ou não passar, procure um profissional de saúde.</p>':''}
    ${button('saveCheckin','Salvar','bottom')}
    ${read().recovery[day]?button('removeCheckin','Apagar este registro','linklike'):''}`,'stack rv');

  function chart(items) {
    const top=Math.max(600,...items.map(i=>i.sleep ?? 0)), y=v=>132-112*v/top, step=300/items.length;
    const lines=[0,240,480].map(v=>`<path d="M34 ${y(v)}H340"/><text x="28" y="${y(v)+4}" text-anchor="end">${v/60} h</text>`).join('');
    const bars=items.map(({day:key,sleep},i)=>{
      const x=38+i*step;
      return `${sleep===null?'':`<rect x="${x}" y="${y(sleep)}" width="${step-6}" height="${Math.max(2,132-y(sleep))}" rx="4" fill="${i===items.length-1?'var(--lime)':'var(--accent-2)'}"/>`}
        ${(items.length-1-i)%3===0?`<text x="${x+(step-6)/2}" y="152" text-anchor="middle">${key.slice(8)}/${key.slice(5,7)}</text>`:''}`;
    }).join('');
    return `<svg viewBox="0 0 350 160" class="pf-chart" role="img" aria-label="Horas de sono nos últimos 14 dias. Valores na lista abaixo."><g class="guides">${lines}</g>${bars}</svg>`;
  }
  SCREENS.recuperacao=()=>{
    const {days,sleep,before,energy,soreness,compare}=R.summary(read());
    const filled=days.filter(d=>read().recovery[d.day]);
    const change=sleep && before && sleep.count>=3 && before.count>=3?Math.round(sleep.value-before.value):null;
    return body(`${head('Sono e recuperação')}
      ${filled.length?`<div><strong>Média dos últimos 7 dias</strong><div class="nf-stats">
        <span>${sleep?R.time(Math.round(sleep.value)):'–'}<small>Sono</small></span>
        <span>${energy?one(energy.value)+' de 5':'–'}<small>Disposição</small></span>
        <span>${soreness?one(soreness.value)+' de 5':'–'}<small>Dor</small></span></div>
        ${change===null?'':`<p>${change===0?'Mesma média de sono da semana anterior.':`${R.time(Math.abs(change))} a ${change>0?'mais':'menos'} por noite que na semana anterior.`}</p>`}</div>
      ${days.some(d=>d.sleep!==null)?`<div><h2>Sono em 14 dias</h2>${chart(days)}</div>`:''}
      ${compare?`<div><h2>Nos seus registros</h2><p>Com menos de 6 h de sono, sua disposição média foi ${one(compare.short.value)}. Com 6 h ou mais, foi ${one(compare.long.value)}. A conta usa as últimas quatro semanas.</p></div>`:''}`
      :`<div class="pf-empty">${icon('descanso',52)}<h1>Ainda sem registros</h1><p>Anote como dormiu e como o corpo está antes de treinar. Depois de alguns dias, a comparação aparece aqui.</p></div>`}
      <div><h2>Dias</h2>${days.toReversed().slice(0,filled.length?14:3).map(d=>`<button class="nf-entry" data-act="checkin" data-key="${d.day}">
        <span>${d.day===G.today()?'Hoje':dayName(G.date(d.day))}<small>${brief(d) || 'Sem registro'}</small></span>${icon(filled.includes(d)?'editar':'mais',18)}</button>`).join('')}</div>
      <small>Estes registros são seus e não substituem orientação de saúde.</small>`,'stack pf');
  };
  function redraw() {
    const top=document.querySelector('.body').scrollTop;
    render('none');
    document.querySelector('.body').scrollTop=top;
  }
  Object.assign(A,{
    recovery:()=>go('recuperacao'),
    checkin:el=>{
      day=el.dataset.key || G.today();
      draft={...R.blank(),...read().recovery[day]};
      go('checkin');
    },
    sleep:el=>{
      // O primeiro toque parte da última noite registrada.
      const last=Object.keys(read().recovery).filter(key=>key<day && read().recovery[key].sleep!==null).sort().at(-1);
      draft.sleep=draft.sleep===null?(last?read().recovery[last].sleep:450):
        Math.min(R.MAX_SLEEP,Math.max(0,draft.sleep+(el.dataset.key==='more'?15:-15)));
      redraw();
    },
    level:el=>{
      const {key,i}=el.dataset;
      draft[key]=draft[key]===Number(i)?null:Number(i);
      redraw();
    },
    saveCheckin:()=>{
      try {
        if(persist(R.save(read(),day,draft))) {back();toast('Registro salvo.');}
      } catch(error) {toast(error.message);}
    },
    removeCheckin:()=>{if(persist(R.remove(read(),day))) {back();toast('Registro apagado.');}}
  });
  return {card};
}
