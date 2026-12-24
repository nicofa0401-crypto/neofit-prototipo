// Perfil local. Os resultados são calculados novamente a cada consulta ao histórico.
function mountProfile({SCREENS,AFTER,A,read,persist,templates,resetApp,render,go,back,openSheet,
  esc,fmt,icon,button,body,dayName,cloud,social,toast,saveVisibility}) {
  const G=Agenda;
  const summary=()=>Progress.summary(read().sessions);
  const date=key=>G.date(key).toLocaleDateString('pt-BR');
  const page=(content,cls='')=>body(content,'stack pf '+cls);
  const top=(title,right='')=>`<header class="nf-bar"><button aria-label="Voltar" data-act="back">${icon('voltar')}</button>
    <h2>${title}</h2>${right}</header>`;
  const link=(act,symbol,title,sub='',attr='')=>`<button class="nf-entry" data-act="${act}" ${attr}>${icon(symbol)}
    <span>${title}${sub?`<small>${sub}</small>`:''}</span>${icon('avancar',18)}</button>`;
  const noun=(n,s,p=s+'s')=>n===1?s:p;
  function identity() {
    const {name,bio}=read().profile;
    const initials=name.trim().split(/\s+/).slice(0,2).map(s=>Array.from(s)[0]).join('');
    return `<button class="pf-person" data-act="editProfile" aria-label="Editar perfil">
      <i>${initials?esc(initials.toUpperCase()):icon('perfil',34)}</i>
      <span><b>${esc(name||'Seu perfil')}</b><small>${bio?esc(bio):'Adicionar nome e descrição'}</small></span>
      ${icon('editar',20)}</button>`;
  }
  const meter=({count,goal},detailed=false)=>`<div class="pf-meter">
    ${detailed?`<div class="pf-total"><b>${fmt(count)}</b> de ${fmt(goal)} concluídos</div>`:
      `<div>Meta de ${goal} ${noun(goal,'treino')}<b>${count} de ${goal}</b></div>`}
    <progress aria-label="Treinos concluídos" value="${count}" max="${goal}"></progress></div>`;
  SCREENS.perfil=()=>{
    const data=summary();
    return page(`<header class="nf-bar"><h1>Perfil</h1><button aria-label="Ajustes" data-act="config">${icon('ajustes',25)}</button></header>
      ${identity()}
      <div class="nf-stats">
        <span>${fmt(data.count)}<small>${noun(data.count,'Treino')}</small></span>
        <span>${fmt(data.sequence)} sem.<small>Sequência</small></span>
        <span>${fmt(data.days)}<small>${noun(data.days,'Dia ativo','Dias ativos')}</small></span>
      </div>
      <button class="rc-link" data-act="archive">
        <span class="rc-photo"><img alt="" src="assets/recap.jpg"></span>
        <span><strong>${Recap.title(Recap.latest())}</strong>Sua retrospectiva</span>${icon('avancar',18)}
      </button>
      <section><div class="pf-between"><h2>Conquistas</h2><button data-act="awards">Ver todas</button></div>
        ${meter(data)}</section>
      <div>${link('account','enviar','Conta e sincronização',esc(cloud.label()))}
        ${link('psub','salvar','Treinos salvos','','data-k="salvos"')}
        ${link('progress','progresso','Meu progresso')}
        ${link('history','calendario','Histórico de treinos')}
        ${on('sono')?link('recovery','descanso','Sono e recuperação'):''}
        ${link('importer','enviar','Importar treinos','De relógios e outros aplicativos')}
        ${read().parts.comu?link('soMine','fotos','Perfil na comunidade',social.state.me?'@'+esc(social.state.me.handle):''):''}
        ${read().parts.comu && social.state.moderator?link('soModeration','ajuda','Moderação'):''}
        ${link('guide','ajuda','Ajuda e tour')}</div>`,'with-tabs');
  };
  SCREENS.editProfile=()=>{
    const {name,bio}=read().profile;
    return page(top('Editar perfil')+`<label class="ag-field">Nome
        <input id="profileName" autocomplete="given-name" placeholder="Como quer ser chamado?" maxlength="40" value="${esc(name)}"></label>
      <label class="ag-field">Descrição<textarea id="profileBio" rows="4" placeholder="Seu objetivo ou sua rotina" maxlength="160">${esc(bio)}</textarea></label>
      <p>${cloud.state.linked?'Esses dados ficam neste navegador e na sua conta.':'Esses dados ficam neste navegador.'}</p>${button('saveProfile','Salvar perfil','bottom')}`);
  };
  SCREENS.awards=()=>{
    const data=summary();
    const left=data.goal-data.count;
    return page(top('Conquistas')+`<section><strong>Próxima meta</strong><h1>${data.goal} ${noun(data.goal,'treino')}</h1>
      ${meter(data,true)}<p>${left===1?'Falta 1 treino':`Faltam ${left} treinos`} para essa meta.</p></section>
      <div><h2>Sequência semanal</h2>
        <p>Melhor sequência de ${data.longest} ${noun(data.longest,'semana')}. Cada semana com um treino concluído conta uma vez, de segunda a domingo.</p>
        <small>A semana atual pode continuar a sequência até domingo.</small></div>
      <div><h2>Conquistas recentes</h2>
        ${data.earned.map(a=>`<div class="nf-entry">${icon(a.icon)}<span>${a.name}<small>${date(a.day)}</small></span></div>`).join('')||
          '<p>Conclua um treino para conquistar a primeira marca.</p>'}</div>`);
  };

  // Uma posição vazia indica falta de medição. Não ligar pontos separados por uma lacuna.
  function plot(data) {
    const values=data.series.filter(p=>p.kg!=null).map(p=>p.kg);
    const high=data.peak, low=Math.min(...values);
    const mid=(high+low)/2;
    const levels=high===low?[high]:high-low<0.002?[high,low]:[high,mid,low];
    const x=i=>64+268*i/(data.series.length-1);
    const y=kg=>high===low?84:145-122*(kg-low)/(high-low);
    const ticks=levels.map(v=>`<path d="M60 ${y(v)}H340"/>
      <text x="53" y="${y(v)+4}" text-anchor="end">${fmt(v)}</text>`).join('');
    const last=data.series.findLastIndex(p=>p.kg!=null);
    let curve='',markers='',labels='';
    data.series.forEach((p,i)=>{
      if(p.kg!=null) {
        curve+=`${data.series[i-1]?.kg==null?'M':'L'}${x(i)} ${y(p.kg)} `;
        markers+=`<circle cx="${x(i)}" cy="${y(p.kg)}" r="${i===last?5:3.6}" fill="${i===last?'var(--lime)':'var(--accent-2)'}"/>`;
      }
      const gap=data.series.length>6?3:1;
      if(i===data.series.length-1 || (i%gap===0 && data.series.length-i>gap)) {
        const label=data.monthly?G.date(p.day).toLocaleDateString('pt-BR',{month:'short'}).replace('.',''):date(p.day).slice(0,5);
        labels+=`<text x="${x(i)}" y="176" text-anchor="middle">${label}</text>`;
      }
    });
    return `<svg viewBox="0 0 356 186" class="pf-chart" role="img" aria-label="Carga máxima em kg por ${data.monthly?'mês':'semana'}. Valores na lista abaixo.">
      <g class="guides">${ticks}</g><path d="${curve}" fill="none" stroke="var(--accent-2)" stroke-width="2.6"/>
      ${markers}${labels}</svg>`;
  }
  let selectedKey,period;
  const intervals=[['weeks','6 semanas'],['quarter','3 meses'],['year','1 ano']];
  SCREENS.progress=()=>{
    const {groups,count}=summary();
    if(!groups.length)return page(top('Meu progresso')+`<div class="pf-empty">${icon('progresso',52)}
      <h1>${count?'Sem cargas registradas':'Seu primeiro registro'}</h1>
      <p>Conclua um treino com o registro de séries ligado para ver a evolução de cada exercício.</p></div>
      ${read().parts.series?button('today','Ver treino de hoje','bottom'):button('config','Abrir ajustes','bottom')}`);
    const group=groups.find(g=>g.key===selectedKey)||groups[0];
    selectedKey=group.key;
    const data=Progress.chart(group.points,period);
    const delta=data.delta;
    const difference=delta===null?'':delta===0?'Sem variação':`${delta>0?'+':''}${fmt(delta)} kg`;
    return page(top('Meu progresso')+`<label class="ag-field">Exercício e repetições
      <select id="lift">${groups.map((g,i)=>`<option value="${i}" ${group===g?'selected':''}>${esc(g.n)} · ${esc(g.eq||'livre')} · ${g.reps} rep.</option>`).join('')}</select></label>
      <div class="pf-filters">${intervals.map(([key,label])=>`<button data-act="period" data-period="${key}" aria-pressed="${key===period}">${label}</button>`).join('')}</div>
      ${data.peak==null?`<div><h2>Sem registros neste período</h2><p>Último treino em ${date(group.points.at(-1).day)}. Escolha outro período ou consulte o histórico.</p></div>${button('history','Ver histórico','sec')}`:`
      <div aria-live="polite"><strong>Carga máxima</strong><div class="pf-between"><b class="pf-peak">${fmt(data.peak)} kg</b>
        <span class="pf-delta">${difference}</span></div></div>
      <div>${plot(data)}<small>Maior carga por ${data.monthly?'mês':'semana'} com ${group.reps} repetições. ${delta==null?'':'A variação compara a primeira e a última marca exibidas.'}</small></div>
      <div><h2>Marcas do período</h2>
        ${data.series.filter(p=>p.kg!=null).reverse().map(p=>`<button class="nf-entry" data-act="details" data-id="${esc(p.id)}">
          <span>${date(p.date)}</span>${fmt(p.kg)} kg ${icon('avancar',18)}</button>`).join('')}</div>`}`);
  };
  AFTER.progress=()=>{
    const select=document.getElementById('lift');
    if(select)select.onchange=()=>{
      selectedKey=summary().groups[select.value].key;
      render('none');
      document.getElementById('lift').focus();
    };
  };

  function favoriteKey(i) {
    const plan=templates()[i];
    return plan.id?'own-'+plan.id:'model-'+plan.t;
  }
  let onlyFavorites=false;
  SCREENS.bookmarks=()=>{
    const state=read();
    const items=templates().map((plan,i)=>{
      const active=state.favorites.includes(favoriteKey(i));
      if(onlyFavorites&&!active)return '';
      return `<div class="nf-entry">
        <button data-act="useSaved" data-i="${i}" class="pf-plan">${esc(plan.t)}
          <small>${i<state.templates.length?'Minha ficha':'Modelo NeoFit'} · ${plan.ex.length} ${noun(plan.ex.length,'exercício')}</small></button>
        <button class="pf-star" aria-label="Favoritar ${esc(plan.t)}" aria-pressed="${active}" data-act="star" data-i="${i}">${icon('favorito')}</button></div>`;
    }).join('');
    return page(top('Treinos salvos')+`<div class="pf-filters">
        <button data-act="allPlans" aria-pressed="${!onlyFavorites}">Todos</button>
        <button data-act="favorites" aria-pressed="${onlyFavorites}">Favoritos</button></div>
      <div>${items||'<p>Toque na estrela de uma ficha para guardá-la aqui.</p>'}</div>
      ${button('newTemplate','Criar novo treino','bottom')}`);
  };
  const privacyLink=()=>link('privacy','privado','Privacidade do perfil',esc(read().privacy));
  const settings=[
    ['series','progresso','Registrar séries','Cargas e repetições nos próximos treinos'],
    ['nutri','nutricao','Nutrição','Refeições e água'],
    ['comu','comunidade','Comunidade','Grupos, conversas e publicações'],
    ['sono','descanso','Sono e recuperação','Sono, disposição e dor muscular'],
    ['dicas','ajuda','Dicas rápidas','Sugestões durante o uso']
  ];
  // Contas criadas antes desta área não têm a escolha guardada e começam com ela ligada.
  const on=key=>read().parts[key]!==false;
  SCREENS.config=()=>page(top('Ajustes')+`<div><strong>Áreas do aplicativo</strong>
    <div class="nf-entry">${icon('treino')}<span>Treino<small>Agenda e fichas</small></span><small>Sempre ativo</small></div>
    ${settings.map(([key,symbol,title,sub])=>`<button class="nf-entry" role="switch" data-act="part" data-k="${key}"
      aria-checked="${on(key)}">${icon(symbol)}<span>${title}<small>${sub}</small></span>
      <i class="tog ${on(key)?'on':''}"></i></button>`).join('')}
    <small>Desativar uma área preserva seus dados.</small></div>
    <div>${link('guide','ajuda','Ajuda e tour')+link('bell','avisos','Notificações')+link('alerts','tempo','Avisos','Fim do descanso, treino do dia e mensagens')+privacyLink()}
      ${link('account','enviar','Conta e sincronização',esc(cloud.label()))}
      ${A.canInstall()?link('install','iniciar','Instalar no aparelho','Abre em tela cheia, com ícone próprio'):''}
      ${cloud.state.linked?'':link('reset','voltar','Apagar meus dados')}</div>`);
  SCREENS.privacy=()=>page(top('Privacidade')+`<div><h1>Quem pode ver seu perfil?</h1>
    <p>${social.state.me?'Vale para seu perfil na comunidade.':'Esta escolha vale quando você criar um perfil na comunidade.'} Cada publicação tem uma escolha de público própria. Treinos, refeições e cargas continuam privados.</p></div>
    <div>${[['Público','Qualquer pessoa no aplicativo','comunidade'],['Só amigos','Outras pessoas veem só nome, foto e @usuário','grupo'],
      ['Privado','Só amigos encontram você na busca','privado']].map(([label,desc,symbol])=>`<label class="nf-entry">${icon(symbol)}
        <span>${label}<small>${desc}</small></span><input type="radio" name="visibility" value="${label}" ${read().privacy===label?'checked':''}></label>`).join('')}</div>
    ${button('savePrivacy','Salvar privacidade','bottom')}`);
  SCREENS.guide=()=>page(top('Ajuda e tour')+`<div>${link('intro','iniciar','Rever o tour')+A.legalLinks()}
    ${[['Como planejo outro dia?','No Treino, abra o calendário, escolha a data e toque em Ver dia. Monte uma ficha ou use um treino salvo.'],
       ['Como recupero um treino?','Volte para hoje e toque em Retomar treino. Para repor uma falta, abra a data pendente e escolha os exercícios.'],
       ['O que conta para a sequência?','Uma ou mais sessões concluídas na semana. Treinos parciais ficam no histórico e não contam para a sequência.'],
       ['Como corrigir uma série?','Abra Histórico de treinos, escolha a sessão e toque em Revisar séries. O gráfico é atualizado ao voltar.'],
       ['Como funcionam as metas da dieta?','Em Nutrição, abra Fase da dieta. Escolha uma fase ou crie uma dieta e defina as metas. Elas valem a partir do dia da mudança.'],
       ['Como uso em outro aparelho?','Em Perfil, abra Conta e sincronização e entre com o mesmo e-mail. Sem conexão, você continua registrando e o envio acontece depois.'],
       ['Onde ficam meus dados?','Neste navegador, neste endereço, inclusive as fotos das refeições. Se você entrar em uma conta, uma cópia fica no servidor e aparece nos seus outros aparelhos. Sem conta, limpar os dados do site apaga os registros.']]
      .map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>`);
  SCREENS.notices=()=>{
    const state=read(),today=G.today();
    const upcoming=Object.keys(state.agenda).filter(key=>key>=today && G.entry(state,key).status==='Planejado').sort().slice(0,3);
    const recent=summary().earned.slice(0,3);
    return page(top('Notificações',`<button data-act="alerts">Avisos</button>`)+`<div id="soNotices" hidden></div><div><strong>Próximos treinos</strong>
      ${upcoming.map(key=>`<button class="nf-entry" data-act="mapDate" data-key="${key}">${icon('calendario')}
        <span>${esc(state.agenda[key].t)}<small>${dayName(G.date(key))}</small></span>${icon('avancar',18)}</button>`).join('')||
        '<p>Sem treinos agendados.</p>'}</div>
      <div><strong>Conquistas recentes</strong>${recent.map(a=>link('awards',a.icon,a.name,date(a.day))).join('')||
        '<p>Nenhuma conquista ainda.</p>'}</div>`);
  };

  AFTER.notices=()=>{if(read().parts.comu)A.fillNotices();};

  function update(patch) {
    if(persist({...read(),...patch}))back();
  }
  function refresh(patch,el) {
    const scroller=el.closest('.body'),top=scroller.scrollTop;
    if(!persist({...read(),...patch}))return;
    const focus=`[data-act="${el.dataset.act}"]`+(el.dataset.k?`[data-k="${el.dataset.k}"]`:`[data-i="${el.dataset.i}"]`);
    render('none');
    document.querySelector('.body').scrollTop=top;
    document.querySelector(focus)?.focus({preventScroll:true});
  }
  Object.assign(A,{
    editProfile:()=>go('editProfile'),
    saveProfile:()=>update({profile:{name:document.getElementById('profileName').value.trim(),
      bio:document.getElementById('profileBio').value.trim()}}),
    awards:()=>go('awards'),
    progress:()=>{selectedKey=null;period='weeks';go('progress');},
    period:el=>{period=el.dataset.period;render('none');},
    psub:()=>{onlyFavorites=false;go('bookmarks');},
    favorites:()=>{onlyFavorites=true;render('none');},
    allPlans:()=>{onlyFavorites=false;render('none');},
    star:el=>{
      const key=favoriteKey(+el.dataset.i);
      const favorites=new Set(read().favorites);
      if(favorites.has(key))favorites.delete(key);else favorites.add(key);
      refresh({favorites:[...favorites]},el);
    },
    guide:()=>go('guide'),bell:()=>go('notices'),
    config:()=>go('config'),privacy:()=>go('privacy'),
    savePrivacy:async el=>{
      const {value}=document.querySelector('[name="visibility"]:checked');
      el.disabled=true;
      try {await saveVisibility(value);} catch(error) {el.disabled=false;return toast(error.message);}
      if(el.isConnected)update({privacy:value});else persist({...read(),privacy:value});
    },
    part:el=>{
      const key=el.dataset.k;
      refresh({parts:{...read().parts,[key]:!on(key)}},el);
    },
    reset:()=>openSheet(`<h2>Apagar seus dados?</h2><p>Isso apaga treinos, fichas, perfil, refeições e fotos deste navegador. Não é possível desfazer.</p>
      ${button('closeSheet','Manter meus dados','sec')+button('confirmReset','Apagar tudo','pf-danger')}`,
      sheet=>sheet.querySelector('.sec').focus()),
    confirmReset:resetApp
  });
}
