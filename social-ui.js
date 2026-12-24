// Feed, stories, pessoas, grupos e moderação. As conversas ficam em chat-ui.js.
function mountCommunity({SCREENS,AFTER,A,read,persist,render,go,back,tab,openSheet,closeSheet,toast,esc,fmt,icon,button,body,dayName,cloud,social}) {
  const G=Agenda;
  const byId=id=>document.getElementById(id);
  const page=(content,cls='')=>body(content,'stack pf so '+cls);
  const top=(title,right='')=>`<header class="nf-bar"><button aria-label="Voltar" data-act="back">${icon('voltar')}</button><h2>${title}</h2>${right}</header>`;
  const link=(act,symbol,title,sub='',attr='')=>`<button class="nf-entry" data-act="${act}" ${attr}>${icon(symbol)}
    <span>${title}${sub?`<small>${sub}</small>`:''}</span>${icon('avancar',18)}</button>`;
  const option=(act,symbol,title,attr='')=>`<button class="nf-entry" data-act="${act}" ${attr}>${icon(symbol)}<span>${title}</span></button>`;
  const more=(act,label,attr='')=>`<button class="so-more" data-act="${act}" aria-label="${label}" ${attr}>•••</button>`;
  const count=(n,one,many)=>`${fmt(n)} ${n===1?one:many}`;
  const first=name=>name.split(' ')[0];
  const photoUrl=id=>'api/social/photos/'+encodeURIComponent(id);
  const isMe=id=>social.state.me?.id===id;
  function ago(time) {
    const minutes=Math.max(0,Math.floor((Date.now()-time)/60000));
    if(minutes<1)return 'agora';
    if(minutes<60)return `há ${minutes} min`;
    if(minutes<1440)return `há ${Math.floor(minutes/60)} h`;
    if(minutes<2880)return 'ontem';
    return new Date(time).toLocaleDateString('pt-BR',{day:'numeric',month:'short'});
  }
  function face(person,size=44) {
    const letters=person?.name?Array.from(person.name.trim())[0].toUpperCase():'?';
    return `<span class="so-face" style="--size:${size}px">${person?.photo?`<img src="${photoUrl(person.photo)}" alt="" loading="lazy">`:esc(letters)}
      ${person?.online?'<i title="Online no app"></i>':''}</span>`;
  }
  async function attempt(work) {
    try {return await work();} catch(error) {toast(error.message);}
  }
  // Mostra o que já foi visto nesta visita e troca quando a resposta chega.
  const cache=new Map();
  let ticket=0;
  async function fill(box,key,load,draw) {
    const mine=++ticket, element=byId(box);
    if(cache.has(key))element.innerHTML=draw(cache.get(key));
    try {
      const data=await load();
      cache.set(key,data);
      if(mine!==ticket || !element.isConnected)return;
      element.innerHTML=draw(data);
    } catch(error) {
      if(mine!==ticket || !element.isConnected)return;
      if(error.status===404 || !cache.has(key)) {
        cache.delete(key);
        element.innerHTML=`<div class="so-empty"><p>${esc(error.message)}</p>${error.status===404?'':button('soRetry','Tentar de novo','sec')}</div>`;
      } else toast(error.message);
    }
  }
  const WAIT='<p role="status">Carregando…</p>';
  social.listen(type=>{if(type==='status' && social.state.status==='off')cache.clear();});

  /* ---------- entrada ---------- */
  function gate() {
    const {status,suspended,verify}=social.state, {mode}=cloud.state;
    if(status==='ready')return '';
    if(status==='profile') {
      if(suspended)return '<div class="so-empty"><h1>Participação suspensa</h1><p>Sua conta não pode criar um perfil na comunidade.</p></div>';
      return `<div class="so-empty">${icon('comunidade',52)}<h1>Crie seu perfil na comunidade</h1>
        <p>Você escolhe o nome, a foto e quem pode ver. Treinos, refeições e cargas continuam privados.</p></div>
        ${verify?'<p>Antes, confirme seu e-mail pelo link que enviamos.</p>'+button('account','Abrir Conta e sincronização'):button('soProfile','Criar perfil')}`;
    }
    if(status==='loading' || mode==='loading')return WAIT;
    if(status==='offline' || mode==='offline')return `<div class="so-empty"><h1>Sem conexão</h1><p>A comunidade precisa de internet. Seus treinos e refeições continuam funcionando.</p></div>
      ${button('soReload','Tentar de novo','sec')}`;
    return `<div class="so-empty">${icon('comunidade',52)}<h1>Treine com outras pessoas</h1>
      <p>${mode==='consent'?'Falta aceitar os termos atuais na sua conta.':mode==='local'?'A comunidade funciona quando o NeoFit é aberto pelo endereço do servidor.':'Entre na sua conta para publicar, conversar e participar de grupos.'}</p></div>
      ${button('account',mode==='local'?'Saber mais':mode==='consent'?'Abrir minha conta':'Entrar ou criar conta')}`;
  }
  const bellText=({notices})=>'Notificações'+(notices?', '+count(notices,'nova','novas'):'');
  const bellLabel=badges=>`aria-label="${bellText(badges)}"`;
  const bell=({notices})=>icon('avisos',25)+(notices?'<i></i>':'');
  const chatTab=({chats})=>`Chat${chats?`<b class="so-badge">${chats}</b>`:''}`;
  let section='feed', layout='mapa';
  SCREENS.comunidade=()=>{
    const ready=social.state.status==='ready', {badges}=social.state;
    const head=`<header class="nf-bar"><h1>Comunidade</h1>${ready?`<button data-act="bell" class="so-bell" ${bellLabel(badges)}>${bell(badges)}</button><button aria-label="Buscar pessoas" data-act="soSearch">${icon('busca',25)}</button>`:''}</header>`;
    if(!ready)return page(head+gate(),'with-tabs so-home');
    return page(`${head}<div class="so-tabs" role="group" aria-label="Partes da comunidade">${[['feed','Feed'],['chat','Chat'],['grupos','Grupos']].map(([key,label])=>
      `<button aria-pressed="${section===key}" data-act="soSection" data-k="${key}">${key==='chat'?chatTab(badges):label}</button>`).join('')}</div>
      <div id="soMain" class="stack">${WAIT}</div>`,'with-tabs so-home');
  };
  AFTER.comunidade=()=>{
    if(social.state.status!=='ready')return;
    if(section==='feed')fill('soMain','feed',async()=>{
      const [feed,stories]=await Promise.all([social.get('feed'),social.get('stories')]);
      return {...feed,stories:stories.people};
    },drawFeed);
    else if(section==='chat')fill('soMain','chats',()=>social.get('chats'),A.drawChats);
    else fill('soMain','communities',()=>social.get('communities'),drawGroups);
  };
  // Eventos em tempo real só redesenham a tela que mostra aquele conteúdo.
  social.listen(type=>{
    const home=document.querySelector('.so-home');
    if(!home)return;
    if(type==='badges') {
      const {badges}=social.state, button=home.querySelector('.so-bell'), chat=home.querySelector('[data-k="chat"]');
      if(button) {button.innerHTML=bell(badges);button.setAttribute('aria-label',bellText(badges));chat.innerHTML=chatTab(badges);}
      return;
    }
    if(document.querySelector('.sheet'))return;
    if(type==='status' || (type==='chat' && section==='chat' && document.querySelector('.so-tabs')))render('none');
  });

  /* ---------- publicações ---------- */
  const posts=new Map();
  const AUDIENCE={public:'Público',friends:'Só amigos'};
  const trainingText=w=>[w.minutes?`${fmt(w.minutes)} min`:'',count(w.exercises,'exercício','exercícios'),count(w.sets,'série','séries')].filter(Boolean).join(' · ');
  function training(w) {
    return `<div class="so-training"><img src="assets/fit1.jpg" alt=""><div><b>${esc(w.title)}</b><small>${dayName(G.date(w.day))}</small><p>${trainingText(w)}</p></div></div>`;
  }
  function card(p,inside='') {
    posts.set(p.id,p);
    const place=p.audience==='community'?esc(p.communityName):AUDIENCE[p.audience];
    const id=`data-id="${esc(p.id)}"`;
    return `<article class="so-post" data-post="${esc(p.id)}"><div class="so-by">
        <button class="so-who" data-act="soPerson" data-id="${esc(p.author.id)}">${face(p.author)}<span>${esc(p.author.name)}<small>${inside===p.community && inside?'':place+' · '}${ago(p.created)}</small></span></button>
        ${more('soPostMenu','Opções da publicação de '+esc(p.author.name),id)}</div>
      ${p.text?`<p class="so-text">${esc(p.text)}</p>`:''}
      ${p.workout?training(p.workout):''}
      ${p.photo?`<img class="so-photo" src="${photoUrl(p.photo)}" alt="Foto publicada por ${esc(p.author.name)}" loading="lazy">`:''}
      <div class="so-acts"><button data-act="soLike" ${id} aria-pressed="${p.liked}" aria-label="Curtir. ${count(p.likes,'curtida','curtidas')}">${icon('favorito')}${p.likes?fmt(p.likes):''}</button>
        <button data-act="soComments" ${id}>${icon('mensagem')}${p.comments?count(p.comments,'comentário','comentários'):'Comentar'}</button>
        <button data-act="soShare" ${id} aria-label="Enviar para amigos">${icon('enviar')}</button>
        <button data-act="soSave" ${id} aria-pressed="${p.saved}" aria-label="Salvar publicação">${icon('salvar')}</button></div></article>`;
  }
  function list({posts:items,next},empty,inside) {
    return `${items.map(p=>card(p,inside)).join('') || empty}${next?button('soNext','Ver mais publicações','sec'):''}`;
  }
  function redraw(p) {
    const old=posts.get(p.id), next={...old,...p};
    // As listas guardadas precisam mostrar o mesmo estado ao voltar.
    for(const data of cache.values())if(data?.posts)data.posts=data.posts.map(item=>item.id===p.id?{...item,...p}:item);
    posts.set(p.id,next);
    document.querySelectorAll(`[data-post="${CSS.escape(p.id)}"]`).forEach(element=>{
      const focused=element.contains(document.activeElement)?document.activeElement.dataset.act:null;
      const box=document.createElement('div');
      box.innerHTML=card(next,byId('soGroupPosts')?.dataset.id);
      const fresh=box.firstElementChild;
      element.replaceWith(fresh);
      if(focused)fresh.querySelector(`[data-act="${focused}"]`)?.focus({preventScroll:true});
    });
  }
  function drop(id) {
    for(const data of cache.values())if(data?.posts)data.posts=data.posts.filter(p=>p.id!==id);
    document.querySelectorAll(`[data-post="${CSS.escape(id)}"]`).forEach(element=>element.remove());
  }
  // Cada lista registra de onde veio para o botão Ver mais.
  let source=null;
  const from=(key,path)=>async()=>{source={key,path};return social.get(path);};
  async function nextPage(el) {
    const {key,path}=source || {key:'feed',path:'feed'}, data=cache.get(key);
    el.disabled=true;
    await attempt(async()=>{
      const page=await social.get(`${path}${path.includes('?')?'&':'?'}before=${data.next}`);
      data.posts=[...data.posts,...page.posts];data.next=page.next;
      if(el.isConnected)el.outerHTML=list(page,'',byId('soGroupPosts')?.dataset.id);
    });
    el.disabled=false;
  }
  function drawFeed(data) {
    source={key:'feed',path:'feed'};
    const {me}=social.state;
    return `<div class="so-stories"><button data-act="soNewStory"><span class="so-add">${icon('mais',24)}</span>Criar</button>
        ${data.stories.map(({author,stories})=>`<button data-act="soStory" data-id="${esc(author.id)}" aria-label="Story de ${esc(author.me?'você':author.name)}">
          <span class="so-ring ${stories.some(s=>!s.seen) && !author.me?'new':''}">${face({...author,online:false},54)}</span>${esc(author.me?'Você':first(author.name))}</button>`).join('')}</div>
      <button class="so-compose" data-act="soNewPost">${face(me)}<span>O que você quer compartilhar?</span></button>
      ${list(data,`<div class="so-empty"><h1>Seu feed começa aqui</h1><p>Siga pessoas ou entre em um grupo para ver publicações.</p></div>
        ${button('soSearch','Buscar pessoas')}${button('soSection','Ver grupos','sec').replace('data-act','data-k="grupos" data-act')}`)}`;
  }
  SCREENS.publicacao=()=>page(top('Publicação')+`<div id="soList">${WAIT}</div>`);
  AFTER.publicacao=({id})=>fill('soList','post:'+id,()=>social.get('feed?post='+id).then(data=>{
    if(!data.posts.length)throw Object.assign(Error('Esta publicação não está mais disponível.'),{status:404});
    return data;
  }),data=>list(data,''));
  SCREENS.salvos=()=>page(top('Publicações salvas')+`<div id="soList">${WAIT}</div>`);
  AFTER.salvos=()=>fill('soList','saved',from('saved','feed?saved=1'),data=>list(data,'<p>Toque no marcador de uma publicação para guardá-la aqui.</p>'));

  function postMenu(id) {
    const p=posts.get(id), attr=`data-id="${esc(id)}"`;
    openSheet(`<h2>${p.author.me?'Sua publicação':'Publicação de '+esc(first(p.author.name))}</h2><div>
      ${option('soSave','salvar',p.saved?'Remover dos salvos':'Salvar publicação',attr)}
      ${option('soShare','enviar','Enviar para amigos',attr)}
      ${p.community?option('soGroup','comunidade','Ver grupo '+esc(p.communityName),`data-id="${esc(p.community)}"`):''}
      ${p.author.me?option('soDelete','pendente','Apagar publicação',attr):
        option('soHide','privado','Ocultar publicação',attr)+option('soReport','pendente','Denunciar',`data-kind="post" data-target="${esc(id)}"`)+
        option('soBlock','descanso','Bloquear '+esc(first(p.author.name)),`data-id="${esc(p.author.id)}" data-name="${esc(p.author.name)}"`)}</div>`);
  }

  /* ---------- nova publicação ---------- */
  let draft=null, story=null, sending=false;
  const blank=()=>({id:G.newId(),text:'',blob:null,preview:null,workout:null,audience:'friends',community:null,name:''});
  function summarize(session) {
    return {title:session.title,day:session.day,minutes:Math.round(session.durationMs/60000),
      exercises:new Set(session.log.map(s=>s.i)).size,sets:session.log.length};
  }
  const target=()=>draft.audience==='public'?'todos':draft.audience==='friends'?'amigos':draft.name;
  const reach=()=>draft.audience==='public'?'Qualquer pessoa no app poderá ver a publicação.':draft.audience==='friends'?'Apenas seus amigos verão a publicação.':
    `Quem participa de ${draft.name} verá a publicação. Qualquer pessoa pode entrar no grupo.`;
  SCREENS.novaPublicacao=()=>{
    const {me}=social.state;
    draft??=blank();
    return page(top('Nova publicação')+`<div class="so-who">${face(me)}<span>${esc(me.name)}<small>@${esc(me.handle)}</small></span></div>
      <textarea id="soText" rows="3" maxlength="1000" aria-label="Texto da publicação" placeholder="O que você quer compartilhar?">${esc(draft.text)}</textarea>
      ${draft.workout?`<div class="so-attached">${training(draft.workout)}<button data-act="soDropWorkout" aria-label="Remover treino">×</button></div>`:''}
      ${draft.preview?`<div class="so-attached"><img class="so-photo" src="${draft.preview}" alt="Foto escolhida"><button data-act="soDropPhoto" aria-label="Remover foto">×</button></div>`:''}
      <div><label class="nf-entry ac-file">${icon('fotos')}<span>${draft.preview?'Trocar foto':'Adicionar foto'}</span>${icon('avancar',18)}
          <input type="file" id="soFile" accept="image/*" aria-label="Adicionar foto"></label>
        ${draft.workout?'':link('soPickWorkout','treino','Adicionar treino')}
        <button class="nf-entry" data-act="soAudience">${icon('grupo')}<span>Quem pode ver</span><em>${esc(draft.audience==='community'?draft.name:AUDIENCE[draft.audience])}</em></button></div>
      <p class="so-note">${icon('privado',20)}<span>${esc(reach())}</span></p>
      ${button('soReview','Publicar para '+esc(target()),'bottom')}`);
  };
  const ready=()=>!!(draft.text.trim() || draft.blob || draft.workout);
  AFTER.novaPublicacao=()=>{
    const send=document.querySelector('[data-act="soReview"]');
    send.disabled=!ready();
    byId('soText').oninput=e=>{draft.text=e.target.value;send.disabled=!ready();};
    byId('soFile').onchange=e=>{const file=e.target.files[0];if(file)attempt(async()=>{
      const blob=await Media.prepare(file);
      if(!draft)return;
      setPhoto(draft,blob);
      if(byId('soFile'))render('none');
    });};
  };
  function setPhoto(item,blob) {
    if(item.preview)URL.revokeObjectURL(item.preview);
    item.blob=blob;
    item.uploaded=null;
    item.preview=blob?URL.createObjectURL(blob):null;
  }
  function review() {
    const what=[draft.text.trim()?'o texto':'',draft.blob?'a foto':'',draft.workout?'o nome, a data, a duração e o total de exercícios e séries do treino':''].filter(Boolean);
    openSheet(`<h2>Publicar para ${esc(target())}?</h2><p>${esc(reach())}</p>
      <p>A publicação mostra ${what.join(what.length>2?', ':' e ')}.${draft.workout?' Cargas e histórico continuam privados.':''}</p>
      ${button('soPublish','Publicar para '+esc(target()))+button('closeSheet','Revisar publicação','sec')}`,sheet=>sheet.querySelector('.btn').focus());
  }
  // Se o envio falhar no meio, tentar de novo não repete a foto nem a publicação.
  async function deliver(item,path,content) {
    if(sending)return false;
    sending=true;
    document.querySelectorAll('.sheet .btn,.bottom').forEach(b=>{b.disabled=true;});
    try {
      if(item.blob)item.uploaded??=await social.upload(item.blob);
      await social.post(path,{id:item.id,photo:item.uploaded ?? null,...content});
      return true;
    } catch(error) {
      toast(error.message);
      return false;
    } finally {
      sending=false;
      document.querySelectorAll('.sheet .btn,.bottom').forEach(b=>{b.disabled=false;});
    }
  }
  async function publish() {
    const item=draft;
    if(!await deliver(item,'post',{text:item.text,workout:item.workout,audience:item.audience,community:item.community}))return;
    setPhoto(item,null);
    draft=null;
    if(item.community)go('grupoPosts',{id:item.community,name:item.name},{replace:true});
    else {section='feed';tab('comunidade');}
    toast('Publicação enviada.');
  }
  async function audience() {
    const {communities}=await social.get('communities');
    const choice=(value,symbol,title,sub,on)=>`<label class="nf-entry">${icon(symbol)}<span>${title}<small>${sub}</small></span>
      <input type="radio" name="soWho" value="${esc(value)}" data-name="${esc(title)}" ${on?'checked':''}></label>`;
    openSheet(`<h2>Quem pode ver?</h2><div class="so-choices">${choice('public','comunidade','Público','Qualquer pessoa no app',draft.audience==='public')}
      ${choice('friends','grupo','Só amigos','Quem você segue e também segue você',draft.audience==='friends')}
      ${communities.filter(c=>c.joined).map(c=>choice(c.id,GROUP[c.id].icon,esc(c.name),'Participantes do grupo',draft.community===c.id)).join('')}</div>
      ${button('soSetAudience','Confirmar público')}`);
  }
  function pickWorkout() {
    const done=read().sessions.filter(s=>!s.partial && s.log.length).slice(0,15);
    openSheet(`<h2>Escolha um treino</h2>${done.length?`<div>${done.map(s=>`<button class="nf-entry" data-act="soUseWorkout" data-id="${esc(s.id)}">
      <span>${esc(s.title)}<small>${dayName(G.date(s.day))} · ${trainingText(summarize(s))}</small></span></button>`).join('')}</div>`:'<p>Conclua um treino para compartilhar o resumo.</p>'}`);
  }

  /* ---------- stories ---------- */
  SCREENS.novoStory=()=>{
    story??={...blank()};
    return page(top('Novo story')+(story.preview?`<img class="so-story-preview" src="${story.preview}" alt="Foto do story">
        <label class="ag-field">Legenda<input id="soCaption" maxlength="150" placeholder="Opcional" value="${esc(story.text)}"></label>`:
      `<label class="nu-photo empty so-drop ac-file">${icon('fotos',30)}<span>Escolher foto</span><input type="file" id="soFile" accept="image/*" aria-label="Escolher foto"></label>`)+
      `<div class="pf-filters" role="group" aria-label="Quem pode ver">${[['friends','Só amigos'],['public','Seguidores']].map(([key,label])=>
        `<button data-act="soStoryAudience" data-k="${key}" aria-pressed="${story.audience===key}">${label}</button>`).join('')}</div>
      <p>O story some depois de 24 horas.</p>${button('soSendStory','Publicar story','bottom')}`);
  };
  AFTER.novoStory=()=>{
    document.querySelector('[data-act="soSendStory"]').disabled=!story.blob;
    if(byId('soCaption'))byId('soCaption').oninput=e=>{story.text=e.target.value;};
    if(byId('soFile'))byId('soFile').onchange=e=>{const file=e.target.files[0];if(file)attempt(async()=>{
      const blob=await Media.prepare(file);
      if(!story)return;
      setPhoto(story,blob);
      if(byId('soFile'))render('none');
    });};
  };
  async function sendStory() {
    const item=story;
    if(!await deliver(item,'story',{text:item.text,audience:item.audience}))return;
    setPhoto(item,null);
    story=null;
    section='feed';
    tab('comunidade');
    toast('Story publicado.');
  }
  let playing=null, clock;
  const people=()=>cache.get('feed')?.stories || [];
  const current=()=>people()[playing.person]?.stories[playing.item];
  SCREENS.story=()=>{
    const group=people()[playing.person], item=current(), {author}=group;
    return `<div class="so-story"><img src="${photoUrl(item.photo)}" alt="${esc(item.text || 'Story de '+author.name)}">
      <button class="so-side" data-act="soPrevious" aria-label="Story anterior"></button><button class="so-side right" data-act="soForward" aria-label="Próximo story"></button>
      <div class="so-lines">${group.stories.map((_,i)=>`<i class="${i<playing.item?'done':i===playing.item?'now':''}"></i>`).join('')}</div>
      <header><button class="so-who" data-act="soPerson" data-id="${esc(author.id)}">${face(author,40)}<span>${esc(author.me?'Você':author.name)} · ${ago(item.created)}</span></button>
        ${author.me?'':more('soReport','Denunciar story',`data-kind="story" data-target="${esc(item.id)}"`)}<button class="so-close" data-act="back" aria-label="Fechar">×</button></header>
      ${item.text?`<p>${esc(item.text)}</p>`:''}
      <footer>${author.me?`<span>${count(item.views,'visualização','visualizações')} · ${count(item.likes,'curtida','curtidas')}</span>
        <button data-act="soDeleteStory" data-id="${esc(item.id)}">Apagar</button>`:
        `${author.friend?`<form id="soReply"><input maxlength="500" aria-label="Responder" placeholder="Responder a ${esc(first(author.name))}"></form>`:'<span></span>'}
        <button data-act="soLikeStory" aria-pressed="${item.liked}" aria-label="Curtir story">${icon('favorito',28)}</button>`}</footer></div>`;
  };
  AFTER.story=()=>{
    const item=current(), {author}=people()[playing.person], line=document.querySelector('.so-lines .now'), reply=byId('soReply');
    clearInterval(clock);
    if(!author.me && !item.seen)social.post('story/seen',{story:item.id}).then(()=>{item.seen=true;}).catch(()=>{});
    if(reply)reply.onsubmit=event=>{
      event.preventDefault();
      const text=reply.firstElementChild.value.trim();
      if(!text || reply.dataset.busy)return;
      reply.dataset.busy='1';
      attempt(async()=>{
        await social.post('story/reply',{id:G.newId(),story:item.id,text});
        reply.firstElementChild.value='';
        reply.firstElementChild.blur();
        toast('Resposta enviada.');
      }).finally(()=>{delete reply.dataset.busy;});
    };
    // Com movimento reduzido o avanço é manual. Escrever ou abrir um menu também pausa.
    if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    let passed=0;
    clock=setInterval(()=>{
      if(!line.isConnected)return clearInterval(clock);
      if(document.hidden || document.querySelector('.sheet') || document.activeElement?.closest('#soReply'))return;
      passed+=100;
      line.style.setProperty('--done',passed/60+'%');
      if(passed>=6000)step(1);
    },100);
  };
  function step(by) {
    const {person,item}=playing, group=people()[person];
    if(group.stories[item+by])playing={person,item:item+by};
    else if(people()[person+by])playing={person:person+by,item:by>0?0:people()[person+by].stories.length-1};
    else if(by>0)return back();
    else return;
    render('none');
  }

  /* ---------- comentários ---------- */
  async function comments(id) {
    const p=posts.get(id);
    openSheet(`<h2 id="soCount">Comentários</h2><div id="soThread" class="so-thread" aria-live="polite">${WAIT}</div>
      <form id="soComment" class="so-form"><input maxlength="500" aria-label="Escreva um comentário" placeholder="Escreva um comentário"><button aria-label="Enviar comentário">${icon('enviar')}</button></form>`);
    const box=byId('soThread'), form=byId('soComment');
    let items=[], next=null, pending=G.newId();
    const draw=()=>{
      box.innerHTML=(next?button('soOlder','Ver comentários anteriores','linklike'):'')+(items.map(k=>`<div class="so-comment">${face(k.author,36)}
        <div><b>${esc(k.author.name)}</b> <small>${ago(k.created)}${k.likes?' · '+count(k.likes,'curtida','curtidas'):''}</small><p>${esc(k.text)}</p></div>
        <button data-comment="${esc(k.id)}" data-do="like" aria-pressed="${k.liked}" aria-label="Curtir comentário de ${esc(k.author.name)}">${icon('favorito',20)}</button>
        ${k.author.me || p?.author.me?`<button data-comment="${esc(k.id)}" data-do="delete" aria-label="Apagar comentário">×</button>`:''}
        ${k.author.me?'':`<button data-act="soReport" data-kind="comment" data-target="${esc(k.id)}" aria-label="Denunciar comentário">•••</button>`}</div>`).join('') || '<p>Nenhum comentário ainda.</p>');
    };
    const load=async(before='')=>{
      const page=await social.get(`comments?post=${id}${before?'&before='+before:''}`);
      items=before?[...page.comments,...items]:page.comments;
      next=page.next;
      if(box.isConnected)draw();
    };
    const sync=()=>social.get('feed?post='+id).then(({posts:[fresh]})=>{if(fresh)redraw(fresh);}).catch(()=>{});
    box.onclick=event=>{
      if(event.target.closest('[data-act="soOlder"]'))return attempt(()=>load(next));
      const el=event.target.closest('[data-do]');
      if(!el)return;
      const item=items.find(k=>k.id===el.dataset.comment);
      attempt(async()=>{
        if(el.dataset.do==='like') {
          await social.post('comment/like',{comment:item.id,on:!item.liked});
          item.likes+=item.liked?-1:1;item.liked=!item.liked;
          draw();
          box.querySelector(`[data-comment="${CSS.escape(item.id)}"]`)?.focus();
        } else {
          await social.post('comment/delete',{comment:item.id});
          await load();
          sync();
        }
      });
    };
    form.onsubmit=event=>{
      event.preventDefault();
      const input=form.firstElementChild, send=form.querySelector('button');
      if(!input.value.trim() || send.disabled)return;
      send.disabled=true;
      attempt(async()=>{
        await social.post('comment',{id:pending,post:id,text:input.value});
        pending=G.newId();
        input.value='';
        await load();
        box.scrollTop=box.scrollHeight;
        sync();
      }).finally(()=>{send.disabled=false;});
    };
    try {await load();} catch(error) {if(box.isConnected)box.innerHTML=`<p>${esc(error.message)}</p>`;}
  }

  /* ---------- pessoas ---------- */
  function followButton(p) {
    if(p.me || isMe(p.id))return '';
    const label=p.friend?'Amigos':p.following?'Seguindo':p.followsMe?'Seguir de volta':'Seguir';
    return `<button class="ac-small" data-act="soFollow" data-id="${esc(p.id)}" data-on="${p.following?'':1}" aria-pressed="${p.following}">${label}</button>`;
  }
  const personRow=(p,right=followButton(p))=>`<div class="nf-entry"><button class="so-who" data-act="soPerson" data-id="${esc(p.id)}">${face(p)}<span>${esc(p.name)}<small>@${esc(p.handle)}</small></span></button>${right}</div>`;
  const messageButton=p=>p.friend?`<button data-act="soMessage" data-id="${esc(p.id)}" aria-label="Conversar com ${esc(p.name)}">${icon('mensagem')}</button>`:followButton(p);
  let query='';
  SCREENS.buscarPessoas=()=>page(top('Buscar pessoas')+`<label class="ag-search so-search">${icon('busca')}<input id="soQuery" type="search" placeholder="Nome ou @usuário" aria-label="Nome ou @usuário" autocomplete="off" maxlength="40" value="${esc(query)}"></label>
    <div id="soList" class="stack" aria-live="polite">${WAIT}</div>`);
  function drawPeople({found,following,suggestions}) {
    if(found)return `<div>${found.map(p=>personRow(p)).join('') || '<p>Ninguém encontrado. Confira o nome ou o @usuário.</p>'}</div>`;
    return `<section><h2>Pessoas que você segue</h2>${following.map(p=>personRow(p,messageButton(p))).join('') || '<p>Você ainda não segue ninguém.</p>'}</section>
      ${suggestions.length?`<section><h2>Sugestões</h2>${suggestions.map(p=>personRow(p)).join('')}</section>`:''}`;
  }
  const lookup=()=>fill('soList','people:'+query,()=>social.get('people?q='+encodeURIComponent(query)),drawPeople);
  AFTER.buscarPessoas=()=>{
    let wait;
    byId('soQuery').oninput=e=>{
      query=e.target.value.trim();
      clearTimeout(wait);
      wait=setTimeout(()=>{if(byId('soQuery'))lookup();},300);
    };
    lookup();
  };
  SCREENS.pessoa=({id})=>page(top(isMe(id)?'Meu perfil':'Perfil',isMe(id)?'':more('soPersonMenu','Opções do perfil',`data-id="${esc(id)}"`))+`<div id="soPersonBox" class="stack">${WAIT}</div>`);
  AFTER.pessoa=({id})=>fill('soPersonBox','person:'+id,async()=>{
    source={key:'person:'+id,path:'feed?person='+id};
    const [{person},feed]=await Promise.all([social.get('person?id='+id),social.get('feed?person='+id)]);
    return {person,...feed};
  },drawPerson);
  function drawPerson(data) {
    const p=data.person, own=p.me;
    const number=(n,label,kind)=>own && kind?`<button data-act="soRelations" data-k="${kind}">${fmt(n)}<small>${label}</small></button>`:`<span>${fmt(n)}<small>${label}</small></span>`;
    const head=`<div class="so-head">${face(p,84)}<div><h1>${esc(p.name)}</h1><p>@${esc(p.handle)}${p.online?' · Online no app':''}</p></div></div>`;
    const actions=own?button('soProfile','Editar perfil','sec'):`<div class="so-pair">${p.following || p.canFollow?`<button class="btn ${p.following?'sec':''}" data-act="soFollow" data-id="${esc(p.id)}" data-on="${p.following?'':1}">${
      p.friend?'Amigos':p.following?'Seguindo':p.followsMe?'Seguir de volta':'Seguir'}</button>`:''}${p.friend?`<button class="btn sec" data-act="soMessage" data-id="${esc(p.id)}">Mensagem</button>`:''}</div>`;
    if(p.closed)return head+actions+`<div class="so-empty">${icon('privado',44)}<h2>Perfil restrito</h2><p>Só amigos veem as publicações. Vocês viram amigos quando um segue o outro.</p></div>`;
    return `${head}${p.bio?`<p class="so-text">${esc(p.bio)}</p>`:''}
      <div class="nf-stats so-stats">${number(p.posts,p.posts===1?'Publicação':'Publicações')}${number(p.followers,p.followers===1?'Seguidor':'Seguidores','followers')}${number(p.followingCount,'Seguindo','following')}</div>
      ${actions}${own?`<div>${link('soSaved','salvar','Publicações salvas')}${link('soBlocks','privado','Pessoas bloqueadas')}</div>`:''}
      <div>${list(data,`<p>${own?'Você ainda não publicou.':'Nenhuma publicação para mostrar.'}</p>`)}</div>`;
  }
  const RELATIONS={followers:'Seguidores',following:'Seguindo',friends:'Amigos'};
  SCREENS.relacoes=({kind})=>page(top(RELATIONS[kind])+`<div class="pf-filters">${Object.entries(RELATIONS).map(([key,label])=>
    `<button data-act="soRelation" data-k="${key}" aria-pressed="${key===kind}">${label}</button>`).join('')}</div><div id="soList">${WAIT}</div>`);
  AFTER.relacoes=({kind})=>fill('soList','relations:'+kind,()=>social.get('relations?kind='+kind),data=>data.people.map(p=>personRow(p)).join('') || '<p>Ninguém por aqui ainda.</p>');
  SCREENS.bloqueados=()=>page(top('Pessoas bloqueadas')+`<div id="soList">${WAIT}</div>`);
  AFTER.bloqueados=()=>fill('soList','blocks',()=>social.get('blocks'),data=>data.people.map(p=>`<div class="nf-entry">${face(p)}<span>${esc(p.name)}<small>@${esc(p.handle)}</small></span>
    <button class="ac-small" data-act="soUnblock" data-id="${esc(p.id)}">Desbloquear</button></div>`).join('') || '<p>Você não bloqueou ninguém.</p>');
  function personMenu(id) {
    const p=cache.get('person:'+id)?.person;
    if(!p)return;
    openSheet(`<h2>${esc(p.name)}</h2><div>${p.followsMe?option('soRemoveFollower','grupo','Remover dos meus seguidores',`data-id="${esc(id)}"`):''}
      ${option('soReport','pendente','Denunciar perfil',`data-kind="person" data-target="${esc(id)}"`)}
      ${option('soBlock','descanso','Bloquear',`data-id="${esc(id)}" data-name="${esc(p.name)}"`)}</div>`);
  }

  /* ---------- meu perfil na comunidade ---------- */
  let editing=null;
  const VISIBILITY=[['public','Público','Qualquer pessoa no app'],['friends','Só amigos','Outras pessoas veem só nome, foto e @usuário'],['private','Privado','Só amigos encontram você na busca']];
  SCREENS.perfilComunidade=()=>{
    const {me}=social.state, {name,bio}=read().profile;
    editing??={name:me?.name ?? name,handle:me?.handle ?? '',bio:me?.bio ?? bio,photo:me?.photo ?? null,visibility:me?.visibility ?? 'friends',blob:null,preview:null};
    const e=editing;
    return page(top('Perfil na comunidade')+`<form id="soProfileForm" class="stack ac-form">
      <div class="so-head">${e.preview?`<span class="so-face" style="--size:84px"><img src="${e.preview}" alt=""></span>`:face(e,84)}
        <div class="so-photo-actions"><label class="ac-file">${e.preview || e.photo?'Trocar foto':'Adicionar foto'}<input type="file" id="soFile" accept="image/*" aria-label="Foto do perfil"></label>
        ${e.preview || e.photo?'<button type="button" data-act="soDropFace">Remover foto</button>':''}</div></div>
      <label class="ag-field">Nome<input id="soName" maxlength="40" required value="${esc(e.name)}"></label>
      <label class="ag-field">Nome de usuário<input id="soHandle" maxlength="21" required autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="ex.: luna.corre" value="${esc(e.handle)}"></label>
      <label class="ag-field">Descrição<textarea id="soBio" rows="3" maxlength="160">${esc(e.bio)}</textarea></label>
      <fieldset class="so-choices"><legend>Quem pode ver seu perfil?</legend>${VISIBILITY.map(([key,label,desc])=>`<label class="nf-entry"><span>${label}<small>${desc}</small></span>
        <input type="radio" name="soVisibility" value="${key}" ${e.visibility===key?'checked':''}></label>`).join('')}</fieldset>
      <p>Seu nome, foto e @usuário aparecem para quem vê suas publicações, comentários e grupos. Cada publicação tem uma escolha de público própria.</p>
      <p id="acError" class="ac-error" role="alert" hidden></p><button class="btn bottom">${me?'Salvar perfil':'Criar perfil'}</button></form>`);
  };
  function keepProfile() {
    Object.assign(editing,{name:byId('soName').value,handle:byId('soHandle').value,bio:byId('soBio').value,visibility:document.querySelector('[name="soVisibility"]:checked').value});
  }
  AFTER.perfilComunidade=()=>{
    const form=byId('soProfileForm'), warning=byId('acError'), send=form.querySelector('.bottom');
    byId('soFile').onchange=e=>{const file=e.target.files[0];if(file)attempt(async()=>{
      const blob=await Media.prepare(file);
      if(!byId('soFile'))return;
      keepProfile();setPhoto(editing,blob);render('none');
    });};
    form.onsubmit=async event=>{
      event.preventDefault();
      if(send.disabled)return;
      keepProfile();
      send.disabled=true;warning.hidden=true;
      try {
        const e=editing, creating=!social.state.me;
        if(e.blob)e.uploaded??=await social.upload(e.blob);
        await social.saveProfile({name:e.name,handle:e.handle,bio:e.bio,visibility:e.visibility,photo:e.uploaded ?? e.photo});
        persist({...read(),privacy:LOCAL[e.visibility]});
        setPhoto(e,null);editing=null;cache.clear();
        if(creating)tab('comunidade');else back();
        toast(creating?'Perfil criado.':'Perfil salvo.');
      } catch(error) {
        warning.textContent=error.message;warning.hidden=false;
        warning.scrollIntoView({block:'center'});
      } finally {send.disabled=false;}
    };
  };
  const LOCAL={public:'Público',friends:'Só amigos',private:'Privado'};
  // A tela Privacidade do Perfil muda a mesma escolha.
  async function setVisibility(label) {
    const {me}=social.state;
    if(!me)return;
    const visibility=Object.keys(LOCAL).find(key=>LOCAL[key]===label);
    await social.saveProfile({name:me.name,handle:me.handle,bio:me.bio,photo:me.photo,visibility});
  }

  /* ---------- grupos ---------- */
  const GROUP={crossfit:{photo:3,icon:'crossfit'},musculacao:{photo:4,icon:'musculacao'},corrida:{photo:5,icon:'corrida'},yoga:{photo:6,icon:'yoga'},calistenia:{photo:7,icon:'calistenia'}};
  // Posições em % no mapa. A linha passa pelos pontos na ordem da lista.
  const SPOTS=[[25,13],[75,25],[31,47],[74,67],[27,86]];
  function drawGroups({communities}) {
    const joined=communities.filter(c=>c.joined).length;
    const members=c=>count(c.members,'participante','participantes');
    const map=()=>{
      const line=SPOTS.map(([x,y],i)=>i?`C${SPOTS[i-1][0]} ${(SPOTS[i-1][1]+y)/2} ${x} ${(SPOTS[i-1][1]+y)/2} ${x} ${y}`:`M${x} ${y}`).join(' ');
      return `<div class="so-map"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${line}"/><path class="top" d="${line}"/></svg>
        ${communities.map((c,i)=>`<button class="${c.joined?'joined':''}" style="left:${SPOTS[i][0]}%;top:${SPOTS[i][1]}%" data-act="soGroup" data-id="${esc(c.id)}">
          <span><img src="assets/fit${GROUP[c.id].photo}.jpg" alt=""><i>${icon(c.joined?'feito':GROUP[c.id].icon,18)}</i></span><b>${esc(c.name)}</b><small>${c.joined?'Você participa':members(c)}</small></button>`).join('')}</div>`;
    };
    return `<div class="so-groups-bar"><h2>${joined?`${joined} de ${count(communities.length,'grupo','grupos')}`:count(communities.length,'grupo','grupos')}</h2>
      <div class="so-switch">${[['mapa','Mapa'],['lista','Lista']].map(([key,label])=>`<button data-act="soLayout" data-k="${key}" aria-pressed="${layout===key}">${label}</button>`).join('')}</div></div>
      ${layout==='mapa'?map():`<div>${communities.map(c=>`<button class="nf-entry" data-act="soGroup" data-id="${esc(c.id)}"><img class="so-thumb" src="assets/fit${GROUP[c.id].photo}.jpg" alt="">
        <span>${esc(c.name)}<small>${members(c)}${c.joined?' · Participando':''}</small></span>${icon('avancar',18)}</button>`).join('')}</div>`}`;
  }
  const group=async id=>{
    const data=await social.get('communities');
    cache.set('communities',data);
    return data.communities.find(c=>c.id===id);
  };
  const notice=n=>`<section class="so-pinned"><strong>Aviso fixado</strong><h2>${esc(n.title)}</h2>${n.detail?`<p>${esc(n.detail)}</p>`:''}</section>`;
  SCREENS.grupo=({id})=>{
    const c=cache.get('communities')?.communities.find(c=>c.id===id);
    return page(top(c?esc(c.name):'Grupo',c?.joined || social.state.moderator?more('soGroupMenu','Opções do grupo',`data-id="${esc(id)}"`):'')+`<div id="soGroupBox" class="stack so-grow">${WAIT}</div>`);
  };
  AFTER.grupo=({id})=>fill('soGroupBox','group:'+id,()=>group(id),c=>`<img class="so-cover" src="assets/fit${GROUP[c.id].photo}.jpg" alt="">
    <div><h1>${esc(c.name)}</h1><p>${count(c.members,'participante','participantes')}${c.online?` · ${fmt(c.online)} online no app`:''}</p></div>
    ${c.notice?notice(c.notice):`<p>${esc(c.about)}</p>`}
    ${c.joined?button('soGroupPosts','Ver publicações','bottom').replace('data-act',`data-id="${esc(c.id)}" data-act`):
      '<p>Quem entra vê todas as publicações do grupo. Qualquer pessoa pode entrar.</p>'+button('soJoin','Entrar no grupo','bottom').replace('data-act',`data-id="${esc(c.id)}" data-act`)}`);
  SCREENS.grupoPosts=({id,name})=>page(top(esc(name || 'Grupo'),more('soGroupMenu','Opções do grupo',`data-id="${esc(id)}"`))+`<div id="soGroupPosts" class="so-grow" data-id="${esc(id)}">${WAIT}</div>
    ${button('soPostHere','Publicar no grupo','bottom sec').replace('data-act',`data-id="${esc(id)}" data-act`)}`);
  AFTER.grupoPosts=({id})=>{
    source={key:'groupPosts:'+id,path:'feed?community='+id};
    fill('soGroupPosts','groupPosts:'+id,async()=>{
      const [c,feed]=await Promise.all([group(id),social.get('feed?community='+id)]);
      return {community:c,...feed};
    },data=>(data.community.notice?notice(data.community.notice):'')+list(data,'<div class="so-empty"><h2>Nenhuma publicação ainda</h2><p>Comece a conversa do grupo.</p></div>',id));
  };
  function groupMenu(id) {
    const c=cache.get('communities')?.communities.find(c=>c.id===id);
    if(!c)return;
    openSheet(`<h2>${esc(c.name)}</h2><div>${social.state.moderator?option('soNotice','editar','Editar aviso fixado',`data-id="${esc(id)}"`):''}
      ${c.joined?option('soAskLeave','voltar','Sair do grupo',`data-id="${esc(id)}"`):''}</div>`);
  }
  async function membership(id,on) {
    await social.post('community/join',{community:id,on});
    await group(id);
    cache.delete('feed');cache.delete('groupPosts:'+id);
    closeSheet(true);
    if(on)render('none');
    else {section='grupos';tab('comunidade');}
    toast(on?'Você entrou no grupo.':'Você saiu do grupo.');
  }

  /* ---------- denúncias e moderação ---------- */
  const REASONS=[['spam','Spam ou golpe'],['ofensa','Ofensa, assédio ou discurso de ódio'],['nudez','Nudez ou conteúdo sexual'],['risco','Risco à saúde ou à segurança'],['falso','Perfil ou informação falsa'],['outro','Outro motivo']];
  function report({kind,target}) {
    openSheet(`<h2>Por que você quer denunciar?</h2><div class="so-choices">${REASONS.map(([key,label])=>`<label class="nf-entry"><span>${label}</span><input type="radio" name="soReason" value="${key}"></label>`).join('')}</div>
      <label class="ag-field">Detalhe<textarea id="soNote" rows="2" maxlength="300" placeholder="Opcional"></textarea></label>
      <p>A moderação recebe uma cópia do conteúdo. A pessoa não sabe quem denunciou.</p>
      ${button('soSendReport','Enviar denúncia').replace('data-act',`data-kind="${esc(kind)}" data-target="${esc(target)}" data-act`)}`);
  }
  const KIND={post:'Publicação',comment:'Comentário',story:'Story',message:'Mensagem',person:'Perfil'};
  SCREENS.moderacao=()=>page(top('Moderação')+`<div id="soList" class="stack">${WAIT}</div>`);
  AFTER.moderacao=()=>fill('soList','reports',()=>social.get('reports'),data=>data.reports.map(r=>`<article class="so-report"><strong>${KIND[r.kind]} · ${count(r.count,'denúncia','denúncias')}</strong>
      <h2>${esc(r.author.name)} <small>@${esc(r.author.handle)}</small></h2>
      <p>${r.reasons.map(key=>REASONS.find(([k])=>k===key)?.[1]).join(', ')}</p>${r.notes?`<p class="so-text">${esc(r.notes)}</p>`:''}
      <blockquote>${esc(r.copy.text || 'Sem texto')}${r.copy.photo?`<img class="so-photo" src="${photoUrl(r.copy.photo)}" alt="Foto denunciada">`:''}</blockquote>
      ${r.mine?'<p>Outra pessoa da moderação precisa decidir.</p>':`<div class="so-decide">${[['dismiss','Manter'],['remove','Remover'],['suspend','Remover e suspender']].map(([key,label])=>
        `<button class="btn sec" data-act="soDecide" data-k="${key}" data-kind="${r.kind}" data-target="${esc(r.target)}">${label}</button>`).join('')}</div>`}</article>`).join('') || '<p>Nenhuma denúncia aberta.</p>');

  /* ---------- avisos ---------- */
  const NOTICE={follow:['começou a seguir você','grupo'],friend:['seguiu você de volta. Agora vocês são amigos','grupo'],like:['curtiu sua publicação','favorito'],
    comment:['comentou na sua publicação','mensagem'],group:['adicionou você a um grupo','comunidade'],removed:['Um conteúdo seu foi removido pela moderação','pendente'],report:['Sua denúncia foi analisada. Obrigado por avisar','feito']};
  A.fillNotices=()=>{
    const box=byId('soNotices');
    if(!box || social.state.status!=='ready')return;
    box.hidden=false;
    fill('soNotices','notices',()=>social.get('notices'),({notices})=>`<strong>Comunidade</strong>${notices.map(n=>{
      const [text]=NOTICE[n.kind];
      const act=n.post?`data-act="soOpenPost" data-id="${esc(n.post)}"`:n.chat?`data-act="soOpenChat" data-id="${esc(n.chat)}"`:n.actor?`data-act="soPerson" data-id="${esc(n.actor.id)}"`:'disabled';
      return `<button class="nf-entry ${n.read?'':'so-new'}" ${act}>${n.actor?face(n.actor):icon(NOTICE[n.kind][1])}<span>${n.actor?esc(n.actor.name)+' ':''}${text}${n.chatName?`: ${esc(n.chatName)}`:''}.<small>${ago(n.created)}</small></span></button>`;
    }).join('') || '<p>Nenhum aviso da comunidade.</p>'}`)
      .then(()=>social.post('notices/read',{})).then(({badges})=>social.setBadges(badges)).catch(()=>{});
  };

  /* ---------- ações ---------- */
  const confirm=(title,text,act,label,attr='')=>openSheet(`<h2>${title}</h2><p>${text}</p>${button('closeSheet','Cancelar','sec')}
    ${button(act,label,'pf-danger').replace('data-act',attr+' data-act')}`,sheet=>sheet.querySelector('.sec').focus());
  const openPerson=id=>go('pessoa',{id});
  const gone=()=>{cache.clear();closeSheet(true);section='feed';tab('comunidade');};
  Object.assign(A,{
    soRetry:()=>render('none'),soReload:()=>attempt(async()=>{await cloud.connect();await social.load();}),
    soChats:()=>{section='chat';tab('comunidade');},
    soSection:el=>{section=el.dataset.k;render('none');},
    soLayout:el=>{layout=el.dataset.k;byId('soMain').innerHTML=drawGroups(cache.get('communities'));document.querySelector(`[data-act="soLayout"][data-k="${layout}"]`).focus();},
    soSearch:()=>{query='';go('buscarPessoas');},
    soProfile:()=>{editing=null;go('perfilComunidade');},
    soDropFace:()=>{keepProfile();setPhoto(editing,null);editing.photo=null;render('none');},
    soMine:()=>social.state.status==='ready'?openPerson(social.state.me.id):tab('comunidade'),
    soPerson:el=>openPerson(el.dataset.id),soPersonMenu:el=>personMenu(el.dataset.id),
    soRelations:el=>go('relacoes',{kind:el.dataset.k}),soRelation:el=>go('relacoes',{kind:el.dataset.k},{replace:true,anim:'none'}),
    soSaved:()=>go('salvos'),soBlocks:()=>go('bloqueados'),soModeration:()=>go('moderacao'),
    soOpenPost:el=>go('publicacao',{id:el.dataset.id}),
    soNext:nextPage,
    soLike:el=>attempt(async()=>{
      const p=posts.get(el.dataset.id);
      el.disabled=true;
      try {redraw((await social.post('like',{post:p.id,on:!p.liked})).posts[0]);} finally {el.disabled=false;}
    }),
    soSave:el=>attempt(async()=>{
      const p=posts.get(el.dataset.id), saved=!p.saved;
      await social.post('save',{post:p.id,on:saved});
      closeSheet(true);redraw({id:p.id,saved});cache.delete('saved');
      toast(saved?'Publicação salva.':'Publicação removida dos salvos.');
    }),
    soHide:el=>attempt(async()=>{await social.post('hide',{post:el.dataset.id,on:true});closeSheet(true);drop(el.dataset.id);toast('Publicação oculta do seu feed.');}),
    soPostMenu:el=>postMenu(el.dataset.id),
    soDelete:el=>confirm('Apagar publicação?','Comentários e curtidas também saem. Não é possível desfazer.','soConfirmDelete','Apagar publicação',`data-id="${esc(el.dataset.id)}"`),
    soConfirmDelete:el=>attempt(async()=>{await social.post('post/delete',{post:el.dataset.id});closeSheet(true);drop(el.dataset.id);toast('Publicação apagada.');}),
    soComments:el=>comments(el.dataset.id),
    soNewPost:()=>go('novaPublicacao'),
    soPostHere:el=>{
      const c=cache.get('communities')?.communities.find(c=>c.id===el.dataset.id);
      draft??=blank();
      Object.assign(draft,{audience:'community',community:el.dataset.id,name:c?.name || 'grupo'});
      go('novaPublicacao');
    },
    soShareWorkout:el=>{
      const session=read().sessions.find(s=>s.id===el.dataset.id);
      if(social.state.status!=='ready')return tab('comunidade');
      draft=Object.assign(draft ?? blank(),{workout:summarize(session)});
      go('novaPublicacao');
    },
    soPickWorkout:pickWorkout,
    soUseWorkout:el=>{draft.workout=summarize(read().sessions.find(s=>s.id===el.dataset.id));closeSheet(true);render('none');},
    soDropWorkout:()=>{draft.workout=null;render('none');},
    soDropPhoto:()=>{setPhoto(draft,null);render('none');},
    soAudience:()=>attempt(audience),
    soSetAudience:()=>{
      const {value,dataset}=document.querySelector('[name="soWho"]:checked') || {};
      if(!value)return toast('Escolha quem pode ver.');
      const open=value==='public' || value==='friends';
      Object.assign(draft,{audience:open?value:'community',community:open?null:value,name:open?'':dataset.name});
      closeSheet(true);render('none');
    },
    soReview:review,soPublish:publish,
    soNewStory:()=>go('novoStory'),soSendStory:sendStory,
    soStoryAudience:el=>{story.audience=el.dataset.k;render('none');},
    soStory:el=>{
      const person=people().findIndex(g=>g.author.id===el.dataset.id);
      playing={person,item:Math.max(0,people()[person].stories.findIndex(s=>!s.seen))};
      go('story',{}, {anim:'fade'});
    },
    soPrevious:()=>step(-1),soForward:()=>step(1),
    soLikeStory:el=>attempt(async()=>{
      const item=current();
      await social.post('story/seen',{story:item.id,liked:!item.liked});
      item.liked=!item.liked;
      el.setAttribute('aria-pressed',item.liked);
    }),
    soDeleteStory:el=>attempt(async()=>{await social.post('story/delete',{story:el.dataset.id});cache.delete('feed');back();toast('Story apagado.');}),
    soFollow:el=>attempt(async()=>{
      const on=!!el.dataset.on;
      if(!on && !el.dataset.sure && el.classList.contains('btn')) {
        const p=cache.get('person:'+el.dataset.id)?.person;
        return confirm(`Deixar de seguir ${esc(p.name)}?`,p.friend?'Vocês deixam de ser amigos e não trocam mais mensagens diretas.':'As publicações saem do seu feed.','soFollow','Deixar de seguir',`data-sure="1" data-id="${esc(p.id)}"`);
      }
      await social.post('follow',{user:el.dataset.id,on});
      closeSheet(true);cache.delete('feed');render('none');
    }),
    soRemoveFollower:el=>attempt(async()=>{await social.post('follower/remove',{user:el.dataset.id});closeSheet(true);render('none');toast('Seguidor removido.');}),
    soBlock:el=>confirm(`Bloquear ${esc(el.dataset.name)}?`,'Vocês deixam de se seguir e não veem mais publicações, comentários e mensagens um do outro. A pessoa não é avisada.','soConfirmBlock','Bloquear',`data-id="${esc(el.dataset.id)}"`),
    soConfirmBlock:el=>attempt(async()=>{await social.post('block',{user:el.dataset.id,on:true});gone();toast('Pessoa bloqueada.');}),
    soUnblock:el=>attempt(async()=>{await social.post('block',{user:el.dataset.id,on:false});cache.clear();render('none');toast('Pessoa desbloqueada.');}),
    soReport:el=>report(el.dataset),
    soSendReport:el=>attempt(async()=>{
      const reason=document.querySelector('[name="soReason"]:checked')?.value;
      if(!reason)return toast('Escolha o motivo.');
      await social.post('report',{kind:el.dataset.kind,target:el.dataset.target,reason,note:byId('soNote').value});
      closeSheet(true);
      toast('Denúncia enviada para a moderação.');
    }),
    soDecide:el=>attempt(async()=>{
      const {k:action,kind,target}=el.dataset;
      if(action==='suspend' && !el.dataset.sure)return confirm('Remover e suspender?','A pessoa não poderá mais participar da comunidade e o conteúdo dela deixa de aparecer. Os treinos dela não mudam.','soDecide','Remover e suspender',
        `data-sure="1" data-k="suspend" data-kind="${esc(kind)}" data-target="${esc(target)}"`);
      await social.post('reports/decide',{kind,target,action});
      closeSheet(true);render('none');toast('Decisão registrada.');
    }),
    soGroup:el=>attempt(async()=>{
      const {id}=el.dataset;
      if(!cache.has('communities'))await group(id);
      go('grupo',{id});
    }),
    soGroupPosts:el=>go('grupoPosts',{id:el.dataset.id,name:cache.get('communities').communities.find(c=>c.id===el.dataset.id).name}),
    soGroupMenu:el=>groupMenu(el.dataset.id),
    soJoin:el=>attempt(()=>membership(el.dataset.id,true)),
    soAskLeave:el=>confirm('Sair do grupo?','Você deixa de ver as publicações. As que você fez continuam no grupo até você apagar. Pode entrar de novo quando quiser.','soLeave','Sair do grupo',`data-id="${esc(el.dataset.id)}"`),
    soLeave:el=>attempt(()=>membership(el.dataset.id,false)),
    soNotice:el=>{
      const n=cache.get('communities').communities.find(c=>c.id===el.dataset.id).notice;
      openSheet(`<h2>Aviso fixado</h2><label class="ag-field">Título<input id="soNoticeTitle" maxlength="80" value="${esc(n?.title || '')}"></label>
        <label class="ag-field">Data, horário e local<input id="soNoticeDetail" maxlength="200" value="${esc(n?.detail || '')}"></label><p>Deixe o título em branco para retirar o aviso.</p>
        ${button('soSaveNotice','Salvar aviso').replace('data-act',`data-id="${esc(el.dataset.id)}" data-act`)}`);
    },
    soSaveNotice:el=>attempt(async()=>{
      await social.post('community/notice',{community:el.dataset.id,title:byId('soNoticeTitle').value,detail:byId('soNoticeDetail').value});
      closeSheet(true);render('none');toast('Aviso salvo.');
    })
  });
  return {face,photoUrl,ago,count,first,attempt,page,top,more,option,confirm,cache,fill,personRow,card,WAIT,setVisibility,setPhoto,
    openChats:()=>{section='chat';tab('comunidade');}};
}
