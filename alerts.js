// Avisos do aparelho. O descanso usa som, vibração e tela acesa. O treino do dia e as mensagens chegam pelo servidor.
const Alerts=(() => {
  const KEY='neofit-avisos';
  const DEFAULTS={sound:true,vibrate:true,awake:true,push:false,train:true,minute:480,messages:true};
  function read() {
    try {return {...DEFAULTS,...JSON.parse(localStorage.getItem(KEY) || '{}')};} catch {return {...DEFAULTS};}
  }
  function write(patch) {
    const next={...read(),...patch};
    try {localStorage.setItem(KEY,JSON.stringify(next));} catch {/* sem espaço, vale o padrão */}
    return next;
  }

  /* ---------- fim do descanso ---------- */
  let audio=null, lock=null, wanted=false;
  // O navegador só libera som depois de um toque. Concluir uma série já conta.
  function unlock() {
    if(!read().sound)return;
    try {
      audio??=new (window.AudioContext || window.webkitAudioContext)();
      if(audio.state!=='running')audio.resume().catch(()=>{});
    } catch {audio=null;}
  }
  function beep() {
    if(audio?.state!=='running')return false;
    [0,.22,.44].forEach((at,i)=>{
      const tone=audio.createOscillator(), volume=audio.createGain(), start=audio.currentTime+at;
      tone.frequency.value=i===2?988:740;
      volume.gain.setValueAtTime(.0001,start);
      volume.gain.exponentialRampToValueAtTime(.35,start+.02);
      volume.gain.exponentialRampToValueAtTime(.0001,start+.18);
      tone.connect(volume).connect(audio.destination);
      tone.start(start);tone.stop(start+.2);
    });
    return true;
  }
  function restEnd(text) {
    const settings=read();
    if(settings.sound)beep();
    if(settings.vibrate)navigator.vibrate?.([180,90,180]);
    // Em outra aba ou aplicativo, a notificação só sai se o navegador ainda estiver executando a página.
    if(document.hidden && settings.push && permission()==='granted')
      navigator.serviceWorker?.getRegistration().then(r=>r?.showNotification('Fim do descanso',{body:text,tag:'descanso',icon:'assets/app/icone-192.png'})).catch(()=>{});
  }
  async function hold() {
    if(!wanted || lock || document.hidden || !navigator.wakeLock || !read().awake)return;
    try {
      const next=await navigator.wakeLock.request('screen');
      if(!wanted || !read().awake)return void next.release();
      lock=next;
      next.addEventListener('release',()=>{if(lock===next)lock=null;});
    } catch {/* bateria fraca ou recurso bloqueado */}
  }
  // A tela fica acesa só na série e no descanso.
  function awake(on) {
    wanted=on;
    if(on && read().awake)hold();
    else {lock?.release().catch(()=>{});lock=null;}
  }
  if(typeof document!=='undefined')document.addEventListener('visibilitychange',hold);

  /* ---------- avisos com o aplicativo fechado ---------- */
  const permission=()=>typeof Notification==='undefined'?'missing':Notification.permission;
  const supported=()=>permission()!=='missing' && 'serviceWorker' in navigator && 'PushManager' in window && isSecureContext;
  // No iPhone, o recurso só existe depois de instalar na tela de início.
  const needsInstall=()=>/iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone && !matchMedia('(display-mode:standalone)').matches;
  const key=text=>Uint8Array.from(atob(text.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  async function send(cloud,patch={}) {
    const settings={...read(),...patch};
    const registration=await navigator.serviceWorker.ready;
    let subscription=await registration.pushManager.getSubscription();
    const {key:server}=await cloud.api('push');
    const same=subscription?.options.applicationServerKey && btoa(String.fromCharCode(...new Uint8Array(subscription.options.applicationServerKey)))===btoa(String.fromCharCode(...key(server)));
    if(subscription && !same) {await subscription.unsubscribe();subscription=null;}
    subscription??=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key(server)});
    const {endpoint,keys}=subscription.toJSON();
    await cloud.api('push',{body:{endpoint,p256dh:keys.p256dh,auth:keys.auth,zone:Intl.DateTimeFormat().resolvedOptions().timeZone,
      minute:settings.train?settings.minute:null,messages:settings.messages}});
  }
  async function enable(cloud) {
    if(await Notification.requestPermission()!=='granted')throw Error('O navegador não liberou os avisos. Libere as notificações do NeoFit nas configurações do navegador.');
    try {await send(cloud);} catch(error) {
      throw error.status===undefined?Error('O navegador não conseguiu ligar os avisos. Tente de novo mais tarde.'):error;
    }
    write({push:true});
  }
  async function disable(cloud) {
    write({push:false});
    const registration=await navigator.serviceWorker?.getRegistration();
    await (await registration?.pushManager?.getSubscription())?.unsubscribe().catch(()=>{});
    if(cloud.state.mode==='linked')await cloud.api('push/remove',{method:'POST'});
  }
  // A cada abertura, confirma o endereço de aviso, que o navegador pode trocar sozinho.
  let renewed=null;
  function renew(cloud) {
    const {mode,user}=cloud.state;
    if(mode!=='linked' || !user || renewed===user.id || !read().push || !supported() || permission()!=='granted')return;
    renewed=user.id;
    send(cloud).catch(()=>{});
  }
  // Sair da conta ou apagar os dados desliga os avisos deste aparelho.
  async function forget() {
    try {
      const registration=await navigator.serviceWorker?.getRegistration();
      await (await registration?.pushManager?.getSubscription())?.unsubscribe();
    } catch {/* o servidor apaga o endereço junto com a sessão */}
    localStorage.removeItem(KEY);
  }
  const clock=minute=>`${String(Math.floor(minute/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`;
  return {read,write,unlock,beep,restEnd,awake,permission,supported,needsInstall,send,enable,disable,renew,forget,clock};
})();

function mountAlerts({SCREENS,AFTER,A,render,go,openSheet,toast,esc,icon,button,body,cloud}) {
  const toggle=(key,symbol,title,sub,on)=>`<button class="nf-entry" role="switch" data-act="alert" data-k="${key}" aria-checked="${on}">
    ${icon(symbol)}<span>${title}<small>${sub}</small></span><i class="tog ${on?'on':''}"></i></button>`;
  function away(settings) {
    if(!/^https?:$/.test(location.protocol))return '<p>Abra o NeoFit pelo endereço do servidor para receber avisos com o aplicativo fechado.</p>';
    if(Alerts.needsInstall())return `<p>No iPhone, instale o NeoFit na tela de início e abra por lá para ligar estes avisos.</p>${button('install','Ver como instalar','sec')}`;
    if(!Alerts.supported())return '<p>Este navegador não oferece avisos com o aplicativo fechado.</p>';
    if(cloud.state.mode!=='linked')return `<p>Entre em uma conta para receber o treino do dia e as mensagens. O servidor precisa conhecer sua agenda para avisar.</p>${button('account','Entrar ou criar conta','sec')}`;
    if(Alerts.permission()==='denied')return '<p>As notificações do NeoFit estão bloqueadas. Libere nas configurações do navegador e volte aqui.</p>';
    if(!settings.push || Alerts.permission()!=='granted')return `<p>Receba o treino do dia no horário que escolher e saiba quando um amigo escrever. O texto das mensagens não aparece no aviso.</p>${button('alertsOn','Ligar avisos neste aparelho')}`;
    return `${toggle('train','calendario','Treino do dia','Só quando há treino planejado e ainda não feito',settings.train)}
      ${settings.train?`<label class="ag-field">Horário<input id="alertTime" type="time" value="${Alerts.clock(settings.minute)}"></label>`:''}
      ${toggle('messages','mensagem','Mensagens','Quando você não está com o aplicativo aberto',settings.messages)}
      ${button('alertsOff','Desligar avisos neste aparelho','linklike')}`;
  }
  SCREENS.avisos=()=>{
    const settings=Alerts.read();
    return body(`<header class="nf-bar"><button aria-label="Voltar" data-act="back">${icon('voltar')}</button><h2>Avisos</h2></header>
      <div><strong>Durante o treino</strong>
        ${toggle('sound','tempo','Som no fim do descanso','Três toques curtos',settings.sound)}
        ${navigator.vibrate?toggle('vibrate','avisos','Vibrar no fim do descanso','Junto com o som',settings.vibrate):''}
        ${navigator.wakeLock?toggle('awake','iniciar','Manter a tela acesa','Na série e no descanso',settings.awake):''}
        <small>Com a tela bloqueada, o celular pode adiar o aviso do descanso.</small>
        ${settings.sound?button('alertTest','Testar o som','linklike'):''}</div>
      <div><strong>Com o aplicativo fechado</strong>${away(settings)}</div>`,'stack pf');
  };
  AFTER.avisos=()=>{
    const time=document.getElementById('alertTime');
    if(time)time.onchange=()=>{
      const [hour,minute]=time.value.split(':').map(Number);
      if(Number.isInteger(hour) && Number.isInteger(minute))change({minute:hour*60+minute});
    };
  };
  // O servidor confirma antes de a escolha ser guardada, para a tela não prometer um aviso que não virá.
  async function change(patch) {
    try {
      if(['train','minute','messages'].some(key=>key in patch))await Alerts.send(cloud,patch);
      Alerts.write(patch);
    } catch(error) {toast(error.status===undefined?'Não foi possível salvar. Tente de novo.':error.message);}
    if(document.querySelector('[data-act=alert]'))render('none');
  }
  Object.assign(A,{
    alerts:()=>go('avisos'),
    alert:el=>change({[el.dataset.k]:!Alerts.read()[el.dataset.k]}),
    alertTest:()=>{Alerts.unlock();setTimeout(()=>{if(!Alerts.beep())toast('O navegador não liberou o som. Confira o volume e tente de novo.');},120);},
    alertsOn:async el=>{
      el.disabled=true;
      try {await Alerts.enable(cloud);toast('Avisos ligados.');} catch(error) {toast(error.message);}
      if(el.isConnected)render('none');
    },
    alertsOff:async el=>{
      el.disabled=true;
      try {await Alerts.disable(cloud);} catch(error) {toast(error.message);}
      if(el.isConnected)render('none');
    }
  });
  cloud.listen(()=>Alerts.renew(cloud));
}
