{
/* ============ ícones ============ */
const sv=(p,s=20,c='#fff',w=2)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const I={
  back:(c)=>sv('<path d="M15 18l-6-6 6-6"/>',20,c),
  x:(c='#C9C4E8')=>sv('<path d="M6 6l12 12M18 6L6 18"/>',16,c,2.4),
  chev:(c='#9C97C2')=>sv('<path d="M9 6l6 6-6 6"/>',16,c,2.2),
};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toLocaleString('pt-BR');

/* ============ dados ============ */
const LIB={
  Peito:[['Supino reto','barra'],['Supino inclinado','halteres'],['Supino declinado','barra'],['Crucifixo','halteres'],['Crossover','polia'],['Peck deck','máquina'],['Flexão de braço','peso do corpo'],['Crucifixo inclinado','halteres'],['Supino com halteres','halteres'],['Pullover','halter']],
  Costas:[['Puxada frontal','máquina'],['Remada curvada','barra'],['Remada baixa','polia'],['Barra fixa','peso do corpo'],['Pulldown','polia']],
  Pernas:[['Agachamento livre','barra'],['Leg press','máquina'],['Cadeira extensora','máquina'],['Mesa flexora','máquina'],['Stiff','barra'],['Afundo','halteres'],['Elevação pélvica','barra']],
  Ombros:[['Desenvolvimento','halteres'],['Elevação lateral','halteres'],['Elevação frontal','halteres'],['Crucifixo inverso','halteres']],
  Braços:[['Rosca direta','barra'],['Rosca martelo','halteres'],['Tríceps pulley','polia'],['Tríceps testa','barra W'],['Tríceps corda','polia'],['Tríceps francês','halter']],
};
const equipOf=n=>{for(const g in LIB){const e=LIB[g].find(e=>e[0]===n);if(e)return e[1]}return 'livre'};
// Os modelos não sugerem carga. Quem define é a pessoa.
const ex=(n,sets,reps)=>({n,sets,reps,kg:0,eq:equipOf(n)});
const SAVED=[
  {t:'Peito e Tríceps',ex:[ex('Supino reto',4,10),ex('Supino inclinado',3,10),ex('Crucifixo',3,12),ex('Tríceps pulley',4,12),ex('Tríceps testa',3,10)]},
  {t:'Costas e Bíceps',ex:[ex('Puxada frontal',4,10),ex('Remada curvada',4,10),ex('Remada baixa',3,12),ex('Rosca direta',3,12),ex('Rosca martelo',3,12)]},
  {t:'Pernas',ex:[ex('Agachamento livre',4,8),ex('Leg press',4,12),ex('Cadeira extensora',3,12),ex('Mesa flexora',3,12)]},
  {t:'Braços',ex:[ex('Rosca direta',3,12),ex('Rosca martelo',3,10),ex('Tríceps corda',3,12),ex('Tríceps francês',3,10)]},
  {t:'Ombros',ex:[ex('Desenvolvimento',4,10),ex('Elevação lateral',3,15),ex('Elevação frontal',3,12),ex('Crucifixo inverso',3,12)]},
  {t:'Pernas e Glúteos',ex:[ex('Agachamento livre',3,10),ex('Stiff',4,10),ex('Elevação pélvica',4,12),ex('Afundo',3,12)]},
  {t:'Full body iniciante',ex:[ex('Agachamento livre',3,12),ex('Supino reto',3,12),ex('Remada baixa',3,12),ex('Desenvolvimento',3,12),ex('Rosca direta',3,12),ex('Tríceps pulley',3,12),ex('Elevação pélvica',3,12)]},
];
const templates=()=>[...S.templates,...SAVED];
/* ============ estado ============ */
const KEY='neofit-v1';
const fresh=()=>({
  tourDone:false,tourStep:0,
  parts:{series:true,nutri:true,comu:true,dicas:true},privacy:'Privado',
  profile:{name:'',bio:''},favorites:[],
  sessions:[],
  today:[],
  run:null,
  nutri:Nutrition.fresh(),
});
let S;
let unreadable = false;
let stored = null;
// O treino de exemplo e a comunidade fictícia das versões de teste saem na primeira abertura.
const DEMO=[['Supino reto',4,10,40],['Supino inclinado',3,10,22],['Crucifixo',3,12,12],['Tríceps pulley',4,12,25],['Tríceps testa',3,10,20]];
function withoutDemo({likes,joined,chats,unread,...state}) {
  const [day,...others]=Object.keys(state.agenda);
  const plan=state.agenda[day];
  const untouched=plan && !others.length && !state.sessions.length && !state.run && day<=Agenda.today() && plan.t===SAVED[0].t &&
    JSON.stringify(plan.ex.map(e=>[e.n,e.sets,e.reps,e.kg]))===JSON.stringify(DEMO);
  return untouched?{...state,agenda:{}}:state;
}
const prepare = state => withoutDemo(Records.migrate(Nutrition.migrate(Agenda.migrate(Workout.restore({...fresh(),...state}, Date.now())))));
function load() {
  stored = localStorage.getItem(KEY);
  S = prepare(JSON.parse(stored || '{}'));
}
try {
  load();
} catch {
  unreadable = true;
  S = prepare({});
}
let cloud = null, social = null;
function persist(next) {
  try {
    if (unreadable) throw new Error();
    const text = JSON.stringify(next);
    localStorage.setItem(KEY, text);
    stored = text;
    S = next;
    cloud?.changed();
    return true;
  } catch {
    toast(unreadable ? 'Não foi possível ler os registros. Dados anteriores preservados.' :
      'Não foi possível salvar. Verifique o espaço disponível e tente de novo.');
    return false;
  }
}
const save = () => persist(S);

/* ============ navegação ============ */
let route={s:S.tourDone?'treino':'tour',p:{}}; const hist=[];
const view=document.getElementById('view'),tabbar=document.getElementById('tabbar'),layer=document.getElementById('layer');
const TABROOT={treino:'treino',nutricao:'nutricao',comunidade:'comunidade',perfil:'perfil'};
function go(s,p={},opt={}){ if(!opt.replace) {route.top=view.querySelector('.body.so')?.scrollTop;hist.push(route);} route={s,p}; closeSheet(true); render(opt.anim??'slide'); }
function back(){ route=hist.pop()||{s:'treino',p:{}}; closeSheet(true); render('fade'); if(route.top)view.querySelector('.body').scrollTop=route.top; }
function tab(s){ hist.length=0; route={s,p:{}}; closeSheet(true); render('fade'); }
function toast(t){ const el=document.getElementById('toast'); el.textContent=t; el.classList.add('show'); clearTimeout(el._t); el._t=setTimeout(()=>el.classList.remove('show'),2200); }

function renderTabs(){
  const root=TABROOT[route.s]; if(!root){tabbar.style.display='none';return} tabbar.style.display='';
  const items=[['treino','Treino'],S.parts.nutri&&['nutricao','Nutrição'],S.parts.comu&&['comunidade','Comunidade'],['perfil','Perfil']].filter(Boolean);
  tabbar.innerHTML=items.map(([k,l])=>`<button class="tab ${root===k?'on':''}" data-tab="${k}" ${root===k?'aria-current="page"':''}><img src="assets/icons/${k}.svg" width="24" height="24" alt="">${l}${k==='comunidade' && social?.unread()?'<i class="tab-dot"><span class="nu-file">, com novidades</span></i>':''}</button>`).join('');
}
let moved=false;
function render(anim='fade'){
  if (anim!=='none' || view.querySelector('.agenda') || route.s==='montar')
    document.getElementById('toast').classList.remove('show');
  const active=view.contains(document.activeElement)?document.activeElement:null, at=anim==='none' && active?.dataset.act?
    ['act','k','id','i','key'].filter(n=>active.dataset[n]!=null).map(n=>`[data-${n}="${CSS.escape(active.dataset[n])}"]`).join(''):null;
  const fn=SCREENS[route.s]; view.innerHTML=`<section class="screen ${anim==='slide'?'slide':''}">${fn(route.p)}</section>`;
  // Uma tela nova anuncia o próprio título. Na mesma tela, o foco volta ao botão usado.
  const title=view.querySelector('.nf-bar h1,.nf-bar h2,h1,h2');
  document.title=(title?.textContent.trim() || '')+(title?' · ':'')+'NeoFit';
  if(at)view.querySelector(at)?.focus({preventScroll:true});
  else if(anim!=='none' && moved && title) {title.tabIndex=-1;title.focus({preventScroll:true});}
  moved=true;
  renderTabs(); (AFTER[route.s]||(()=>{}))(route.p); save();
}

/* ============ sheets ============ */
let sheetOpen=null;
let opener=null;
// Com um painel aberto, o teclado e o leitor de tela não alcançam o que está atrás.
const cover=on=>{view.inert=tabbar.inert=on;};
function openSheet(html,onMount){ const from=document.activeElement; closeSheet(true); layer.innerHTML=`<div class="scrim" data-act="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true" tabindex="-1"><div class="handle"></div><button class="close" data-act="closeSheet" aria-label="Fechar">${I.x()}</button>${html}</div>`; sheetOpen=true; opener=layer.contains(from)?opener:from; cover(true);
  const sheet=layer.querySelector('.sheet'), title=sheet.querySelector('h1,h2');
  if(title)sheet.setAttribute('aria-label',title.textContent);
  onMount&&onMount(sheet);
  if(!sheet.contains(document.activeElement))sheet.focus({preventScroll:true}); }
function closeSheet(now){ if(!sheetOpen) return; sheetOpen=null; cover(false); if(opener?.isConnected && opener!==document.body)opener.focus({preventScroll:true}); if(now){layer.innerHTML='';return} const s=layer.querySelector('.sheet'),c=layer.querySelector('.scrim'); s&&s.classList.add('out'); c&&c.classList.add('out'); setTimeout(()=>{ if(!sheetOpen) layer.innerHTML=''; },220); }

/* ============ telas ============ */
const header=(title,sub,right='',backBtn=true)=>`<div class="top">${backBtn?`<button class="ibtn" data-act="back" aria-label="Voltar">${I.back()}</button>`:''}<div class="grow"><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div>${right}</div>`;

const SCREENS={};const AFTER={};

/* ============ ações ============ */
let installer=null;
addEventListener('beforeinstallprompt',event=>{event.preventDefault();installer=event;});
const A={
  back, closeSheet:()=>closeSheet(),
  legalLinks:()=>[['privacidade.html','Política de privacidade'],['termos.html','Termos de uso']].map(([href,label])=>
    `<a class="nf-entry" href="${href}" target="_blank" rel="noopener"><img class="symbol" alt="" width="22" height="22" src="assets/icons/privado.svg"><span>${label}<small>Abre em outra página</small></span></a>`).join(''),
  canInstall:()=>/^https?:$/.test(location.protocol) && !matchMedia('(display-mode:standalone)').matches && !navigator.standalone,
  install:async()=>{
    if(installer) {const event=installer;installer=null;await event.prompt();return;}
    openSheet(`<h2>Instalar no aparelho</h2><p>No iPhone, abra no Safari, toque em Compartilhar e em Adicionar à Tela de Início.</p>
      <p>No Android, abra o menu do navegador e toque em Instalar aplicativo ou Adicionar à tela inicial.</p>`);
  },
  tourEnd:()=>{S.tourDone=true;S.tourStep=0;tab('treino')},
};
document.addEventListener('keydown',e=>{if(e.key==='Escape' && sheetOpen)closeSheet();});
document.getElementById('phone').addEventListener('submit',e=>e.preventDefault());
document.getElementById('phone').addEventListener('click',e=>{ adopt(); const t=e.target.closest('[data-tab]'); if(t){tab(t.dataset.tab);return} const b=e.target.closest('[data-act]'); if(!b) return; const f=A[b.dataset.act]; if(f){ if(b.tagName==='LABEL') return; f(b,e); } });
async function resetApp() {
  try {
    // Sem nenhuma foto no diário, um navegador que bloqueia o IndexedDB ainda pode recomeçar.
    await Media.clear().catch(error=>{if(Nutrition.photos(S.nutri).size)throw error;});
    localStorage.removeItem(KEY);
  } catch {
    toast('Não foi possível apagar os dados. Tente novamente.');
    return;
  }
  location.reload();
}
// Outra aba pode ter gravado depois desta. Ler de novo evita desfazer o que ela salvou.
function adopt() {
  const text=localStorage.getItem(KEY);
  if(unreadable || text===stored)return false;
  if(text===null) {location.reload();return false;}
  try {load();} catch {unreadable=true;return false;}
  return true;
}
// Receber dados no meio de um formulário trocaria a tela em uso. Só as telas de consulta aceitam.
const CALM=new Set(['treino','nutricao','perfil','comunidade','conta','archive','awards','notices','guide']);
const idle=()=>!sheetOpen && !unreadable && CALM.has(route.s) && !view.contains(document.activeElement?.closest?.('input,textarea,select'));
function refresh() {
  if(!idle())return;
  const top=document.querySelector('.body')?.scrollTop;
  render('none');
  document.querySelector('.body').scrollTop=top;
}
const catchUp=()=>{if(adopt())refresh();};
addEventListener('storage',e=>{if(e.key===KEY || e.key===null)catchUp();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)catchUp();});
addEventListener('pageshow',e=>{if(e.persisted)catchUp();});
cloud=mountCloud({read:()=>S,persist,idle,refresh,fresh:()=>prepare({}),
  photosOf:state=>Nutrition.photos(state.nutri),wipe:resetApp});
social=mountSocial({cloud,active:()=>S.parts.comu,changed:renderTabs});
mountTraining({SCREENS, AFTER, A, I, esc, fmt, header, go, tab, back, openSheet, closeSheet,
  toast, read:()=>S, persist, library:LIB, templates, resetApp, render, cloud, social});
// Links de e-mail trazem o código depois do #, que o navegador não envia ao servidor.
const mailed=/^#(senha|confirmar)=([\w-]+)$/.exec(location.hash);
if(mailed)history.replaceState(null,'',location.pathname+location.search);
if(mailed?.[1]==='senha')route={s:'novaSenha',p:{token:mailed[2]}};
// Sem os registros, o controle antigo faria a falta deles parecer uma exclusão.
if(stored===null)cloud.unlink();
render('fade');
cloud.start();
if(mailed?.[1]==='confirmar')A.confirmEmail(mailed[2]);
// As fontes entram depois da primeira tela. Sem conexão, valem as do aparelho.
const fonts=document.createElement('link');
fonts.rel='stylesheet';
fonts.href='https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@500;600;700;800&display=swap';
document.head.append(fonts);
if('serviceWorker' in navigator && /^https?:$/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
// Com registros ilegíveis não dá para saber quais fotos estão em uso. Preservar todas.
if(!unreadable)Media.sweep(Nutrition.photos(S.nutri)).catch(()=>{});
}
