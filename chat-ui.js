// Conversas diretas e grupos fechados. O servidor avisa que há novidade e a tela busca as mensagens.
function mountChat({SCREENS,AFTER,A,read,persist,render,go,back,openSheet,closeSheet,toast,esc,fmt,icon,button,social,ui,templates}) {
  const G=Agenda, {face,photoUrl,count,first,attempt,page,top,more,option,confirm,cache,fill,card,WAIT}=ui;
  const byId=id=>document.getElementById(id);
  const dayOf=time=>{
    const key=Workout.localDay(time);
    return key===G.today()?'Hoje':key===G.shift(G.today(),-1)?'Ontem':new Date(time).toLocaleDateString('pt-BR',{day:'numeric',month:'long'});
  };
  const hour=time=>new Date(time).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
  const short=time=>dayOf(time)==='Hoje'?hour(time):dayOf(time)==='Ontem'?'Ontem':new Date(time).toLocaleDateString('pt-BR',{day:'numeric',month:'short'});

  /* ---------- lista ---------- */
  function preview({last,direct}) {
    if(!last)return 'Grupo criado';
    const what=last.removed?'Mensagem apagada':last.text || (last.plan?'Enviou um treino':last.photo?'Enviou uma foto':'Enviou uma publicação');
    return (last.author?.me?'Você: ':direct || !last.author?'':first(last.author.name)+': ')+what;
  }
  A.drawChats=({chats})=>`<div class="pf-between"><h2>Conversas</h2><button data-act="soNewGroup">Novo grupo</button></div>
    ${chats.length?`<div>${chats.map(c=>`<button class="nf-entry so-chat" data-act="soOpenChat" data-id="${esc(c.id)}">${c.direct?face(c.other):`<span class="so-face group">${icon('grupo')}</span>`}
      <span>${esc(c.name)}<small>${esc(preview(c))}</small></span><em>${short(c.last?.created ?? c.created)}${c.unread?`<b class="so-badge" aria-label="${count(c.unread,'mensagem nova','mensagens novas')}">${c.unread}</b>`:''}</em></button>`).join('')}</div>`:
      `<div class="so-empty">${icon('mensagem',44)}<h1>Nenhuma conversa ainda</h1><p>Converse com amigos ou monte um grupo fechado. Vocês são amigos quando um segue o outro.</p></div>${button('soSearch','Encontrar pessoas')}`}`;

  /* ---------- conversa ---------- */
  let room=null;
  function open(id) {
    if(room?.id!==id)room={id,items:[],next:null,chat:null,text:'',pending:null};
  }
  const near=box=>box.scrollHeight-box.scrollTop-box.clientHeight<120;
  function planCard(m) {
    return `<div class="so-plan">${icon('treino',30)}<div><b>${esc(m.plan.t)}</b><small>${count(m.plan.ex.length,'exercício','exercícios')}</small></div></div>
      ${m.author?.me?'':`<button class="btn sec" data-act="soSavePlan" data-id="${esc(m.id)}">Salvar nos meus treinos</button>`}`;
  }
  function bubble(m,previous) {
    const mine=m.author?.me, joined=previous && !previous.gap && previous.author?.id===m.author?.id;
    const inner=m.removed?'<p class="so-gone">Mensagem apagada</p>':`${m.story?'<small>Resposta a um story</small>':''}
      ${m.photo?`<img class="so-photo" src="${photoUrl(m.photo)}" alt="Foto enviada" loading="lazy">`:''}${m.plan?planCard(m):''}
      ${m.post?m.post.missing?'<p class="so-gone">Publicação indisponível para você</p>':`<button class="so-quote" data-act="soOpenPost" data-id="${esc(m.post.id)}"><b>${esc(m.post.author.name)}</b>
        <span>${esc(m.post.text || m.post.workout?.title || 'Foto')}</span></button>`:''}${m.text?`<p>${esc(m.text)}</p>`:''}`;
    return `<div class="so-message ${mine?'mine':''}">${mine?'':joined?'<span class="so-gap"></span>':face(m.author,33)}
      <div class="so-bubble" ${m.removed?'':`data-message="${esc(m.id)}" tabindex="0" role="group" aria-label="${mine?'Você':esc(m.author?.name || 'Conta excluída')}, ${hour(m.created)}"`}>
        ${mine || joined || room.chat.direct?'':`<b class="so-name">${esc(m.author?.name || 'Conta excluída')}</b>`}${inner}<time>${hour(m.created)}</time></div></div>`;
  }
  function draw() {
    const {chat,items,next}=room;
    let day='', previous=null, html=next?button('soEarlier','Ver mensagens anteriores','linklike'):'';
    for(const m of items) {
      const now=dayOf(m.created);
      if(now!==day) {html+=`<p class="so-day">${now}</p>`;day=now;previous=null;}
      html+=bubble(m,previous);
      previous=m;
    }
    byId('soMessages').innerHTML=html || '<p class="so-day">Diga oi.</p>';
    byId('soRoomTitle').textContent=chat.name;
    byId('soRoomSub').textContent=chat.direct?(chat.other?.online?'Online no app':chat.other?'@'+chat.other.handle:''):
      chat.people.filter(p=>!p.me).map(p=>first(p.name)).concat('você').join(', ').replace(/, ([^,]*)$/,' e $1');
    byId('soWrite').hidden=!chat.canSend;
    byId('soClosed').hidden=chat.canSend;
  }
  SCREENS.conversa=({id})=>{
    open(id);
    return `<div class="so-room"><header class="nf nf-bar"><button aria-label="Voltar" data-act="back">${icon('voltar')}</button>
        <div><h2 id="soRoomTitle">Conversa</h2><small id="soRoomSub"></small></div>${more('soRoomMenu','Opções da conversa')}</header>
      <div class="body nf so" id="soMessages" role="log" aria-label="Mensagens">${WAIT}</div>
      <form class="so-form" id="soWrite" hidden><button type="button" data-act="soAttach" aria-label="Enviar foto ou treino">${icon('mais')}</button>
        <input id="soMessage" maxlength="2000" aria-label="Mensagem" placeholder="Mensagem" autocomplete="off" value="${esc(room.text)}"><button aria-label="Enviar mensagem">${icon('enviar')}</button></form>
      <p id="soClosed" class="so-closed" hidden>Só amigos podem trocar mensagens diretas.</p></div>`;
  };
  async function refresh({bottom=false}={}) {
    const current=room, box=byId('soMessages');
    const data=await social.get('chat?id='+current.id);
    if(room!==current || !box?.isConnected)return;
    const follow=bottom || !current.chat || near(box), start=data.messages[0]?.seq ?? 0, top=box.scrollTop;
    const older=current.items.filter(m=>m.seq<start);
    // Se chegou mais de uma página durante a ausência, recomeça da mais nova para não deixar um buraco.
    const joined=older.length && current.items.at(-1).seq>=start;
    current.items=[...(joined?older:[]),...data.messages];
    if(!joined)current.next=data.next;
    current.chat=data.chat;
    draw();
    box.scrollTop=follow?box.scrollHeight:top;
    const seq=current.items.at(-1)?.seq;
    if(seq && !document.hidden)social.post('chat/read',{chat:current.id,seq}).then(({badges})=>social.setBadges(badges)).catch(()=>{});
  }
  async function send(content) {
    const current=room, form=byId('soWrite'), buttons=form.querySelectorAll('button');
    if(form.dataset.busy)return false;
    form.dataset.busy='1';
    buttons.forEach(b=>{b.disabled=true;});
    // O mesmo conteúdo reenviado depois de uma falha usa o mesmo identificador.
    const key=JSON.stringify(content);
    if(current.pending?.key!==key)current.pending={key,id:G.newId()};
    try {
      await social.post('chat/send',{id:current.pending.id,chat:current.id,...content});
      current.pending=null;
      await refresh({bottom:true}).catch(()=>{});
      return true;
    } catch(error) {
      toast(error.message);
      return false;
    } finally {
      delete form.dataset.busy;
      buttons.forEach(b=>{b.disabled=false;});
    }
  }
  AFTER.conversa=()=>{
    const form=byId('soWrite'), input=byId('soMessage'), box=byId('soMessages');
    room.chat=null;
    input.oninput=()=>{room.text=input.value;};
    form.onsubmit=async event=>{
      event.preventDefault();
      const text=input.value.trim();
      if(!text)return;
      if(await send({text})) {input.value='';room.text='';input.focus();}
    };
    const menu=event=>{
      const el=event.target.closest('[data-message]');
      if(!el || event.target.closest('button'))return;
      if(event.type==='keydown' && event.key!=='Enter')return;
      messageMenu(el.dataset.message);
    };
    box.onclick=menu;box.onkeydown=menu;
    refresh().catch(error=>{if(box.isConnected)box.innerHTML=`<div class="so-empty"><p>${esc(error.message)}</p>${error.status===404?'':button('soRetry','Tentar de novo','sec')}</div>`;});
  };
  social.listen((type,data)=>{
    if(type!=='chat' || !byId('soMessages') || (data.chat && data.chat!==room?.id))return;
    refresh().catch(error=>{if(error.status===404 && byId('soMessages')) {toast('Esta conversa não está mais disponível.');back();}});
  });
  function messageMenu(id) {
    const m=room.items.find(m=>m.id===id);
    openSheet(`<h2>Mensagem</h2><div>${m.author?.me?option('soUnsend','pendente','Apagar para todos',`data-id="${esc(id)}"`):
      option('soReport','pendente','Denunciar mensagem',`data-kind="message" data-target="${esc(id)}"`)}</div>`);
  }
  function roomMenu() {
    const {chat}=room;
    if(!chat)return;
    if(chat.direct) {
      if(chat.other)openSheet(`<h2>${esc(chat.name)}</h2><div>${option('soPerson','perfil','Ver perfil',`data-id="${esc(chat.other.id)}"`)}
        ${option('soBlock','descanso','Bloquear',`data-id="${esc(chat.other.id)}" data-name="${esc(chat.name)}"`)}</div>`);
      return;
    }
    openSheet(`<h2>${esc(chat.name)}</h2><p>Grupo fechado. Só entra quem é convidado.</p><div>${chat.people.map(p=>`<div class="nf-entry">${face(p)}<span>${esc(p.me?'Você':p.name)}<small>@${esc(p.handle)}</small></span>
      ${chat.mine && !p.me?`<button class="ac-small" data-act="soRemoveMember" data-id="${esc(p.id)}">Remover</button>`:''}</div>`).join('')}</div>
      ${chat.mine?button('soInvite','Convidar amigos'):''}${button('soAskLeaveChat','Sair do grupo','pf-danger')}`);
  }

  /* ---------- envio de foto, treino e publicação ---------- */
  function attach() {
    const plans=templates();
    openSheet(`<h2>Enviar</h2><div><label class="nf-entry ac-file">${icon('fotos')}<span>Foto</span><input type="file" id="soFile" accept="image/*" aria-label="Escolher foto"></label></div>
      <h2>Treinos salvos</h2><p>O envio leva exercícios, séries e repetições, sem as suas cargas.</p>
      <div>${plans.map((plan,i)=>`<button class="nf-entry" data-act="soSendPlan" data-i="${i}">${icon('treino')}<span>${esc(plan.t)}<small>${count(plan.ex.length,'exercício','exercícios')}</small></span></button>`).join('')}</div>`,
      sheet=>{sheet.querySelector('#soFile').onchange=e=>{const file=e.target.files[0];if(file)attempt(async()=>{
        const blob=await Media.prepare(file);
        closeSheet(true);
        toast('Enviando foto…');
        const photo=await social.upload(blob);
        await send({text:'',photo});
      });};});
  }
  function savePlan(id) {
    const {plan}=room.items.find(m=>m.id===id);
    const copy=G.clone(plan);
    if(persist({...read(),templates:[{id:G.newId(),at:Date.now(),...copy},...read().templates]}))toast(`${copy.t} salvo. Ajuste as cargas ao usar.`);
  }
  // Uma publicação só abre para quem já podia vê-la. O envio leva a referência, não uma cópia.
  async function share(post) {
    openSheet(`<h2>Enviar para</h2><p>Quem não pode ver a publicação recebe um aviso no lugar dela.</p><div id="soTargets">${WAIT}</div>`);
    const [{chats},{people}]=await Promise.all([social.get('chats'),social.get('relations?kind=friends')]);
    const box=byId('soTargets');
    if(!box)return;
    const groups=chats.filter(c=>!c.direct);
    box.innerHTML=people.map(p=>`<div class="nf-entry">${face(p)}<span>${esc(p.name)}</span><button class="ac-small" data-act="soSendPost" data-post="${esc(post)}" data-user="${esc(p.id)}">Enviar</button></div>`).join('')+
      groups.map(c=>`<div class="nf-entry"><span class="so-face group">${icon('grupo')}</span><span>${esc(c.name)}</span><button class="ac-small" data-act="soSendPost" data-post="${esc(post)}" data-chat="${esc(c.id)}">Enviar</button></div>`).join('') ||
      '<p>Você ainda não tem amigos na comunidade.</p>';
  }

  /* ---------- novo grupo e convites ---------- */
  let picked=new Set(), groupName='', inviting=null;
  SCREENS.novoGrupo=()=>page(top(inviting?'Convidar amigos':'Novo grupo')+`${inviting?'':`<label class="ag-field">Nome do grupo<input id="soGroupName" maxlength="60" placeholder="Ex.: Treino de sábado" value="${esc(groupName)}"></label>
      <p class="so-note">${icon('privado',20)}<span>Só entra quem você convidar.</span></p>`}
    <h2>Convidar pessoas</h2><label class="ag-search so-search">${icon('busca')}<input id="soFilter" type="search" placeholder="Buscar amigos" aria-label="Buscar amigos"></label>
    <div id="soList">${WAIT}</div>${button('soCreateGroup','','bottom')}`);
  AFTER.novoGrupo=()=>{
    const send=document.querySelector('[data-act="soCreateGroup"]');
    const label=()=>{
      send.disabled=!picked.size || (!inviting && !groupName.trim());
      send.textContent=inviting?`Convidar ${count(picked.size,'amigo','amigos')}`:picked.size?`Criar grupo com ${count(picked.size,'amigo','amigos')}`:'Criar grupo';
    };
    label();
    if(byId('soGroupName'))byId('soGroupName').oninput=e=>{groupName=e.target.value;label();};
    const inside=new Set(inviting?.people.map(p=>p.id));
    fill('soList','relations:friends',()=>social.get('relations?kind=friends'),({people})=>people.filter(p=>!inside.has(p.id)).map(p=>`<label class="nf-entry" data-name="${esc(G.normalize(p.name+' '+p.handle))}">${face(p)}<span>${esc(p.name)}</span>
      <input type="checkbox" value="${esc(p.id)}" ${picked.has(p.id)?'checked':''}></label>`).join('') || '<p>Nenhum amigo para convidar. Vocês são amigos quando um segue o outro.</p>');
    byId('soList').onchange=e=>{if(e.target.checked)picked.add(e.target.value);else picked.delete(e.target.value);label();};
    byId('soFilter').oninput=e=>{
      const wanted=G.normalize(e.target.value);
      byId('soList').querySelectorAll('[data-name]').forEach(row=>{row.hidden=!row.dataset.name.includes(wanted);});
    };
  };
  Object.assign(A,{
    soOpenChat:el=>go('conversa',{id:el.dataset.id}),
    soMessage:el=>attempt(async()=>{const {chat}=await social.post('chat/direct',{user:el.dataset.id});go('conversa',{id:chat});}),
    soEarlier:()=>attempt(async()=>{
      const box=byId('soMessages'), height=box.scrollHeight, page=await social.get(`chat?id=${room.id}&before=${room.next}`);
      room.items=[...page.messages,...room.items];room.next=page.next;
      draw();
      box.scrollTop=box.scrollHeight-height;
    }),
    soAttach:attach,
    soSendPlan:el=>{
      const {t,ex}=templates()[el.dataset.i];
      closeSheet(true);
      send({text:'',plan:{t,ex}});
    },
    soSavePlan:el=>savePlan(el.dataset.id),
    soUnsend:el=>attempt(async()=>{await social.post('message/delete',{message:el.dataset.id});closeSheet(true);await refresh();}),
    soRoomMenu:roomMenu,
    soShare:el=>attempt(()=>share(el.dataset.id)),
    soSendPost:el=>attempt(async()=>{
      el.disabled=true;
      try {
        const {post,user}=el.dataset, chat=el.dataset.chat || (await social.post('chat/direct',{user})).chat;
        await social.post('chat/send',{id:el.dataset.key??=G.newId(),chat,text:'',post});
        el.textContent='Enviado';
      } catch(error) {el.disabled=false;throw error;}
    }),
    soNewGroup:()=>{picked=new Set();groupName='';inviting=null;go('novoGrupo');},
    soInvite:()=>{picked=new Set();inviting=room.chat;go('novoGrupo');},
    soCreateGroup:el=>attempt(async()=>{
      el.disabled=true;
      try {
        if(inviting) {
          await social.post('chat/invite',{chat:inviting.id,users:[...picked]});
          back();
          toast('Convite enviado.');
        } else {
          const {chat}=await social.post('chat/group',{name:groupName,users:[...picked]});
          cache.delete('chats');
          go('conversa',{id:chat},{replace:true});
        }
      } finally {el.disabled=false;}
    }),
    soRemoveMember:el=>attempt(async()=>{await social.post('chat/remove',{chat:room.id,user:el.dataset.id});closeSheet(true);await refresh();toast('Pessoa removida do grupo.');}),
    soAskLeaveChat:()=>confirm('Sair do grupo?','Você perde o acesso às mensagens. Para voltar, alguém precisa convidar você.','soLeaveChat','Sair do grupo'),
    soLeaveChat:()=>attempt(async()=>{await social.post('chat/leave',{chat:room.id});cache.delete('chats');closeSheet(true);ui.openChats();toast('Você saiu do grupo.');})
  });
}
