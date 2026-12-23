function mountRecap({SCREENS,AFTER,A,read,render,go,back,body,icon,button,esc,fmt,toast}) {
  const R=Recap,G=Agenda;
  const page=html=>body(html,'stack rc');
  const top=title=>`<header class="nf-bar"><button aria-label="Voltar" data-act="back">${icon('voltar')}</button><h2>${title}</h2></header>`;
  const hero=`<div class="rc-photo"><img alt="" src="assets/recap.jpg"></div>`;
  // As artes pesam mais que o resto do aplicativo. Só são carregadas quando uma retrospectiva abre.
  const script=src=>new Promise((resolve,reject)=>{
    const element=document.createElement('script');
    element.onload=resolve;
    element.onerror=()=>{element.remove();reject(Error('Arquivo indisponível.'));};
    element.src=src;
    document.head.append(element);
  });
  let kit;
  const prepare=()=>(kit??=script('assets/recap-art.js').then(()=>script('recap-canvas.js')).catch(error=>{kit=null;throw error;})).then(()=>RecapCanvas.ready());
  const names=['Abertura','Treinos','Seu ritmo','Recordes','Mais frequente','Resumo'];
  const detailNames=['','','Calendário','Marcas pessoais','Exercícios','Comparação'];
  const labels=['','','Ver calendário','Ver marcas','Ver ranking','Comparar meses'];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const delay=5500;
  let archive,index,step,paused,elapsed,weights;
  const current=()=>archive[index];
  const open=i=>{
    index=i;step=0;elapsed=0;paused=true;weights=false;
    go(current().count?'recap':'emptyRecap');
  };
  function jump(i) {
    if(i<0 || i>=names.length)return;
    step=i;elapsed=0;
    if(i===5 || i===0)paused=true;
    render('none');
  }
  const monthInfo=m=>m.count?R.countLabel(m.count)+' · '+R.time(m.duration):'Sem treinos concluídos';
  SCREENS.archive=()=>{
    archive=R.archive(read().sessions);
    const m=archive[0];
    return page(top('Retrospectivas')+`<strong>Último mês fechado</strong>
      <button class="rc-lead" data-act="viewMonth" data-i="0">${hero}
      <h1>${R.title(m.month)}</h1><p>${monthInfo(m)}${m.count?' · '+R.recordLabel(m.marks.length):''}</p></button>
      <button class="btn" data-act="viewMonth" data-i="0">${m.count?'Ver retrospectiva':'Ver mês'}</button>
      <div>${archive.slice(1).map((item,i)=>`<button class="nf-entry" data-act="viewMonth" data-i="${i+1}">${icon('calendario')}
        <span>${R.title(item.month)}<small>${monthInfo(item)}</small></span>${icon('avancar',18)}</button>`).join('')}</div>
      <small>As retrospectivas ficam neste dispositivo. Você escolhe o que salvar na imagem.</small>`);
  };
  SCREENS.emptyRecap=()=>{
    const m=current();
    return page(top(R.title(m.month))+hero+`<h1>Sem treinos concluídos</h1>
      <p>${m.partial?`${m.partial} ${m.partial===1?'sessão parcial ficou registrada':'sessões parciais ficaram registradas'} no histórico. Só as sessões concluídas entram na retrospectiva.`:
      'A retrospectiva reúne as sessões concluídas do mês. O mês atual ficará disponível no primeiro dia do próximo mês.'}</p>
      ${button('history','Consultar histórico','sec')+button('back','Ver outros meses','bottom')}`);
  };

  function describe(m) {
    const first=m.ranking[0];
    return [R.title(m.month),monthInfo(m),m.days.length+' dias com treino. Consulte o calendário.',
      R.recordLabel(m.marks.length),first.n+' em '+R.countLabel(first.count),
      monthInfo(m)+' · '+R.recordLabel(m.marks.length)][step];
  }
  SCREENS.recap=()=>{
    const m=current();
    const footer=step===0?button('rcStart','Começar'):step===5?
      button('replay','Rever','rc-text')+button('rcDetails','Comparar','rc-text')+button('shareRecap','Compartilhar'):
      `<button data-act="rcPrev" aria-label="Cena anterior">${icon('voltar')}</button>
      ${step===1?'<span>2 de 6</span>':`<button data-act="rcDetails">${labels[step]}</button>`}
      <button data-act="rcNext" aria-label="Próxima cena">${icon('avancar')}</button>`;
    return `<div class="rc-player" data-scene="${step}" role="region" aria-label="Retrospectiva mensal"><h1 class="sr-only">Retrospectiva de ${R.title(m.month)}</h1>
      <div class="rc-nav">${names.map((name,i)=>`<button data-act="rcJump" data-i="${i}" aria-label="${i+1}. ${name}"
        ${step===i?'aria-current="step"':''}><span style="width:${i<step || (step===i && paused && !elapsed)?100:0}%"></span></button>`).join('')}
      ${step>0 && step<5 && !reduced.matches?`<button class="rc-play" data-act="rcToggle" aria-label="${paused?'Reproduzir':'Pausar'}">${icon(paused?'iniciar':'pausa',20)}</button>`:''}
      <button data-act="back" aria-label="Fechar retrospectiva">×</button></div>
      <div class="rc-frame"><canvas width="810" height="1440" role="img" aria-label="${esc(describe(m))}"></canvas>
        <button class="rc-tap" data-act="${step===5?'rcDetails':step===0?'rcStart':'rcNext'}" aria-label="${step===5?'Comparar meses':'Avançar'}"></button></div>
      <div class="rc-footer">${footer}</div></div>`;
  };
  AFTER.recap=async()=>{
    const root=document.querySelector('.rc-player');
    const canvas=root.querySelector('canvas');
    const progress=root.querySelector('[aria-current] span');
    let frame,then;
    function paint() {
      const staticFrame=reduced.matches || (paused && elapsed===0);
      RecapCanvas.draw(canvas,step,current(),archive[index+1],read().profile.name,staticFrame?null:elapsed/1000);
      progress.style.width=(paused && !elapsed?100:elapsed/delay*100)+'%';
    }
    function tick(now) {
      if(!canvas.isConnected || paused)return;
      if(document.hidden || reduced.matches){pause();return;}
      if(then!=null && now-then<32){frame=requestAnimationFrame(tick);return;}
      elapsed+=then==null?0:Math.min(100,now-then);
      then=now;
      if(elapsed>=delay){jump(step+1);return;}
      paint();frame=requestAnimationFrame(tick);
    }
    function pause() {
      cancelAnimationFrame(frame);paused=true;
      const play=root.querySelector('.rc-play');
      if(play){play.innerHTML=icon('iniciar',20);play.setAttribute('aria-label','Reproduzir');}
      paint();
    }
    try{await prepare();}catch{return toast('Não foi possível carregar as imagens.');}
    if(!canvas.isConnected)return;
    const play=root.querySelector('.rc-play');
    if(play)play.onclick=()=>{
      if(!paused)return pause();
      paused=false;then=null;play.innerHTML=icon('pausa',20);play.setAttribute('aria-label','Pausar');
      if(reduced.matches){paused=true;return jump(step+1);}
      frame=requestAnimationFrame(tick);
    };
    root.onkeydown=e=>{
      if(e.key==='ArrowRight')jump(step+1);
      if(e.key==='ArrowLeft')jump(step-1);
      if(e.key==='Escape')back();
    };
    root.querySelector('[aria-current]').focus({preventScroll:true});
    paint();
    if(!paused)frame=requestAnimationFrame(tick);
    canvas.dataset.ready='true';
  };

  function calendar(m) {
    const days=G.month(m.month+'-01');
    return `<h1>${m.days.length} ${m.days.length===1?'dia ativo':'dias ativos'}</h1>
      <p>${R.countLabel(m.count)} no mês. Mais de uma sessão no mesmo dia conta como um dia ativo.</p>
      <div class="rc-days">${[...'STQQSSD'].map(d=>`<small>${d}</small>`).join('')}
        ${days.map((day,i)=>`<span style="${i?'':'grid-column:'+(G.offset(day)+1)}" class="${m.days.includes(day)?'hit':''}"
          aria-label="${i+1}${m.days.includes(day)?', treino concluído':''}">${i+1}</span>`).join('')}</div>
      <small>Os dias em verde incluem as semanas incompletas no início e no fim do mês.</small>`;
  }
  function details(m,prev) {
    if(step===2)return calendar(m);
    if(step===3)return `<h1>${R.recordLabel(m.marks.length)}</h1>
      <p>Comparamos a maior carga com as marcas anteriores para o mesmo exercício, equipamento e repetições. Cada exercício entra uma vez.</p>
      <div>${m.marks.map(p=>`<div class="nf-entry"><span>${esc(p.n)}<small>${esc(p.eq||'Livre')} · ${G.date(p.day).toLocaleDateString('pt-BR')}</small></span>
        <b>${fmt(p.kg)} kg × ${p.reps}</b></div>`).join('')||'<p>A primeira carga serve como referência.</p>'}</div>`;
    if(step===4)return `<h1>Mais frequentes</h1><p>Contamos cada exercício uma vez por sessão, independentemente do número de séries.</p>
      <div>${m.ranking.map((entry,i)=>`<div class="rc-rank"><div>${i+1}. ${esc(entry.n)}<b>${R.countLabel(entry.count)}</b></div>
        <progress value="${entry.count}" max="${m.count}" aria-label="${esc(entry.n)}"></progress></div>`).join('')}</div>`;
    if(!prev?.count)return `<h1>Sem comparação</h1><p>Não há sessões concluídas no mês anterior. Seu total de ${R.time(m.duration).toLowerCase()} fica registrado em ${R.name(m.month)}.</p>`;
    const rows=[['Treinos',o=>o.count],['Dias ativos',o=>o.days.length],['Duração',o=>R.time(o.duration)],['Recordes',o=>o.marks.length]];
    return `<table><thead><tr><th>Indicador</th>${[prev,m].map(x=>`<th>${R.name(x.month)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([label,get])=>`<tr><th>${label}</th><td>${get(prev)}</td><td>${get(m)}</td></tr>`).join('')}</tbody></table>
      <p>Somente as sessões concluídas entram na comparação.</p>`;
  }
  SCREENS.recapDetails=()=>page(top(detailNames[step])+`<strong>${R.title(current().month)}</strong>`+
    details(current(),archive[index+1])+button('back','Voltar à retrospectiva','bottom'));

  SCREENS.recapOptions=()=>{
    const n=current().marks.length;
    return page(top('Compartilhar')+`<h1>O que vai na imagem?</h1>${hero}
      <div><div class="nf-entry"><span>Resumo do mês<small>Treinos e tempo total</small></span><b>Incluído</b></div>
        <button class="nf-entry" role="switch" aria-checked="${weights}" data-act="rcWeights" ${n?'':'disabled'}>
          <span>Recordes e cargas<small>${n?'Até três exercícios, pesos e repetições':'Sem recordes neste mês'}</small></span>
          <i class="tog ${weights?'on':''}"></i></button>
        <div class="nf-entry"><span>Dados pessoais<small>Nome e foto do perfil</small></span><b>Ocultos</b></div></div>
      <small>${weights?'Confira os nomes dos exercícios antes de salvar.':'A imagem inclui uma faixa com os dias ativos.'} Nada é publicado automaticamente.</small>
      ${button('rcPreview','Ver prévia','bottom')}`);
  };
  SCREENS.recapPreview=()=>page(top('Prévia')+`<canvas id="poster" width="1080" height="1920" aria-label="Resumo de ${R.title(current().month)}${weights?' com cargas':' sem cargas'}"></canvas>
    <small>PNG · 1080 × 1920 · ${weights?'Com recordes e cargas':'Sem cargas'} · Sem identificação</small>
    <button class="btn bottom" data-act="savePoster" disabled>Salvar imagem</button>`);
  AFTER.recapPreview=async()=>{
    const canvas=document.getElementById('poster');
    try{
      await prepare();
      if(!canvas.isConnected)return;
      RecapCanvas.draw(canvas,6,R.poster(current(),weights));
      document.querySelector('[data-act=savePoster]').disabled=false;
    }catch{toast('Não foi possível preparar a prévia.');}
  };
  function savePoster() {
    const canvas=document.getElementById('poster');
    const filename=`NeoFit-${current().month}${weights?'-recordes':''}.png`;
    canvas.toBlob(blob=>{
      if(!blob)return toast('Não foi possível salvar. Tente novamente.');
      const link=document.createElement('a');
      link.download=filename;link.href=URL.createObjectURL(blob);link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),60000);
    },'image/png');
  }
  Object.assign(A,{
    archive:()=>go('archive'),
    viewMonth:el=>open(Number(el.dataset.i)),
    rcStart:()=>{paused=reduced.matches;jump(1);},
    rcNext:()=>jump(step+1),rcPrev:()=>jump(step-1),
    rcJump:el=>jump(+el.dataset.i),replay:()=>jump(0),
    rcDetails:()=>{paused=true;go('recapDetails');},
    shareRecap:()=>{weights=false;go('recapOptions');},
    rcWeights:()=>{
      weights=!weights;render('none');document.querySelector('[data-act=rcWeights]').focus();
    },
    rcPreview:()=>go('recapPreview'),savePoster
  });
}
