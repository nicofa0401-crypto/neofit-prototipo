// Mantém o aplicativo disponível sem conexão. Dados da conta nunca passam por este cache.
const CACHE='neofit-app-v5', WAIT=4000;
const ICONS=['agua','ajuda','ajustes','avancar','avisos','busca','calendario','calistenia','comunidade','corrida','crossfit','descanso','editar',
  'enviar','favorito','feito','fotos','grupo','iniciar','lista','local','mais','mensagem','musculacao','nutricao','pausa','pendente','perfil',
  'privado','progresso','salvar','tempo','treino','trilha','trofeu','voltar','yoga'];
const FILES=['./','manifest.webmanifest','privacidade.html','termos.html','legal.css','styles.css','training.css','agenda.css','profile.css','recap.css','nutrition.css','account.css','social.css',
  'library.js','demo.js','alerts.js','workout.js','agenda.js','agenda-ui.js','nutrition.js','media.js','nutrition-ui.js','recovery.js','recovery-ui.js','progress.js','recap.js','assets/recap-art.js',
  'recap-canvas.js','recap-ui.js','records.js','import.js','import-ui.js','cloud.js','account-ui.js','social.js','social-ui.js','chat-ui.js','profile-ui.js','training-ui.js','app.js',
  ...ICONS.map(name=>`assets/icons/${name}.svg`),'assets/recap.jpg','assets/app/icone.svg','assets/app/icone-192.png',...[0,1,3,4,5,6,7,9,10].map(n=>`assets/fit${n}.jpg`)];

addEventListener('install',event=>event.waitUntil(caches.open(CACHE)
  .then(cache=>cache.addAll(FILES.map(file=>new Request(file,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',event=>event.waitUntil(caches.keys()
  .then(names=>Promise.all(names.filter(n=>n.startsWith('neofit-app-') && n!==CACHE).map(n=>caches.delete(n)))).then(()=>clients.claim())));

// A rede vem primeiro para que uma versão nova apareça na hora. Rede lenta ou ausente usa a cópia.
async function answer(event) {
  const {request}=event;
  const cache=await caches.open(CACHE);
  const network=fetch(request).then(async response=>{
    if(response.ok)await cache.put(request,response.clone());
    return response;
  });
  event.waitUntil(network.catch(()=>{}));
  const saved=()=>cache.match(request,{ignoreSearch:true});
  const slow=new Promise(resolve=>setTimeout(resolve,WAIT)).then(saved);
  try {
    return await Promise.race([network,slow]) || await network;
  } catch(error) {
    const copy=await saved();
    if(copy)return copy;
    throw error;
  }
}
addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  const base=new URL('./',location).pathname;
  if(event.request.method!=='GET' || url.origin!==location.origin || url.pathname.startsWith(base+'api/'))return;
  event.respondWith(answer(event));
});

// Avisos do servidor. O conteúdo já chega aberto pelo navegador.
addEventListener('push',event=>{
  let data={};
  try {data=event.data.json();} catch {/* aviso vazio */}
  event.waitUntil(registration.showNotification(data.title || 'NeoFit',{body:data.body || 'Abra o aplicativo para ver.',tag:data.tag,
    icon:'assets/app/icone-192.png',data:{open:data.open}}));
});
addEventListener('notificationclick',event=>{
  event.notification.close();
  const {open}=event.notification.data || {};
  event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(async list=>{
    const page=list.find(c=>c.visibilityState==='visible') || list[0];
    if(!page)return clients.openWindow('./'+(open?'#abrir='+open:''));
    await page.focus();
    if(open)page.postMessage({open});
  }));
});
