function mountAgenda({SCREENS,AFTER,A,esc,fmt,go,back,openSheet,closeSheet,toast,read,persist,
  templates,render,icon,button,row,body,photo,dayName,total,weekdays,selectedDay,select}) {
  const G=Agenda;
  const byId=id=>document.getElementById(id);
  const dateLabel=key=>dayName(G.date(key));
  const heading=(title,action='back',extra='')=>`<header class="nf-bar">
    <button aria-label="Voltar" data-act="${action}">${icon('voltar')}</button><h2>${title}</h2>${extra}</header>`;
  const page=(inner,cls='')=>body(inner,'stack agenda '+cls);
  const dateInput=(label,key)=>`<label class="ag-field">${label}
    <input type="date" id="target" min="${G.today()}" max="9999-12-31" value="${key}"></label>`;
  const stats=plan=>`${plan.ex.length} exercício${plan.ex.length===1?'':'s'} · ${total(plan.ex)} séries`;
  const list=ex=>ex.map(e=>`<div class="nf-entry"><span>${esc(e.n)}</span>${G.volume(e)}</div>`).join('');
  const safe=action=>{try{return action();}catch(error){toast(error.message);}};
  const catalog=Library.catalog();
  // Exercícios próprios antigos podem ter um grupo que a biblioteca não usa mais.
  const groups=()=>[...new Set([...Library.groups,...exercises().map(e=>e.group).filter(Boolean),'Outro'])];
  const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  function showDemo(name) {
    const item=Library.find(name);
    openSheet(`<h2>${esc(item.n)}</h2><p>${esc(item.group)} · ${esc(item.eq)}</p>
      <div class="dm-stage">${Demo.draw(item.demo)}</div>
      <ol class="dm-tips">${Demo.tips(item.demo).map(tip=>`<li>${tip}</li>`).join('')}</ol>
      <small>Desenho simplificado do movimento. Se sentir dor, pare e procure um profissional.</small>
      ${calm() || Demo.still(item.demo)?'':button('demoAgain','Ver de novo','sec').replace('data-act',`data-name="${esc(item.demo)}" data-act`)}`,sheet=>{if(!calm())Demo.play(sheet.querySelector('.dm-stage'),item.demo);});
  }
  let cursor, draft, original, picked, search, group, recovery, source;

  SCREENS.calendar=()=>{
    const days=G.month(cursor);
    const active=G.entry(read(),cursor);
    const title=active.date.toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
    return page(heading('Calendário','back','<button data-act="calendarToday">Hoje</button>')+`
      <div class="nf-bar"><h2>${title}</h2><button aria-label="Mês anterior" data-act="prevMonth">${icon('voltar')}</button>
        <button aria-label="Próximo mês" data-act="nextMonth">${icon('avancar')}</button></div>
      <div class="month-grid">${weekdays.map(d=>`<small>${d[0]}</small>`).join('')}
      ${days.map((key,i)=>{
        const item=G.entry(read(),key);
        return `<button style="${i?'':'grid-column:'+(1+G.offset(key))}" aria-label="${dayName(item.date)}, ${item.status}"
          aria-pressed="${key===cursor}" data-act="calendarDay" data-key="${key}" data-status="${item.status}">
          <b>${i+1}</b></button>`;
      }).join('')}</div>
      <div class="legend">${['Concluído','Pendente','Planejado','Parcial'].map(s=>`<span data-status="${s}">${s}</span>`).join('')}</div>
      <div class="preview"><strong>${dayName(active.date)} · ${active.status}</strong>
        <h1>${esc(active.done?.title || active.plan?.t || active.partial?.title || 'Dia livre')}</h1>
        ${active.done?`<p>${active.done.log.length?active.done.log.length+' séries concluídas':esc(active.done.activity.kind)}</p>`:active.plan?`<p>${stats(active.plan)}</p>`:''}</div>
      ${button('openDate','Ver dia','bottom')}`);
  };
  function changeMonth(delta) {
    const days=G.month(cursor,delta);
    const key=days[Math.min(G.date(cursor).getDate(),days.length)-1];
    if(G.valid(key)){cursor=key;render('none');}
  }
  function begin(key,plan=G.draft(read(),key),bookmark=false) {
    original=JSON.stringify({key,plan:G.draft(read(),key),bookmark:false,custom:[]});
    draft={key,plan:G.clone(plan),bookmark,custom:[]};
    go('montar');
  }
  const unchanged=()=>JSON.stringify(draft)===original;
  function redraw() {
    const top=document.querySelector('.agenda').scrollTop;
    render('none');
    document.querySelector('.agenda').scrollTop=top;
  }
  SCREENS.montar=()=>{
    const {key,plan,bookmark}=draft;
    return page(heading('Editar treino','cancelPlan')+`
      <div><strong>${dateLabel(key)}</strong>
        <input id="planTitle" maxlength="70" placeholder="Nome do treino" aria-label="Nome do treino" value="${esc(plan.t)}">
        <p>${stats(plan)}</p></div>
      ${read().run?.day===key?'<p>As alterações valem para a próxima sessão. O treino iniciado continua igual.</p>':''}
      <div id="exercises">${plan.ex.map((e,i)=>`<div class="ag-ex">
        <span class="ag-grip" aria-hidden="true">${i+1}</span>
        <button data-act="editExercise" data-i="${i}">${esc(e.n)}
          <small>${G.volume(e)} · ${esc(e.eq)} · ${e.unit?'':e.kg?fmt(e.kg)+' kg · ':'sem carga · '}${e.rest??90} s</small></button>
        <button aria-label="Opções de ${esc(e.n)}" data-act="exerciseMenu" data-i="${i}">•••</button></div>`).join('')}
        ${row('goAdd','mais','Adicionar exercício')+row('savedPlans','salvar','Usar treino salvo')}</div>
      ${plan.ex.length>1?'<small>Arraste pelo número ou use o menu ••• para mudar a ordem.</small>':''}
      <label class="ag-check"><input type="checkbox" id="bookmark" ${bookmark?'checked':''}>Guardar uma cópia em Treinos salvos</label>
      ${button('saveWorkout','Salvar treino','bottom')}`);
  };
  function move(i,to) {
    const ex=draft.plan.ex;
    if(i!==to && to>=0 && to<ex.length) ex.splice(to,0,ex.splice(i,1)[0]);
    closeSheet(true);redraw();
  }
  AFTER.montar=()=>{
    byId('planTitle').oninput=e=>{draft.plan.t=e.target.value;};
    byId('bookmark').onchange=e=>{draft.bookmark=e.target.checked;};
    const rows=[...document.querySelectorAll('.ag-ex')];
    rows.forEach((el,i)=>{
      const grip=el.querySelector('.ag-grip');
      grip.onpointerdown=e=>{
        if(!e.isPrimary || e.button!==0)return;
        grip.setPointerCapture(e.pointerId);
        const centers=rows.map(r=>r.getBoundingClientRect().top+r.offsetHeight/2);
        let to=i;
        el.classList.add('moving');
        grip.onpointermove=ev=>{
          el.style.transform=`translateY(${ev.clientY-e.clientY}px)`;
          to=centers.reduce((j,y,k)=>Math.abs(ev.clientY-y)<Math.abs(ev.clientY-centers[j])?k:j,i);
          rows.forEach((r,k)=>r.classList.toggle('drop-target',to===k && k!==i));
        };
        grip.onpointerup=()=>move(i,to);
        grip.onpointercancel=redraw;
      };
    });
  };
  function menu(i) {
    const ex=draft.plan.ex;
    const option=(act,title)=>`<button class="nf-entry" data-act="${act}" data-i="${i}">${title}</button>`;
    openSheet(`<h2>${esc(ex[i].n)}</h2>${option('editExercise','Editar exercício')}
      ${i>0?option('moveUp','Mover para cima'):''}${i<ex.length-1?option('moveDown','Mover para baixo'):''}
      ${option('removeExercise','Remover do treino')}`);
  }
  function savePlan() {
    const {plan,key,custom,bookmark}=draft;
    const next=safe(()=>G.save(read(),key,plan,{custom,bookmark}));
    if(next && persist(next)){draft=null;select(key);toast('Treino salvo.');}
  }

  const exercises=()=>[...catalog,...read().customExercises,...draft.custom];
  function matches(item) {
    const known=Library.find(item.n), text=Library.plain([item.n,item.group,item.eq,...(known?.names||[])].join(' '));
    return Library.plain(search).split(' ').every(word=>text.includes(word));
  }
  function results() {
    const included=new Set(draft.plan.ex.map(e=>G.normalize(e.n)));
    const html=exercises().map((e,i)=>{
      if((group!=='Todos' && e.group!==group) || !matches(e))return '';
      const has=included.has(G.normalize(e.n));
      const known=Library.find(e.n);
      return `<div class="ag-find">${known?`<button data-act="demo" data-name="${esc(e.n)}" aria-label="Como fazer ${esc(e.n)}">${Demo.draw(known.demo)}</button>`:`<i>${icon('treino')}</i>`}
        <button class="nf-entry" data-act="pick" data-i="${i}" aria-pressed="${picked.has(i)}" ${has?'disabled':''}>
        <span>${esc(e.n)}<small>${esc(e.group)} · ${esc(e.eq)}</small></span>
        ${has?'No treino':icon(picked.has(i)?'feito':'mais')}</button></div>`;
    }).join('');
    byId('matches').innerHTML=html || '<p>Nenhum exercício encontrado.</p>';
    const add=byId('addPicked');
    add.disabled=!picked.size;
    add.textContent=picked.size?`Adicionar ${picked.size} exercício${picked.size===1?'':'s'}`:'Escolha exercícios';
  }
  SCREENS.adicionar=()=>page(heading('Adicionar exercício')+`
    <label class="ag-search">${icon('busca')}<input id="searchExercise" type="search" aria-label="Buscar exercício" placeholder="Buscar exercício ou grupo" value="${esc(search)}"></label>
    <div class="ag-groups">${['Todos',...groups()].map(g=>`<button aria-pressed="${group===g}" data-act="grp">${g}</button>`).join('')}</div>
    <div class="ag-results" id="matches"></div>
    <div>${row('ownEx','editar','Criar exercício próprio')}
      <button class="btn" data-act="addPicked" id="addPicked"></button></div>`,'finder');
  AFTER.adicionar=()=>{
    byId('searchExercise').oninput=e=>{search=e.target.value;results();};
    results();
  };
  function addSelected() {
    const items=exercises();
    for(const i of picked)draft.plan.ex.push({...items[i]});
    back();
  }
  const input=(id,title,value,mode='numeric')=>`<label class="ag-field">${title}
    <input id="${id}" inputmode="${mode}" maxlength="${mode==='text'?60:10}" value="${esc(value)}"></label>`;
  SCREENS.exercise=({i})=>{
    const own=i==null;
    const item=own?{n:search,eq:'Livre',sets:3,reps:12,kg:0}:draft.plan.ex[i];
    return page(heading(own?'Criar exercício':'Editar exercício')+`<strong>${dateLabel(draft.key)}</strong>
      ${own?input('name','Nome',item.n,'text')+`<label class="ag-field">Grupo muscular
        <select id="muscle">${groups().map(g=>`<option ${g===group?'selected':''}>${g}</option>`).join('')}</select></label>`+
        input('equipment','Equipamento',item.eq,'text'):`<div><h1>${esc(item.n)}</h1><p>${esc(item.eq)}</p></div>
        ${Library.find(item.n)?`<button class="nf-row" data-act="demo" data-name="${esc(item.n)}">${icon('iniciar')}Como fazer</button>`:''}`}
      <div class="ag-fields">${input('sets','Séries',item.sets)+input('repetitions','Quantidade',item.reps)+`<label class="ag-field">Medida
        <select id="unit">${[['','Repetições'],['s','Segundos'],['min','Minutos']].map(([v,t])=>`<option value="${v}" ${v===(item.unit||'')?'selected':''}>${t}</option>`).join('')}</select></label>`+
        input('weight','Carga em kg',fmt(item.kg).replaceAll('.',''),'decimal')+input('restSeconds','Descanso em s',item.rest??90)}</div>
      ${own?'<p>O exercício ficará na biblioteca quando você salvar o treino.</p>':''}
      <button class="btn bottom" data-act="applyExercise" data-i="${i??''}">${own?'Criar e adicionar':'Aplicar ao treino'}</button>`);
  };
  function applyExercise(index) {
    const own=index==='';
    const value=id=>byId(id).value.trim();
    const number=id=>/^\d+(?:[.,]\d{1,3})?$/.test(value(id))?Number(value(id).replace(',','.')):NaN;
    const base=own?{n:value('name'),eq:value('equipment'),group:value('muscle')}:draft.plan.ex[index];
    if(own && exercises().some(e=>G.normalize(e.n)===G.normalize(base.n)))return toast('Esse exercício já está na biblioteca.');
    const {unit:old,...plain}=base, unit=value('unit');
    const item=safe(()=>G.validate({...plain,...(unit?{unit}:{}),sets:number('sets'),reps:number('repetitions'),kg:number('weight'),rest:number('restSeconds')}));
    if(!item)return;
    if(own){
      draft.custom.push(item);
      picked.add(exercises().length-1);
      back();
      addSelected();
    }else{
      draft.plan.ex[index]=item;
      back();
    }
  }

  SCREENS.savedPlans=()=>page(heading('Treinos salvos')+`<div>${templates().map((plan,i)=>`
    <button class="nf-entry" data-act="useSaved" data-i="${i}"><span>${esc(plan.t)}
    <small>${i<read().templates.length?'Minha ficha':'Modelo NeoFit'} · ${stats(plan)}</small></span>${icon('avancar')}</button>`).join('')}</div>`);
  SCREENS.template=({i,inside})=>{
    const plan=templates()[i];
    return page(heading('Treino salvo')+photo(10)+`<div><h1>${esc(plan.t)}</h1><p>${stats(plan)}</p></div>
      <div>${list(plan.ex)}</div>${inside?`<strong>${dateLabel(draft.key)}</strong>`:dateInput('Usar em',source)}
      <p>A ficha substitui o treino do dia somente ao salvar no editor.</p>
      <button class="btn bottom" data-act="applyTemplate" data-i="${i}" data-inside="${inside}">Abrir no editor</button>`);
  };
  function applyTemplate(el) {
    const plan=templates()[el.dataset.i];
    if(el.dataset.inside==='true'){
      draft.plan=G.clone(plan);
      back();back();
    }else{
      const key=byId('target').value;
      if(!G.valid(key)||key<G.today())return toast('Escolha hoje ou uma data futura.');
      begin(key,plan);
    }
  }

  SCREENS.makeUp=()=>{
    const {plan,remaining}=G.entry(read(),source);
    return page(heading('Repor exercícios')+`<div><strong>De ${dateLabel(source)}</strong><h1>${esc(plan.t)}</h1></div>
      ${dateInput('Repor em',recovery.to)}
      <div><h2>O que deseja incluir?</h2>${remaining.map(i=>{
        const e=plan.ex[i];
        return `<label class="nf-entry"><span>${esc(e.n)}<small>${G.volume(e)} · ${esc(e.eq)}</small></span>
          <input type="checkbox" data-replace="${i}" ${recovery.indices.includes(i)?'checked':''}></label>`;
      }).join('')}</div>
      ${button('previewMakeUp','Revisar reposição','bottom')}`);
  };
  function previewMakeUp() {
    const to=byId('target').value;
    const indices=[...document.querySelectorAll('[data-replace]:checked')].map(el=>Number(el.dataset.replace));
    const next=safe(()=>G.reschedule(read(),source,to,indices));
    if(!next)return;
    recovery={to,indices};
    go('previewMakeUp',{plan:next.agenda[to]});
  }
  SCREENS.previewMakeUp=({plan})=>{
    const count=recovery.indices.length, split=plan.ex.length-count;
    return page(heading('Revisar reposição')+`<div><strong>${dateLabel(recovery.to)}</strong><h1>${esc(plan.t)}</h1>
      <p>${stats(plan)}</p></div>${split?`<div><h2>Já agendados</h2>${list(plan.ex.slice(0,split))}</div>`:''}
      <div><h2>Adicionar ao treino</h2>${list(plan.ex.slice(split))}</div>
      ${button('confirmMakeUp','Confirmar reposição','bottom')}`);
  };

  Object.assign(A,{
    demo:el=>showDemo(el.dataset.name),
    demoAgain:el=>{Demo.play(document.querySelector('.dm-stage'),el.dataset.name);},
    calendar:()=>{cursor=selectedDay();go('calendar');},
    calendarToday:()=>{cursor=G.today();render('none');},
    prevMonth:()=>changeMonth(-1),nextMonth:()=>changeMonth(1),
    calendarDay:el=>{cursor=el.dataset.key;render('none');},
    openDate:()=>select(cursor),
    goMontar:()=>begin(selectedDay()),
    newTemplate:()=>begin(G.today(),{t:'',ex:[]},true),
    cancelPlan:()=>unchanged()?A.discardPlan():openSheet(`<h2>Descartar alterações?</h2>
      <p>O treino salvo continua igual.</p>${button('closeSheet','Continuar editando')+button('discardPlan','Descartar alterações','sec')}`),
    discardPlan:()=>{draft=null;back();},
    saveWorkout:savePlan,
    exerciseMenu:el=>menu(+el.dataset.i),
    editExercise:el=>go('exercise',{i:+el.dataset.i}),
    moveUp:el=>move(+el.dataset.i,+el.dataset.i-1),
    moveDown:el=>move(+el.dataset.i,+el.dataset.i+1),
    removeExercise:el=>{draft.plan.ex.splice(+el.dataset.i,1);closeSheet(true);redraw();},
    goAdd:()=>{picked=new Set();search='';group='Todos';go('adicionar');},
    grp:el=>{
      group=el.textContent;
      document.querySelectorAll('.ag-groups button').forEach(b=>b.setAttribute('aria-pressed',b===el));
      results();document.querySelector('.ag-results').scrollTop=0;
    },
    pick:el=>{const i=+el.dataset.i;if(picked.has(i))picked.delete(i);else picked.add(i);results();},
    addPicked:addSelected,ownEx:()=>go('exercise'),applyExercise:el=>applyExercise(el.dataset.i),
    savedPlans:()=>{source=selectedDay();go('savedPlans');},
    useSaved:el=>{
      if(!el.closest('.agenda'))source=G.today();
      go('template',{i:+el.dataset.i,inside:!!draft});
    },
    applyTemplate,
    makeUp:()=>{source=selectedDay();recovery={to:G.today(),indices:[]};go('makeUp');},
    previewMakeUp,
    confirmMakeUp:()=>{
      const next=safe(()=>G.reschedule(read(),source,recovery.to,recovery.indices));
      if(next && persist(next)){select(recovery.to);toast('Reposição agendada.');}
    }
  });
}
