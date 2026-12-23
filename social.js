// Dados da comunidade no aparelho. Nada fica gravado no navegador: tudo vem do servidor a cada visita.
function mountSocial({cloud,active,changed}) {
  const listeners=new Set();
  // off: sem conta · loading · offline · profile: falta criar o perfil · ready
  let status='off', owner=null, me=null, info={}, badges={chats:0,notices:0}, source=null, retry;
  const api=(path,options)=>cloud.api('social/'+path,options);
  const post=(path,body)=>api(path,{body});
  const emit=(type,data)=>listeners.forEach(f=>f(type,data));
  function setBadges(next) {
    if(!next || (next.chats===badges.chats && next.notices===badges.notices))return;
    badges=next;
    changed();
    emit('badges');
  }
  function disconnect() {
    clearTimeout(retry);
    source?.close();
    source=null;
  }
  // A conexão existe só com a tela visível. Ela também indica aos amigos quem está online.
  function connect() {
    if(source || status!=='ready' || document.hidden || !active())return;
    let first=true;
    source=new EventSource('api/social/live');
    source.onopen=()=>{
      // Ao reconectar, busca o que chegou durante a queda.
      if(!first) {refreshBadges();emit('chat',{});}
      first=false;
    };
    source.addEventListener('chat',event=>{emit('chat',JSON.parse(event.data));refreshBadges();});
    source.addEventListener('notice',()=>{emit('notice');refreshBadges();});
    source.onerror=()=>{
      if(source?.readyState!==EventSource.CLOSED)return;
      disconnect();
      retry=setTimeout(load,15000);
    };
  }
  let waiting;
  function refreshBadges() {
    clearTimeout(waiting);
    waiting=setTimeout(()=>api('me').then(answer=>setBadges(answer.badges)).catch(()=>{}),150);
  }
  async function load() {
    const user=cloud.state.user?.id;
    if(cloud.state.mode!=='linked' || !user)return reset();
    try {
      const answer=await api('me');
      if(cloud.state.user?.id!==user)return;
      ({me,...info}=answer);
      status=me?'ready':'profile';
      setBadges(answer.badges);
      connect();
    } catch {
      if(status!=='ready')status='offline';
      retry=setTimeout(load,15000);
    }
    emit('status');
  }
  function reset() {
    disconnect();
    if(status==='off')return;
    status='off';owner=null;me=null;info={};
    setBadges({chats:0,notices:0});
    emit('status');
  }
  function follow() {
    const {mode,user}=cloud.state;
    if(mode!=='linked' || !user)return mode==='loading' || mode==='offline'?null:reset();
    if(owner===user.id)return;
    owner=user.id;status='loading';me=null;
    disconnect();
    load();
  }
  cloud.listen(follow);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)disconnect();
    else if(status==='ready') {connect();refreshBadges();emit('chat',{});}
    else if(status!=='off')load();
  });
  return {
    get:path=>api(path),post,load,setBadges,listen:f=>listeners.add(f),
    upload:async blob=>(await api('photos',{blob,wait:120000})).id,
    async saveProfile(values) {
      ({me}=await post('me',values));
      status='ready';
      connect();
      emit('status');
    },
    get state() {return {...info,status,me,badges};},
    unread:()=>badges.chats+badges.notices
  };
}
