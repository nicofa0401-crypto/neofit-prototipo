// Conta e sincronização. O aparelho funciona sozinho e troca só as diferenças quando há conexão.
// A fila offline não é uma lista à parte: tudo que difere da última versão confirmada está pendente.
function mountCloud({read,persist,idle,refresh,fresh,sample,photosOf,wipe}) {
  const KEY='neofit-sync', BATCH=100, R=Records;
  const online=/^https?:$/.test(location.protocol);
  const listeners=new Set();
  // local: sem servidor · guest: sem conta · choice: conta aberta e dados por juntar · linked · expired
  const FULL='Falta espaço neste navegador para receber os dados da conta.';
  let mode=online?'loading':'local', user=null, canMail=true;
  let busy=false, problem='', timer, again=false, deferred=false;
  let raw=null, meta=null, seen=null;

  class ApiError extends Error {
    constructor(message,status,code) {super(message);this.status=status;this.code=code;}
  }
  async function api(path,{body,blob,method,answer='json',wait=30000}={}) {
    const verb=method || (body?'POST':blob?'PUT':'GET');
    let response;
    try {
      response=await fetch('api/'+path,{method:verb,cache:'no-store',signal:AbortSignal.timeout(wait),
        headers:{...(verb==='GET'?{}:{'X-NeoFit':'1'}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):blob});
      if(response.ok)return await response[answer]();
    } catch {
      throw new ApiError('Sem conexão com o servidor. Tente de novo mais tarde.',0,'network');
    }
    const {error,code}=await response.json().catch(()=>({}));
    if(response.status===401 && code==='session')expire();
    throw new ApiError(error || 'O servidor não respondeu como esperado.',response.status,code);
  }

  /* ---------- controle local ---------- */
  const blank=owner=>({user:owner.id,email:owner.email,epoch:null,rev:0,base:{},at:{},photos:[],last:0});
  function load() {
    const text=localStorage.getItem(KEY);
    if(text===raw && (meta || text===null))return meta;
    raw=text;
    try {meta=text?JSON.parse(text):null;} catch {meta=null;}
    return meta;
  }
  function store() {
    raw=JSON.stringify(meta);
    localStorage.setItem(KEY,raw);
  }
  function unlink() {
    localStorage.removeItem(KEY);
    raw=null;meta=null;
  }
  // Um registro que não passa na validação fica no aparelho e aparece como não enviado.
  function current() {
    const items=new Map();
    let invalid=0;
    for(const [key,value] of R.decompose(read())) {
      const clean=R.clean(key,value);
      if(clean===undefined)invalid++;else items.set(key,clean);
    }
    return {items,invalid};
  }
  function differences(items) {
    const keys=new Set([...items.keys(),...Object.keys(meta.base)]);
    return [...keys].filter(key=>R.hash(items.get(key))!==(meta.base[key]?.[1] ?? ''));
  }
  // Guarda a hora em que cada mudança apareceu, para escolher a edição mais nova em um conflito.
  function note() {
    if(!load())return;
    const {items}=current();
    const now=Date.now(), next=new Map([...items].map(([key,value])=>[key,R.hash(value)]));
    const dirty=new Set(differences(items));
    for(const key of dirty)if(meta.at[key]===undefined || (seen && seen.get(key)!==next.get(key)))meta.at[key]=now;
    for(const key of Object.keys(meta.at))if(!dirty.has(key))delete meta.at[key];
    seen=next;
    try {store();} catch {/* sem espaço: a diferença continua detectável na próxima vez */}
  }
  function pending() {
    if(!load())return 0;
    const {items,invalid}=current();
    return differences(items).length+invalid+[...photosOf(read())].filter(id=>!meta.photos.includes(id) && !lost.has(id)).length;
  }
  const lost=new Set();

  /* ---------- sincronização ---------- */
  // Aplica versões do servidor ao estado atual. Tudo aqui é síncrono, para não cruzar com um toque na tela.
  function apply(records) {
    const all=R.decompose(read());
    let changed=false;
    for(const {key,value,rev,at} of records) {
      const remote=R.clean(key,value);
      if(remote===undefined)continue;
      const raw=all.get(key), local=raw===undefined?null:R.clean(key,raw);
      if(local===undefined)continue;
      const known=meta.base[key], dirty=R.hash(local)!==(known?.[1] ?? '');
      meta.base[key]=[rev,R.hash(remote),at];
      if(R.hash(local)===R.hash(remote)) {delete meta.at[key];continue;}
      if(dirty && R.localWins(local,remote,meta.at[key],at))continue;
      // Dois navegadores migrados da primeira versão podem repetir o identificador com conteúdos diferentes.
      if(local && remote && !known && /^(meal|drink|diet):v1/.test(key)) {
        const id=Agenda.newId();
        all.set(R.kind(key)+':'+id,{...local,id});
      }
      if(remote===null)all.delete(key);else all.set(key,remote);
      delete meta.at[key];
      changed=true;
    }
    if(changed && !persist(R.compose(read(),all))) {
      // Descarta o controle alterado em memória. Sem isso, a versão antiga pareceria uma edição local.
      raw=undefined;load();
      throw new ApiError(FULL,0,'storage');
    }
    return changed;
  }
  function checkEpoch(epoch) {
    if(meta.epoch===epoch)return true;
    const first=meta.epoch===null;
    meta.epoch=epoch;
    if(first)return true;
    // O servidor voltou de um backup. Confere tudo, mantendo a hora de cada versão já confirmada.
    for(const [key,[,,at]] of Object.entries(meta.base))meta.at[key]??=at;
    Object.assign(meta,{rev:0,base:{},photos:[]});
    store();
    return false;
  }
  class Later extends Error {}
  const ready=()=>{if(!idle())throw new Later();};
  async function pullAll() {
    for(let more=true,changed=false;;) {
      const page=await api('sync?since='+meta.rev);
      ready();
      if(!checkEpoch(page.epoch))continue;
      changed=apply(page.records) || changed;
      meta.rev=page.rev;
      store();
      more=page.more;
      if(!more)return changed;
    }
  }
  async function sendPhotos() {
    const inUse=photosOf(read());
    meta.photos=meta.photos.filter(id=>inUse.has(id));
    for(const id of inUse) {
      if(meta.photos.includes(id) || lost.has(id))continue;
      const blob=await Media.get(id);
      if(!blob) {lost.add(id);continue;}
      try {await api('photos/'+id,{blob,wait:120000});} catch(error) {
        if(error.code!=='type')throw error;
        lost.add(id);
        continue;
      }
      meta.photos.push(id);
      store();
    }
  }
  async function pushAll() {
    let changed=false;
    // Um conflito devolve a versão atual, que é comparada antes de tentar outra vez.
    for(let round=0;round<200;round++) {
      const {items}=current();
      const keys=differences(items).filter(key=>!refused.has(key)).slice(0,BATCH);
      if(!keys.length)return changed;
      const sent=keys.map(key=>({key,value:items.get(key) ?? null,base:meta.base[key]?.[0] ?? 0,at:meta.at[key] ?? Date.now()}));
      const answer=await api('sync',{body:{changes:sent}});
      if(!checkEpoch(answer.epoch)) {again=true;return changed;}
      const conflicts=[];
      answer.results.forEach((result,i)=>{
        const {key,value,at}=sent[i];
        if(result.status==='ok')meta.base[key]=[result.rev,R.hash(value),at];
        else if(result.status==='conflict')conflicts.push(result);
        else refused.add(key);
      });
      meta.photos=meta.photos.filter(id=>!answer.missing.includes(id));
      if(answer.missing.some(id=>!lost.has(id)))again=true;
      store();
      if(conflicts.length) {ready();changed=apply(conflicts) || changed;store();}
      if(answer.results.some(r=>r.status==='full'))throw new ApiError('A conta atingiu o limite de registros.',507,'full');
    }
    return changed;
  }
  const refused=new Set();
  async function cycle() {
    if(!load() || meta.user!==user?.id)return;
    note();
    let changed=await pullAll();
    let photoError=null;
    // Uma foto recusada não impede o envio dos registros.
    try {await sendPhotos();} catch(error) {
      if(!error.status || error.status===401)throw error;
      photoError=error;
    }
    changed=await pushAll() || changed;
    note();
    meta.last=Date.now();
    store();
    if(changed)refresh();
    if(photoError)throw photoError;
  }
  async function sync({manual=false}={}) {
    if(mode==='expired' || mode==='loading' || mode==='offline')await connect();
    if(mode!=='linked')return;
    if(busy) {again=true;return;}
    if(!idle()) {deferred=true;return;}
    busy=true;again=false;deferred=false;emit();
    try {
      if(manual)refused.clear();
      // Só uma aba conversa com o servidor por vez.
      if(navigator.locks)await navigator.locks.request(KEY,{ifAvailable:true},lock=>lock?cycle():null);
      else await cycle();
      problem='';
    } catch(error) {
      if(error instanceof Later)deferred=true;
      else {
        problem=error.code==='network'?'offline':error.message;
        if(!(error instanceof ApiError))console.error(error);
      }
    } finally {
      busy=false;
      emit();
      if(again)schedule(500);
    }
  }
  function schedule(delay=2500) {
    clearTimeout(timer);
    timer=setTimeout(()=>sync(),delay);
  }
  let noting;
  // Chamado a cada gravação. A navegação também passa por aqui e destrava um recebimento adiado.
  function changed() {
    if(mode!=='linked' && !meta)return;
    clearTimeout(noting);
    noting=setTimeout(()=>{
      note();
      if(meta && (deferred || differences(current().items).some(k=>!refused.has(k)) || Date.now()-meta.last>60000))schedule(1500);
    },400);
  }

  /* ---------- conta ---------- */
  function emit() {listeners.forEach(f=>f());}
  function set(next) {mode=next;emit();}
  function expire() {
    user=null;
    set(load()?'expired':'guest');
  }
  const samplePlan=({agenda,sessions})=>{
    const days=Object.keys(agenda);
    return days.length===1 && R.stable(agenda[days[0]])===R.stable(sample) && !sessions.some(s=>s.day===days[0])?days[0]:null;
  };
  function summary(state=read()) {
    const days=Object.values(state.nutri.days);
    const count={sessions:state.sessions.length,meals:days.reduce((n,d)=>n+d.meals.length,0),
      plans:samplePlan(state)?0:Object.keys(state.agenda).length};
    const other=state.run || days.length || state.templates.length || state.customExercises.length || state.favorites.length ||
      state.profile.name || state.profile.bio || state.nutri.diets.length || state.nutri.periods.length;
    return {...count,any:!!(count.sessions || count.plans || other)};
  }
  async function opened(owner) {
    user=owner;
    const known=load();
    if(known?.user===owner.id) {set('linked');schedule(100);return;}
    if(!known && !summary().any)return link(owner.rev?'replace':'merge');
    set('choice');
  }
  // merge leva os registros do aparelho para a conta. replace fica só com os da conta.
  async function link(how) {
    if(how==='replace') {
      const next=blank(user), items=new Map();
      for(let more=true;more;) {
        const page=await api('sync?since='+next.rev);
        next.epoch=page.epoch;next.rev=page.rev;more=page.more;
        for(const {key,value,rev,at} of page.records) {
          const clean=R.clean(key,value);
          if(clean===undefined)continue;
          next.base[key]=[rev,R.hash(clean),at];
          if(clean!==null)items.set(key,clean);
        }
      }
      const start={...fresh(),tourDone:true};
      if(!persist(R.compose(start,items)))throw new ApiError(FULL,0,'storage');
      meta=next;seen=null;
      store();
      await Media.clear().catch(()=>{});
    } else {
      const day=user.rev && samplePlan(read());
      if(day) {
        const {[day]:_,...agenda}=read().agenda;
        persist({...read(),agenda});
      }
      meta=blank(user);
      // Hora zero: se a conta já tiver o mesmo registro, vale o da conta.
      for(const key of current().items.keys())meta.at[key]=0;
      seen=null;
      store();
    }
    refused.clear();lost.clear();
    set('linked');
    refresh();
    schedule(50);
  }
  async function connect() {
    if(!online)return;
    try {
      const answer=await api('session');
      if(!answer.neofit)return set('local');
      canMail=answer.canMail;
      if(answer.user)await opened(answer.user);
      else expire();
    } catch(error) {
      // Um endereço sem API responde 404. Sem conexão, uma conta já ligada continua valendo.
      set([404,405].includes(error.status)?'local':'offline');
    }
  }
  const enter=(path,body)=>api(path,{body}).then(({user:owner})=>opened(owner));
  async function logout() {
    await api('logout',{method:'POST'});
    unlink();
    await wipe();
  }
  async function remove(password,erase) {
    await api('account/delete',{body:{password}});
    unlink();
    user=null;
    if(erase)await wipe();else set('guest');
  }
  // Uma segunda conta no mesmo navegador não pode receber os registros da primeira.
  async function cancelChoice() {
    await api('logout',{method:'POST'});
    expire();
  }
  async function forget() {
    unlink();
    await wipe();
  }
  const label=()=>({local:'Só neste navegador',guest:'Entrar ou criar conta',choice:'Escolha o que fazer com os registros',
    expired:'Entre de novo',loading:''})[mode] ?? (load()?.email || 'Sem conexão');
  function start() {
    if(!online)return;
    Media.remote=id=>mode==='linked'?api('photos/'+id,{answer:'blob'}).then(blob=>{
      if(meta && !meta.photos.includes(id)) {meta.photos.push(id);store();}
      return blob;
    }):null;
    load();
    connect();
    addEventListener('online',()=>sync());
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();});
    setInterval(()=>{if(!document.hidden)sync();},60000);
  }

  return {start,sync,changed,api,link,logout,remove,cancelChoice,forget,unlink,label,summary,pending,connect,
    signup:body=>enter('signup',body),login:body=>enter('login',body),reset:body=>enter('reset',body),
    // Um arquivo restaurado vale mais que o registro atual e segue para a conta como edição nova.
    touch:()=>{seen=null;refused.clear();lost.clear();changed();},
    listen:f=>listeners.add(f),
    get state() {
      return {mode,user,canMail,busy,problem,linked:mode==='linked' || !!meta,email:user?.email ?? meta?.email,last:meta?.last ?? 0,
        other:mode==='choice' && !!meta};
    }};
}
