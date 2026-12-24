// Interface de treino. Os dados ficam no mesmo armazenamento da aplicação.
function mountTraining({SCREENS, AFTER, A, I, esc, fmt, header, go, tab, back, openSheet,
  closeSheet, toast, read, persist, templates, resetApp, render, cloud, social}) {
  const W = Workout;
  const icon = (name,size=22) => `<img class="symbol" alt="" width="${size}" height="${size}" src="assets/icons/${name}.svg">`;
  const brand = '<span class="brand"><i></i>NeoFit</span>';
  const photo = (i,cls='') => `<img class="cover ${cls}" alt="" src="assets/fit${i}.jpg">`;
  const button = (act,label,cls='') => `<button type="button" class="btn ${cls}" data-act="${act}">${label}</button>`;
  const row = (act,symbol,label) => `<button class="nf-row" data-act="${act}">${icon(symbol)}${label}${I.chev()}</button>`;
  const clock = ms => `${Math.floor(ms/60000)}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}`;
  const dayName = date => date.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'}).replace('-feira','');
  const dateOf = record => new Date(record.day+'T12:00:00');
  const last = log => log[log.length-1];
  const label = item => item.reps == null ? 'Concluída' : item.unit ? Agenda.amount(item) : `${fmt(item.kg ?? 0)} kg × ${item.reps}`;
  const body = (content,cls='') => `<div class="body nf ${cls}">${content}</div>`;
  const getRun = () => read().run;
  const update = run => persist({...read(),run});
  const total = plan => plan.reduce((sum,item)=>sum+item.sets,0);
  const screen = name => go(name,{}, {replace:true,anim:'fade'});
  const bar = `<header class="nf-bar">${brand}<button aria-label="Ajuda" data-act="help">?</button>
    <button aria-label="Notificações" data-act="bell">${icon('avisos')}</button></header>`;
  let interval;
  let selected = null;
  let viewed = null;
  let editing = null;

  SCREENS.tour = () => {
    const state = read();
    const options = [['series','progresso','Registrar séries','Cargas e repetições'],
      ['nutri','nutricao','Nutrição','Refeições e água'],['comu','comunidade','Comunidade','Grupos e conversas']];
    return body(`<header class="nf-bar">${brand}<button data-act="intro">Ver tour</button></header>
      ${photo(10,'welcome')}<h1>O que você quer acompanhar?</h1><p>Treinos e calendário já estão incluídos.</p>
      <div class="options">${options.map(([key,symbol,title,desc])=>`
        <button role="switch" aria-checked="${state.parts[key]}" data-act="part" data-k="${key}">
          ${icon(symbol)}<span><b>${title}</b><small>${desc}</small></span>
          <i class="tog ${state.parts[key]?'on':''}"></i>
        </button>`).join('')}</div>
      <p class="hint">Mude suas escolhas em Perfil e Configurações. Veja a <a href="privacidade.html" target="_blank" rel="noopener">política de privacidade</a>.</p>
      ${button('tourEnd','Começar','bottom')}`,'stack');
  };
  SCREENS.intro = () => body(`${header('Como usar','')}
    ${photo(0,'intro')}<h1>Seu primeiro treino</h1>
    ${[['Escolha o dia','Toque em uma data para ver o treino.'],['Ajuste os exercícios','Abra o editor ou use uma ficha salva.'],
       ['Registre as séries','Ajuste a carga e confirme as repetições.'],['Veja sua evolução','Consulte seu histórico de séries.']]
      .map(([t,d],i)=>`<div class="guide"><strong>0${i+1}</strong><span><b>${t}</b><small>${d}</small></span></div>`).join('')}
    ${button('back',read().tourDone?'Voltar ao treino':'Escolher preferências','bottom')}`,'stack');


  const G=Agenda;
  const selectedDay=()=>selected || G.today();
  const weekdays=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
  mountAgenda({SCREENS,AFTER,A,esc,fmt,go,back,openSheet,closeSheet,toast,read,persist,
    templates,render,icon,button,row,body,photo,dayName,total,weekdays,selectedDay,
    select:key=>{selected=key;tab('treino');}});

  mountNutrition({SCREENS,AFTER,A,esc,fmt,go,back,tab,openSheet,closeSheet,toast,read,persist,
    render,icon,button,row,body,dayName,weekdays});
  mountProfile({SCREENS,AFTER,A,read,persist,templates,resetApp,render,go,back,openSheet,
    esc,fmt,icon,button,body,dayName,cloud,social,toast,saveVisibility:label=>ui.setVisibility(label)});
  mountAccount({SCREENS,AFTER,A,read,persist,render,go,back,tab,openSheet,closeSheet,toast,esc,fmt,icon,button,body,cloud});
  const ui=mountCommunity({SCREENS,AFTER,A,read,persist,render,go,back,tab,openSheet,closeSheet,toast,esc,fmt,icon,button,body,dayName,cloud,social});
  mountChat({SCREENS,AFTER,A,read,persist,render,go,back,openSheet,closeSheet,toast,esc,fmt,icon,button,social,ui,templates});
  const recovery=mountRecovery({SCREENS,A,read,persist,render,go,back,toast,fmt,icon,button,body,dayName});
  const imported=mountImport({SCREENS,AFTER,A,read,persist,render,go,back,openSheet,closeSheet,toast,esc,fmt,icon,button,body,dayName,clock});
  mountAlerts({SCREENS,AFTER,A,render,go,openSheet,toast,esc,icon,button,body,cloud});
  mountRecap({SCREENS,AFTER,A,read,render,go,back,body,icon,button,esc,fmt,toast});

  function dates() {
    return G.week(selectedDay()).map((key,i)=>({...G.entry(read(),key),short:weekdays[i]}));
  }
  function weekly(items,active) {
    const count=items.filter(item=>item.done || item.activity).length;
    const title=items.some(d=>d.today)?'Sua semana':active.date.toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
    return `<div class="week-nav"><h2>${title}</h2>
      <button aria-label="Calendário" data-act="calendar">${icon('calendario')}</button>
      <button data-act="trail">Ver trilha</button></div>
      <div class="dates">${items.map(item=>`<button aria-label="${dayName(item.date)}, ${item.status}"
        aria-pressed="${item===active}" data-act="selectDate" data-key="${item.key}">
        ${item.short}<b>${item.date.getDate()}</b><small data-status="${item.status}">${item.done?'✓':item.today?'hoje':item.status==='Livre'?'':'●'}</small>
      </button>`).join('')}</div>
      <div class="week-meter"><i style="width:${count/7*100}%"></i></div>
      <p>${count===1?'1 dia de treino':count+' dias de treino'} nesta semana</p>`;
  }
  // Uma atividade importada aparece junto do treino planejado, sem tomar o lugar dele.
  function dayContent(item) {
    const {activity}=item;
    return dayPlan(item)+(activity?`<button class="nf-entry" data-act="details" data-id="${esc(activity.id)}"><span>${esc(activity.title)}<small>${esc(imported.describe(activity))} · ${esc(activity.from?.app || '')}</small></span>${I.chev()}</button>`:'');
  }
  function dayPlan(item) {
    const {done,date,today,plan,key,partial,status,remaining}=item;
    const r=read().run;
    const edit=row('goMontar','lista',plan?'Ver e editar treino':'Montar treino');
    const details=record=>`<button class="btn sec" data-act="details" data-id="${esc(record.id)}">Ver resumo${record.partial?' parcial':''}</button>`;
    if (r && today) return `<div class="resume"><strong>Treino ${r.pausedAt==null?'em andamento':'pausado'}</strong>
      <h1>${esc(r.title)}</h1><p>${esc(r.plan[r.i].n)} · série ${r.set} de ${r.plan[r.i].sets}</p>
      <p>${clock(W.duration(r,Date.now()))} · ${r.log.length} de ${total(r.plan)} séries</p>
      ${button('resume','Retomar treino')+button('pause','Ver opções do treino','linklike')}</div>${edit}`;
    if (done) return `${photo(1)}<strong>Concluído · ${dayName(date)}</strong><h1>${esc(done.title)}</h1>
      <p>${done.log.length?`${clock(done.durationMs)} · ${done.log.length} séries`:esc(imported.describe(done))}</p>${details(done)}
      ${today?(plan?button('start','Iniciar outro treino','linklike'):'')+edit:''}`;
    const previous=key<G.today();
    const exercises=plan?.ex || [];
    return `${today?photo(9):''}<strong>${dayName(date)} · ${status}</strong>
      <h1>${esc(plan?.t || partial?.title || 'Sem treino agendado')}</h1>
      ${plan?`<p>${exercises.length} exercício${exercises.length===1?'':'s'} · ${total(exercises)} séries</p>`:''}
      ${!today?exercises.map((e,i)=>`<div class="nf-entry"><span>${esc(e.n)}${read().moved[key]?.[i]?`<small>Reagendado para ${dayName(G.date(read().moved[key][i]))}</small>`:''}</span>${G.volume(e)}</div>`).join(''):''}
      ${today && plan?button('start',icon('iniciar',19)+' Iniciar treino'):''}
      ${today && !plan && !partial?'<p>Comece com um modelo pronto ou escolha seus exercícios.</p>'+button('savedPlans','Usar um treino pronto'):''}
      ${partial?details(partial):''}
      ${previous?(remaining.length?button('makeUp','Repor exercícios'):''):edit+(!plan && !today?row('savedPlans','salvar','Usar treino salvo'):'')}`;
  }
  SCREENS.treino = () => {
    const days=dates();
    const active=days.find(d=>d.key===selectedDay()) || days[0];
    return body(bar+weekly(days,active)+dayContent(active)+(active.today?recovery.card():button('today','Voltar para hoje','linklike'))+
      row('history','progresso','Histórico de treinos'),'with-tabs home');
  };
  SCREENS.trilha = () => {
    const items = dates();
    const xs = [108,233,123,237,115,224,136];
    const path = xs.reduce((line,x,i)=>{
      const y = 470-i*67;
      return i ? line+' C'+xs[i-1]+' '+(y+31)+' '+x+' '+(y+36)+' '+x+' '+y : 'M'+x+' '+y;
    },'');
    return body(`${header('Trilha semanal','')}
      <div class="nf-map">
      <svg viewBox="0 0 350 540" preserveAspectRatio="none" aria-hidden="true">
        <path d="${path}" stroke="#09090f" stroke-width="17" fill="none"/>
        <path d="${path}" stroke="#6f6097" stroke-width="8" fill="none"/></svg>
      ${items.map((item,i)=>`<button class="${item.done?'done':item.today?'current':''} ${item.status==='Pendente'?'missed':!item.plan?'free':''}" data-act="mapDate" data-key="${item.key}"
        style="left:${xs[i]/3.5}%;top:${(470-i*67)/5.4}%">
        ${icon(item.done?'feito':item.status==='Pendente'?'pendente':!item.plan?'descanso':'treino',20)}
        <span>${item.today?'Hoje':item.short} · ${item.date.getDate()}</span></button>`).join('')}</div>
      ${button('today','Ver treino de hoje','sec')}`);
  };
  const running = () => screen(W.rest(getRun(),Date.now()) ? 'descanso' : 'ativo');
  function runTop(title) {
    return `<header class="nf-bar"><button aria-label="Pausar e sair" data-act="pause">${icon('voltar')}</button>
      <h2>${esc(title)}</h2><button data-act="pause">Pausar</button></header>`;
  }
  function stepper(key,title,value,step) {
    const change = (dir,symbol) => `<button aria-label="${dir<0?'Diminuir':'Aumentar'} ${title.toLowerCase()}"
      data-act="step" data-key="${key}" data-change="${step*dir}">${symbol}</button>`;
    return `<div class="nf-step"><p>${title}</p><div>${change(-1,'−')}<b>${fmt(value)}</b>${change(1,'+')}</div></div>`;
  }
  const measure = item => ({s:'Segundos',min:'Minutos'})[item.unit] || 'Repetições';
  SCREENS.ativo = () => {
    const r=getRun(), ex=r.plan[r.i], previous=last(r.log);
    return body(`${runTop(r.title)}
      <div class="nf-between"><strong>Exercício ${r.i+1} de ${r.plan.length}</strong><b id="clock">${clock(W.duration(r,Date.now()))}</b></div>
      <div class="pieces">${r.plan.map((p,i)=>`<i style="--progress:${i<r.i?100:i===r.i?(r.set-1)/p.sets*100:0}%"></i>`).join('')}</div>
      <h1>${esc(ex.n)}</h1><div class="nf-between ex-info"><p>Série ${r.set} de ${ex.sets} · ${esc(ex.eq)}</p>${Library.find(ex.n)?`<button class="linklike" data-act="demo" data-name="${esc(ex.n)}">Como fazer</button>`:''}</div>
      ${r.track ? (ex.unit?'':stepper('kg','Carga em kg',r.kg,2.5))+stepper('reps',measure(ex),r.reps,ex.unit==='s'?5:1)
        : '<p class="resume">Registro de cargas e repetições desligado. Confirme cada série ao terminar.</p>'}
      ${previous && r.track ? `<button class="correction" data-act="correct" data-index="${r.log.length-1}">
        <span>✓ ${esc(previous.n)} · série ${previous.set}<small>${label(previous)}</small></span>Corrigir</button>`:''}
      ${button('complete',r.i===r.plan.length-1 && r.set===ex.sets?'Concluir treino':'Concluir série '+r.set,'bottom')}`,'stack active-run');
  };
  SCREENS.descanso = () => {
    const r=getRun(), ex=r.plan[r.i], previous=last(r.log), left=W.rest(r,Date.now());
    return body(`${runTop('Descanso')}
      <p class="center">${esc(previous.n)} · série ${previous.set} concluída</p>
      <div id="timer" style="--left:${left/r.restTotal*360}deg"><div><b id="remaining" role="timer">${clock(left*1000)}</b>
        <small>de ${clock(r.restTotal*1000)}</small></div></div>
      <div class="rest-actions"><button data-act="rest" data-change="-15">−15 s</button><button data-act="rest" data-change="15">+15 s</button></div>
      <strong>Próxima série</strong><div class="nf-between"><h2>${esc(ex.n)}</h2><span>${r.set} de ${ex.sets}</span></div>
      ${r.track && r.i===previous.i?`<p>Última série · ${label(previous)}</p>`:''}
      ${button('skip','Pular descanso','bottom')}`,'stack');
  };
  AFTER.ativo = AFTER.descanso = () => {
    clearInterval(interval);
    interval = setInterval(()=>{
      const run=getRun(), timer=document.getElementById('timer'), elapsed=document.getElementById('clock');
      if(!run || run.pausedAt!=null || (!timer && !elapsed)) return clearInterval(interval);
      const now = Date.now();
      if(elapsed) elapsed.textContent=clock(W.duration(run,now));
      if(timer) {
        const left=W.rest(run,now);
        if(!left) {
          clearInterval(interval);
          Alerts.restEnd(`${run.plan[run.i].n} · série ${run.set}`);
          screen('ativo');
          return;
        }
        timer.style.setProperty('--left',left/run.restTotal*360+'deg');
        document.getElementById('remaining').textContent=clock(left*1000);
      }
    },250);
  };
  function summary(session) {
    const count = new Set(session.log.map(s=>s.i)).size;
    return `<strong>${dayName(dateOf(session))} · ${session.partial?'Parcial':'Concluído'}</strong>
      <h1>${esc(session.title)}</h1><div class="nf-stats">
      <span>${session.durationMs?clock(session.durationMs):'–'}<small>Duração</small></span>${session.log.length?`<span>${count}<small>Exercícios</small></span>
      <span>${session.log.length}<small>Séries</small></span>`:''}</div>${imported.info(session)}`;
  }
  SCREENS.resumo = () => body(`<header class="nf-bar">${brand}<button data-act="back">Fechar</button></header>
    ${photo(1)}${summary(viewed)}<p>Só você vê este registro.</p>
    ${read().parts.comu && !viewed.partial && viewed.log.length?button('soShareWorkout','Compartilhar resumo','sec').replace('data-act',`data-id="${esc(viewed.id)}" data-act`):''}
    ${viewed.log.length?button('review','Revisar séries','bottom'):''}${button('today','Voltar ao treino',viewed.log.length?'linklike':'bottom')}
    ${viewed.from?button('importRemove','Apagar este registro','linklike').replace('data-act',`data-id="${esc(viewed.id)}" data-act`):''}`,'stack');
  SCREENS.historico = () => body(`${header('Histórico','Treinos neste dispositivo')}
    ${read().sessions.map(record=>`<button class="nf-entry" data-act="details" data-id="${esc(record.id)}">
      <span>${esc(record.title)}<small>${dateOf(record).toLocaleDateString('pt-BR')} · ${record.partial?'Parcial':record.from?esc(record.from.app):'Concluído'}</small>
      </span>${record.durationMs?clock(record.durationMs):''} ${I.chev()}</button>`).join('') || '<p>Seu primeiro treino salvo aparecerá aqui.</p>'}
    ${row('importer','enviar','Importar treinos')}`);
  SCREENS.series = () => body(`${header('Revisar séries',dateOf(viewed).toLocaleDateString('pt-BR'))}
    ${viewed.log.map((s,i)=>`${i===0 || viewed.log[i-1].i!==s.i ? `<h2>${esc(s.n)}</h2>`:''}
      <div class="nf-entry"><span>Série ${s.set}</span>${label(s)}
        ${viewed.track?`<button aria-label="Editar série ${s.set}" data-act="correct" data-index="${i}">${icon('editar')}</button>`:''}
      </div>`).join('')}${button('back','Concluir','bottom')}`,'stack');
  function paused(mode='menu') {
    const r=getRun();
    const choices = {
      menu:`<h1>Treino pausado</h1><p>${esc(r.plan[r.i].n)} · série ${r.set} · ${clock(W.duration(r,Date.now()))}</p>
        ${button('resume','Continuar treinando')+button('today','Salvar e sair','sec')}
        ${r.log.length?button('confirmPartial','Encerrar e revisar','sec'):''}
        ${button('confirmDiscard','Descartar treino','danger')}`,
      discard:`<h1>Descartar treino?</h1><p>As séries desta sessão serão apagadas.</p>
        ${button('cancel','Voltar','sec')+button('discard','Descartar sessão','danger')}`,
      partial:`<h1>Encerrar agora?</h1><p>Você fez ${r.log.length} de ${total(r.plan)} séries. O registro ficará no histórico como parcial.</p>
        ${button('partial','Salvar treino parcial')+button('cancel','Voltar','sec')}`
    };
    return body(`<div class="paused">${choices[mode]}</div>`,'stack');
  }
  SCREENS.pausado = ({mode}) => paused(mode);
  function finish(next) {
    if(!persist(next)) return;
    if(next.run) return running();
    viewed=next.sessions[0];
    selected=null;
    tab('treino');
    go('resumo');
  }
  Object.assign(A,{
    intro:()=>go('intro'),help:()=>go('guide'),trail:()=>go('trilha'),
    history:()=>go('historico'),
    today:()=>{selected=null;tab('treino');},
    selectDate:el=>{selected=el.dataset.key;render('none');},
    mapDate:el=>{selected=el.dataset.key;tab('treino');},
    details:el=>{viewed=read().sessions.find(item=>item.id===el.dataset.id);if(viewed)go('resumo');},
    review:()=>go('series'),
    start:()=>{
      const state=read();
      if(state.run) return A.resume();
      const plan=state.agenda[G.today()];
      if(!plan || selectedDay()!==G.today()) return A.today();
      // Sem carga na ficha, a primeira série parte da última carga registrada no mesmo exercício.
      const previous=e=>{
        for(const {log} of state.sessions) {
          const done=log.findLast(s=>s.n===e.n && s.eq===e.eq && s.kg!=null);
          if(done)return done.kg;
        }
        return 0;
      };
      const run=W.start(plan.ex.map(e=>e.kg?e:{...e,kg:previous(e)}),plan.t,state.parts.series,Date.now(),crypto.randomUUID());
      if(update(run)) go('ativo');
    },
    step:el=>{
      const {key,change}=el.dataset;
      const run=getRun();
      const value=Math.max(key==='kg'?0:1,run[key]+Number(change));
      if(update({...run,[key]:value})) {
        el.parentElement.querySelector('b').textContent=fmt(value);
      }
    },
    complete:()=>{Alerts.unlock();finish(W.complete(read(),Date.now()));},
    rest:el=>{if(update(W.adjustRest(getRun(),Number(el.dataset.change),Date.now())))running();},
    skip:()=>{if(update(W.adjustRest(getRun(),0,Date.now())))running();},
    pause:()=>{if(update(W.pause(getRun(),Date.now())))screen('pausado');},
    cancel:()=>screen('pausado'),
    confirmPartial:()=>go('pausado',{mode:'partial'},{replace:true}),
    confirmDiscard:()=>go('pausado',{mode:'discard'},{replace:true}),
    resume:()=>{Alerts.unlock();if(update(W.resume(getRun(),Date.now())))running();},
    discard:()=>{if(update(null)) A.today();},
    partial:()=>finish(W.partial(read(),Date.now())),
    correct:el=>{
      editing=Number(el.dataset.index);
      const record=el.closest('.active-run') ? getRun() : viewed;
      const item=record.log[editing];
      openSheet(`<h2>Corrigir série ${item.set}</h2><p>${esc(item.n)}</p>
        ${item.unit?'':`<label class="nf-field">Carga em kg<input inputmode="decimal" id="kg" value="${fmt(item.kg ?? 0).replaceAll('.','')}"></label>`}
        <label class="nf-field">${measure(item)}<input inputmode="numeric" id="reps" value="${item.reps ?? ''}"></label>
        ${button('applyEdit','Salvar correção')}`,sheet=>sheet.querySelector('input').focus());
    },
    applyEdit:()=>{
      const field=id=>(document.getElementById(id)?.value ?? '0').trim().replace(',','.');
      const weight=field('kg'), reps=field('reps');
      if(!/^\d+(\.\d{1,3})?$/.test(weight) || !/^\d+$/.test(reps) || Number(reps)<1 ||
          !Number.isSafeInteger(Number(reps)) || !Number.isFinite(Number(weight)))
        return toast('Confira os valores e use números inteiros acima de zero.');
      const active=!!document.querySelector('.active-run');
      const result=W.correct(active?getRun():viewed,editing,Number(weight),Number(reps));
      if(active) {
        if(!update(result))return;
      } else {
        const sessions=read().sessions.map(s=>s.id===result.id?result:s);
        if(!persist({...read(),sessions}))return;
        viewed=result;
      }
      closeSheet(true);render('none');toast('Série corrigida.');
    }
  });
}
