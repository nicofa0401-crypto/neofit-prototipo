{
/* ============ ícones ============ */
const sv=(p,s=20,c='#fff',w=2)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const I={
  back:(c)=>sv('<path d="M15 18l-6-6 6-6"/>',20,c),
  x:(c='#C9C4E8')=>sv('<path d="M6 6l12 12M18 6L6 18"/>',16,c,2.4),
  plus:(c='#fff',s=18)=>sv('<path d="M12 5v14M5 12h14"/>',s,c,2.6),
  minus:(c='#fff')=>sv('<path d="M5 12h14"/>',20,c,2.6),
  check:(c='#fff',s=14)=>sv('<path d="M5 12l5 5 9-10"/>',s,c,3),
  trash:()=>sv('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',20,'#fff',1.8),
  grip:()=>sv('<path d="M4 7h16M4 12h16M4 17h16"/>',18,'#C9C4E8',2.4),
  chev:(c='#9C97C2')=>sv('<path d="M9 6l6 6-6 6"/>',16,c,2.2),
  search:(c='#fff')=>sv('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',20,c),
  gear:()=>sv('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-2.9 1.2V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-2.9-1.2l-.1.1a2 2 0 11-2.8-2.8l.1-.1A1.7 1.7 0 003 14.9H3a2 2 0 110-4h.1A1.7 1.7 0 004.6 9l-.1-.1a2 2 0 112.8-2.8l.1.1A1.7 1.7 0 0010 5.1V5a2 2 0 114 0v.1a1.7 1.7 0 002.9 1.2l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 001.2 2.9H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',20,'#fff',1.6),
  clock:()=>sv('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',14,'#C9C4E8'),
  bars:()=>sv('<path d="M5 20V12M12 20V6M19 20v-9"/>',14,'#C9C4E8',2.6),
  comment:()=>sv('<path d="M4 18l1-4a8 8 0 113 3z"/>',20,'#C9C4E8',1.8),
  share:()=>sv('<path d="M4 20V10h4M14 4h6v6M20 4l-9 9"/>',20,'#C9C4E8',1.8),
  send:()=>sv('<path d="M4 12l16-8-6 16-3-7z"/>',20,'#fff',2),
  camera:()=>sv('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',20,'#fff',1.8),
  pencil:()=>sv('<path d="M4 20h4L19 9l-4-4L4 16z"/>',18,'#C9BEFF',2),
};
const img=(n,s='')=>`<img src="img/${n}" alt="" ${s}>`;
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
const ex=(n,sets,reps,kg)=>({n,sets,reps,kg,eq:equipOf(n)});
const SAVED=[
  {t:'Peito e Tríceps',ex:[ex('Supino reto',4,10,40),ex('Supino inclinado',3,10,22),ex('Crucifixo',3,12,12),ex('Tríceps pulley',4,12,25),ex('Tríceps testa',3,10,20)]},
  {t:'Costas e Bíceps',ex:[ex('Puxada frontal',4,10,55),ex('Remada curvada',4,10,40),ex('Remada baixa',3,12,45),ex('Rosca direta',3,12,14),ex('Rosca martelo',3,12,12)]},
  {t:'Pernas',ex:[ex('Agachamento livre',4,8,80),ex('Leg press',4,12,160),ex('Cadeira extensora',3,12,45),ex('Mesa flexora',3,12,35)]},
  {t:'Braços',ex:[ex('Rosca direta',3,12,14),ex('Rosca martelo',3,10,12),ex('Tríceps corda',3,12,25),ex('Tríceps francês',3,10,14)]},
  {t:'Ombros',ex:[ex('Desenvolvimento',4,10,18),ex('Elevação lateral',3,15,8),ex('Elevação frontal',3,12,8),ex('Crucifixo inverso',3,12,6)]},
  {t:'Pernas e Glúteos',ex:[ex('Agachamento livre',3,10,70),ex('Stiff',4,10,40),ex('Elevação pélvica',4,12,60),ex('Afundo',3,12,12)]},
  {t:'Full body iniciante',ex:[ex('Agachamento livre',3,12,30),ex('Supino reto',3,12,30),ex('Remada baixa',3,12,30),ex('Desenvolvimento',3,12,10),ex('Rosca direta',3,12,8),ex('Tríceps pulley',3,12,15),ex('Elevação pélvica',3,12,30)]},
];
const templates=()=>[...S.templates,...SAVED];
const FRIENDS={Luna:'#C45C9A',Iara:'#C98A2E',Lucas:'#2E9C88',Rafa:'#5B4BC4'};
const ini=(n,s=38)=>`<span class="ini" style="width:${s}px;height:${s}px;font-size:${Math.round(s*.4)}px;background:${FRIENDS[n]||'#5B4BC4'}">${esc(n[0])}</span>`;
const COMMS={CrossFit:{m:'1,2 mil',on:8,ic:'fogo.png',spot:[60,230,470,480]},'Musculação':{m:'3,4 mil',on:12,ic:'halter_v.png',spot:[520,450,1150,950]},Corrida:{m:'2,1 mil',on:5,ic:'relogio.png',spot:[0,1020,620,1480]},'Yoga e Funcional':{m:'980',on:3,ic:'estrela.png',spot:[580,1290,1150,1700]},Calistenia:{m:'640',on:2,ic:'grupo_v.png'}};

/* ============ estado ============ */
const KEY='neofit-v1';
const fresh=()=>({
  tourDone:false,tourStep:0,
  parts:{series:true,nutri:true,comu:true,dicas:true},privacy:'Privado',
  profile:{name:'',bio:''},favorites:[],
  sessions:[],
  today:SAVED[0].ex,
  run:null,
  nutri:Nutrition.fresh(),
  likes:{p1:false,p2:false,p3:false},joined:['Musculação','Corrida'],
  chats:{'Treino da manhã':[['Luna','Bora 6h amanhã?'],['Iara','Tô dentro. Vou fazer pernas.'],['Lucas','@treino'],['me','Fechado, chego 5h50.']],Luna:[['Luna','Valeu pela dica do supino!']],Iara:[['me','💪']],Lucas:[['Lucas','Olha esse treino de pernas']],'Pernas de quinta':[['Lucas','Mandei o treino no grupo']]},
  unread:{'Treino da manhã':3,Luna:1},
  posts:[],
});
let S;
let unreadable = false;
let stored = null;
const prepare = state => Records.migrate(Nutrition.migrate(Agenda.migrate(Workout.restore({...fresh(),...state}, Date.now()))));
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
let cloud = null;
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
const TABROOT={treino:'treino',ativo:null,descanso:null,nutricao:'nutricao',comunidade:'comunidade',conversa:null,comunidades:'comunidade',perfil:'perfil',tour:null};
function go(s,p={},opt={}){ if(!opt.replace) hist.push(route); route={s,p}; closeSheet(true); render(opt.anim??'slide'); }
function back(){ route=hist.pop()||{s:'treino',p:{}}; closeSheet(true); render('fade'); }
function tab(s){ hist.length=0; route={s,p:{}}; closeSheet(true); render('fade'); }
function toast(t){ const el=document.getElementById('toast'); el.textContent=t; el.classList.add('show'); clearTimeout(el._t); el._t=setTimeout(()=>el.classList.remove('show'),2200); }

function renderTabs(){
  const root=TABROOT[route.s]; if(!root){tabbar.style.display='none';return} tabbar.style.display='';
  const items=[['treino','Treino'],S.parts.nutri&&['nutricao','Nutrição'],S.parts.comu&&['comunidade','Comunidade'],['perfil','Perfil']].filter(Boolean);
  tabbar.innerHTML=items.map(([k,l])=>`<button class="tab ${root===k?'on':''}" data-tab="${k}" ${root===k?'aria-current="page"':''}><img src="assets/icons/${k}.svg" width="24" height="24" alt="">${l}</button>`).join('');
}
function render(anim='fade'){
  if (anim!=='none' || view.querySelector('.agenda') || route.s==='montar')
    document.getElementById('toast').classList.remove('show');
  const fn=SCREENS[route.s]; view.innerHTML=`<section class="screen ${anim==='slide'?'slide':''}">${fn(route.p)}</section>`;
  renderTabs(); (AFTER[route.s]||(()=>{}))(route.p); save();
}

/* ============ sheets ============ */
let sheetOpen=null;
function openSheet(html,onMount){ closeSheet(true); layer.innerHTML=`<div class="scrim" data-act="closeSheet"></div><div class="sheet" role="dialog"><div class="handle"></div><button class="close" data-act="closeSheet" aria-label="Fechar">${I.x()}</button>${html}</div>`; sheetOpen=true; onMount&&onMount(layer.querySelector('.sheet')); }
function closeSheet(now){ if(!sheetOpen) return; sheetOpen=null; if(now){layer.innerHTML='';return} const s=layer.querySelector('.sheet'),c=layer.querySelector('.scrim'); s&&s.classList.add('out'); c&&c.classList.add('out'); setTimeout(()=>{ if(!sheetOpen) layer.innerHTML=''; },220); }

/* ============ telas ============ */
const status='';
const header=(title,sub,right='',backBtn=true)=>`<div class="top">${backBtn?`<button class="ibtn" data-act="back" aria-label="Voltar">${I.back()}</button>`:''}<div class="grow"><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div>${right}</div>`;
const todayTitle=()=>S.agenda[Agenda.today()]?.t || 'Treino';

const SCREENS={};const AFTER={};

/* ---------- Comunidade ---------- */
SCREENS.comunidade=p=>{ const sub=p.sub||'feed';
  const seg=`<div class="seg">${[['feed','Feed'],['chat','Chat'],['comunidades','Comunidades']].map(([k,l])=>`<button class="${sub===k?'on':''}" data-act="csub" data-k="${k}">${l}</button>`).join('')}</div>`;
  const head=`<div class="top"><div class="grow"><h1 style="font-size:30px">Comunidade</h1></div><button class="ibtn" data-act="searchPeople" aria-label="Buscar pessoas">${I.search()}</button></div>`;
  if(sub==='feed'){ const L=S.likes; const posts=[
      ...S.posts.map((p,i)=>`<article class="card post"><div class="row">${ini(S.profile.name||'Você')}<div style="flex:1"><b class="t15">Você</b><div class="t11 muted">${esc(p.where)} · agora</div></div></div>${p.text?`<p style="margin-top:10px">${esc(p.text)}</p>`:''}${p.ach?`<div class="ach">${img('trofeu.png')}<div><b style="font-size:20px;font-weight:800">Treino concluído</b><div style="color:#E4DCFF">${esc(todayTitle())}</div></div></div>`:''}${p.ph?`<div class="media"><img src="${p.ph}" alt=""></div>`:''}<div class="acts"><button>${'<span class="flex">💪</span>'} 0</button></div></article>`),
      `<article class="card post"><div class="row">${ini('Luna')}<div style="flex:1"><b class="t15">Luna</b><div class="t11 muted">Comunidade Corrida · 2 h</div></div><span class="muted">•••</span></div><p style="margin-top:10px">4 semanas sem falhar nenhum treino! Bora pra 5 🔥</p><div class="ach">${img('trofeu.png')}<div><b style="font-size:22px;font-weight:800">4 semanas</b><div style="color:#E4DCFF">seguidas</div><span class="pill" style="background:rgba(255,255,255,.18);color:#fff;margin-top:6px">Conquista desbloqueada</span></div></div>${acts('p1',32,8)}</article>`,
      `<article class="card post"><div class="row">${ini('Iara')}<div style="flex:1"><b class="t15">Iara</b><div class="t11 muted">Comunidade CrossFit · 5 h</div></div><span class="muted">•••</span></div><p style="margin-top:10px">Aula de hoje com a turma. Quem vem amanhã?</p><div class="media">${img('crossfit.jpg')}</div>${acts('p2',32,8)}</article>`,
      `<article class="card post"><div class="row">${ini('Lucas')}<div style="flex:1"><b class="t15">Lucas</b><div class="t11 muted">Comunidade Corrida · ontem</div></div><span class="muted">•••</span></div><p style="margin-top:10px">5 km antes do trabalho. Começar o dia assim muda tudo.</p><div class="media">${img('corrida.jpg')}</div>${acts('p3',21,4)}</article>`];
    return `${status}<div class="body with-tabs">${head}${seg}<div class="stories"><button class="story" data-act="newPost"><span class="new">${I.plus('#fff',22)}</span>Você</button>${['Luna','Iara','Lucas'].map(n=>`<button class="story" data-act="story" data-n="${n}">${ini(n,58)}${n}</button>`).join('')}</div>${posts.join('')}</div>`; }
  if(sub==='chat'){ const C=S.chats,U=S.unread; const last=k=>{const m=C[k].at(-1);return m[0]==='me'?`Você: ${m[1]}`:m[1]==='@treino'?`${m[0]} mandou um treino`:k.includes(' ')?`${m[0]}: ${m[1]}`:m[1]};
    const row=(k,faces,time)=>`<button class="chatrow" data-act="openChat" data-k="${esc(k)}"><span class="faces">${faces.map(f=>ini(f,faces.length>1?32:44)).join('')}</span><div style="flex:1"><b class="t15">${esc(k)}</b><div class="t12 ${U[k]?'soft':'muted'}">${esc(last(k))}</div></div><div style="text-align:right"><div class="t11 ${U[k]?'acc':'muted'}" style="font-weight:700">${time}</div>${U[k]?`<span class="badge" style="margin-top:4px;margin-left:auto">${U[k]}</span>`:''}</div></button>`;
    return `${status}<div class="body with-tabs">${head}${seg}<div class="label" style="margin-top:4px">Seus grupos <span style="text-transform:none;font-weight:600;color:var(--dim)">· fechados, só entra quem você convidar</span></div>${row('Treino da manhã',['Luna','Iara','Lucas'],'21:40')}${row('Pernas de quinta',['Lucas','Iara'],'18:02')}<div class="label">Conversas</div>${row('Luna',['Luna'],'20:15')}${row('Iara',['Iara'],'ontem')}${row('Lucas',['Lucas'],'ontem')}<button class="btn" style="margin-top:10px" data-act="newGroup">${I.plus()} Novo grupo</button></div>`; }
  const spots=Object.entries(COMMS).filter(([,c])=>c.spot).map(([n,c])=>{const [x1,y1,x2,y2]=c.spot;return `<button style="position:absolute;left:${x1/11.52}%;top:${y1/20.48}%;width:${(x2-x1)/11.52}%;height:${(y2-y1)/20.48}%" data-act="comm" data-n="${n}" aria-label="${n}"></button>`}).join('');
  return `${status}<div class="body with-tabs">${head}${seg}<div class="mapcomu" style="height:auto;aspect-ratio:390/486"><div class="mapscroll"><div class="mapcontent">${img('mapa-comunidades.jpg','draggable="false"')}${spots}</div></div><div class="mapfade" style="height:30px"></div></div>
  <div class="mapsheet" style="position:relative;bottom:auto;margin:-24px -16px 0"><div class="handle"></div><div class="row" style="margin-bottom:8px"><b class="t15" style="flex:1;font-size:16px">Suas comunidades</b><button class="t12 acc" style="font-weight:800" data-act="allComms">Ver todas</button></div>${S.joined.slice(0,2).map(n=>`<div class="row" style="background:var(--card3);border-radius:14px;padding:10px 12px;margin-bottom:6px">${img(COMMS[n].ic,'style="width:30px"')}<div style="flex:1"><b class="t13">${n}</b><div class="t11 muted">${COMMS[n].m} membros · ${COMMS[n].on} online</div></div><button class="btn sm sec" data-act="comm" data-n="${n}">Abrir</button></div>`).join('')||'<div class="empty" style="padding:14px">Toque num lugar do mapa para entrar numa comunidade.</div>'}</div></div>`; };
const acts=(id,base,com)=>{ const on=S.likes[id]; return `<div class="acts"><button class="${on?'on':''}" data-act="like" data-id="${id}" aria-pressed="${on}"><span class="flex">💪</span>${base+(on?1:0)}</button><button data-act="comments">${I.comment()}${com}</button><button data-act="share" aria-label="Compartilhar">${I.share()}</button></div>`; };
SCREENS.comunidades=()=>`${status}<div class="body with-tabs">${header('Todas as comunidades','Abertas: entre, acompanhe e saia quando quiser.')}<div class="label">Suas comunidades</div>${Object.entries(COMMS).filter(([n])=>S.joined.includes(n)).map(commRow).join('')||'<div class="empty">Você ainda não entrou em nenhuma.</div>'}<div class="label">Descobrir</div>${Object.entries(COMMS).filter(([n])=>!S.joined.includes(n)).map(commRow).join('')||'<div class="empty">Você já está em todas.</div>'}</div>`;
const commRow=([n,c])=>{const j=S.joined.includes(n);return `<div class="card row" style="margin-bottom:8px"><span class="ic">${img(c.ic)}</span><div style="flex:1"><b class="t15">${n}</b><div class="t12 muted">${c.m} membros · ${c.on} online</div></div><button class="btn sm ${j?'sec':''}" data-act="${j?'comm':'join'}" data-n="${n}">${j?'Abrir':'Entrar'}</button></div>`};
function commSheet(n){ const c=COMMS[n],j=S.joined.includes(n); const friends={Musculação:['Lucas'],Corrida:['Luna','Iara'],CrossFit:['Iara']}[n]||[];
  openSheet(`<div class="row" style="margin-top:14px">${img(c.ic,'style="width:44px"')}<div><h2>${n}</h2><p class="t12 muted">${c.m} membros · ${c.on} online agora</p></div></div>
  ${friends.length?`<div class="row" style="margin:14px 0"><span class="faces">${friends.map(f=>ini(f,32)).join('')}</span><span class="t13 soft">${friends.join(' e ')} ${friends.length>1?'estão':'está'} aqui</span></div>`:'<p class="t13 muted" style="margin:14px 0">Nenhum amigo aqui ainda.</p>'}
  <div class="field" style="margin-bottom:8px"><b class="t13">Fixado</b><div class="t12 muted">${n==='Corrida'?'Treino coletivo sábado 7h no parque':n==='CrossFit'?'WOD do dia: 21-15-9 thrusters e barra':'Desafio do mês: 12 treinos em dezembro'}</div></div>
  <button class="btn ${j?'sec':''}" data-act="${j?'leave':'join'}" data-n="${n}">${j?'Sair da comunidade':'Entrar na comunidade'}</button>`); }

SCREENS.conversa=p=>{ const k=p.k,M=S.chats[k]||[]; const group=k.includes(' ');
  const face={'Treino da manhã':['Luna','Iara','Lucas'],'Pernas de quinta':['Lucas','Iara']}[k]||[k];
  const bubbles=M.map(([who,t])=>who==='me'?`<div class="msg me"><div class="b">${esc(t)}</div></div>`:t==='@treino'?`<div class="msg">${ini(who,28)}<div class="b" style="width:250px"><div class="who" style="color:${FRIENDS[who]}">${who}</div><div class="row" style="background:#1A1631;border-radius:12px;padding:10px;margin:6px 0">${img('halter_v.png','style="width:32px"')}<div><b class="t13">Pernas e Glúteos</b><div class="t11 muted">50 min · 4 exercícios</div></div></div><button class="btn sm sec" style="width:100%" data-act="saveShared">Salvar nos meus treinos</button></div></div>`
   :`<div class="msg">${ini(who,28)}<div class="b">${group?`<div class="who" style="color:${FRIENDS[who]}">${who}</div>`:''}${esc(t)}</div></div>`).join('');
  return `${status}<div class="top" style="padding:6px 16px 10px;border-bottom:1px solid var(--line)"><button class="ibtn" data-act="back" aria-label="Voltar">${I.back()}</button><span class="faces">${face.map(f=>ini(f,32)).join('')}</span><div class="grow"><b class="t15">${esc(k)}</b><div class="t12 muted">${group?face.join(', ')+' e você':'online'}</div></div></div>
  <div class="body" id="chatbody" style="padding-bottom:100px"><div class="t11 muted" style="text-align:center;margin-top:10px">Hoje</div><div class="msgs">${bubbles}</div></div>
  <form class="composer" id="comp"><label class="ibtn" aria-label="Foto">${I.camera()}<input type="file" accept="image/*" hidden id="cph"></label><div class="in"><input id="cin" placeholder="Mensagem" autocomplete="off"></div><button class="ibtn" style="background:var(--accent)" aria-label="Enviar">${I.send()}</button></form>`; };
AFTER.comunidade=p=>{ const m0=document.querySelector('.mapcomu .mapscroll'); if(m0) m0.scrollTop=0; };
AFTER.conversa=p=>{ delete S.unread[p.k]; const b=document.getElementById('chatbody'); b.scrollTop=b.scrollHeight; const f=document.getElementById('comp'),i=document.getElementById('cin');
  f.addEventListener('submit',e=>{e.preventDefault(); const t=i.value.trim()||'💪'; S.chats[p.k].push(['me',t]); save(); render('none'); });
  document.getElementById('cph').addEventListener('change',()=>{ S.chats[p.k].push(['me','📷 Foto']); save(); render('none'); }); };

/* ============ ações ============ */
const A={
  back, closeSheet:()=>closeSheet(),
  tourEnd:()=>{S.tourDone=true;S.tourStep=0;tab('treino')},
  csub:(el)=>{route.p={sub:el.dataset.k};render('none')},
  like:(el)=>{S.likes[el.dataset.id]=!S.likes[el.dataset.id];save();const sc=document.querySelector('.body').scrollTop;render('none');document.querySelector('.body').scrollTop=sc},
  comments:()=>openSheet(`<h2 style="margin-top:14px">Comentários</h2><div style="margin:14px 0">${[['Iara','Que constância! Bora pra 5'],['Lucas','Inspirou, amanhã eu vou']].map(([n,t])=>`<div class="row" style="margin-bottom:10px">${ini(n,32)}<div class="t13"><b>${n}</b> <span class="soft">${t}</span></div></div>`).join('')}</div><form class="field row" data-demo><input placeholder="Escreva um comentário"><button class="t13 acc" style="font-weight:800" data-act="closeSheet">Enviar</button></form>`),
  share:()=>toast('Link copiado'),
  story:(el)=>openSheet(`<div class="row" style="margin-top:14px">${ini(el.dataset.n,44)}<div><b class="t15">${el.dataset.n}</b><div class="t12 muted">há 3 h</div></div></div><div class="media" style="border-radius:16px;overflow:hidden;margin-top:14px">${img(el.dataset.n==='Luna'?'corrida.jpg':el.dataset.n==='Iara'?'crossfit.jpg':'selfie.jpg','style="width:100%;display:block"')}</div><div class="acts" style="margin-top:10px"><button data-act="closeSheet"><span>💪</span> Reagir</button></div>`),
  newPost:(el)=>{ const pre=el?.dataset?.pre; openSheet(`<h2 style="margin-top:14px">Nova publicação</h2><p class="t12 muted" style="margin:2px 0 14px">Simulação local. Anexos ficam disponíveis até recarregar.</p>${pre?`<div class="ach" style="margin-top:0">${img('trofeu.png','style="width:52px"')}<div><b class="t15">Treino concluído</b><div style="color:#E4DCFF">${esc(todayTitle())}</div></div></div>`:''}<label class="dashed" style="height:90px;flex-direction:column;cursor:pointer" id="npb">${img('camera3d_v.png','style="width:32px"')}<span>Adicionar foto ou vídeo</span><input type="file" accept="image/*,video/*" hidden id="npf"></label><div class="field" style="margin-top:12px"><textarea id="npt" rows="3" placeholder="Escreva algo (opcional)" style="resize:none"></textarea></div><div class="label">Onde publicar</div><div class="chips" id="npw">${['Meu perfil',...S.joined].map((n,i)=>`<button class="chip ${i===0?'on':''}" data-act="npw" data-n="${n}">${n}</button>`).join('')}</div><button class="btn" style="margin-top:16px" data-act="publish" data-pre="${pre||''}">Publicar</button>`,
    sh=>sh.querySelector('#npf').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;sh.dataset.ph=URL.createObjectURL(f);sh.querySelector('#npb span').textContent='Foto adicionada ✓'})); },
  npw:(el)=>document.querySelectorAll('#npw .chip').forEach(c=>c.classList.toggle('on',c===el)),
  publish:el=>{
    const sh=document.querySelector('.sheet'),text=document.getElementById('npt').value.trim();
    const where=document.querySelector('#npw .on').dataset.n;
    if(!text && !sh.dataset.ph && !el.dataset.pre)return toast('Adicione um texto ou anexo.');
    const post={text,where:where==='Meu perfil'?'Seu perfil':'Comunidade '+where,ach:!!el.dataset.pre,ph:sh.dataset.ph||''};
    if(!persist({...S,posts:[post,...S.posts]}))return;
    closeSheet(true);
    if(route.s==='myPosts')render('none');
    else if(S.parts.comu){hist.length=0;route={s:'comunidade',p:{sub:'feed'}};render('fade');}
    toast('Publicação salva neste navegador.');
  },
  searchPeople:()=>openSheet(`<h2 style="margin-top:14px">Buscar pessoas</h2><label class="search" style="margin:14px 0">${I.search('#9C97C2')}<input placeholder="Nome ou @"></label>${['Luna','Iara','Lucas'].map(n=>`<div class="row" style="padding:8px 0">${ini(n,40)}<div style="flex:1"><b class="t13">${n}</b><div class="t11 muted">@${n.toLowerCase()}.treina</div></div><span class="pill" style="background:var(--card2);color:var(--muted)">Seguindo</span></div>`).join('')}`),
  openChat:(el)=>go('conversa',{k:el.dataset.k}),
  newGroup:()=>openSheet(`<h2 style="margin-top:14px">Novo grupo</h2><p class="t12 muted" style="margin:2px 0 14px">Fechado: só entra quem você convidar</p><div class="label">Nome</div><div class="field"><input id="gn" placeholder="Ex.: Corrida de sábado"></div><div class="label">Convidar</div>${['Luna','Iara','Lucas'].map(n=>`<label class="row" style="padding:8px 0">${ini(n,36)}<b class="t13" style="flex:1">${n}</b><input type="checkbox" style="width:22px;height:22px;accent-color:#7C5CFF" value="${n}" class="gm"></label>`).join('')}<button class="btn" style="margin-top:14px" data-act="mkGroup">Criar grupo</button>`),
  mkGroup:()=>{ const n=document.getElementById('gn').value.trim()||'Meu grupo'; if(S.chats[n]){toast('Já existe um grupo com esse nome');return} S.chats[n]=[['me','Grupo criado']]; save(); closeSheet(true); go('conversa',{k:n}); },
  saveShared:()=>toast('Pernas e Glúteos salvo em Treinos salvos'),
  comm:(el)=>commSheet(el.dataset.n), allComms:()=>go('comunidades'),
  join:(el)=>{ const n=el.dataset.n; if(!S.joined.includes(n)) S.joined.push(n); save(); closeSheet(true); render('none'); toast(`Você entrou em ${n}`); },
  leave:(el)=>{ S.joined=S.joined.filter(x=>x!==el.dataset.n); save(); closeSheet(); render('none'); toast('Você saiu da comunidade'); },
};
document.getElementById('phone').addEventListener('submit',e=>e.preventDefault());
document.getElementById('phone').addEventListener('click',e=>{ adopt(); const t=e.target.closest('[data-tab]'); if(t){tab(t.dataset.tab);return} const b=e.target.closest('[data-act]'); if(!b) return; const f=A[b.dataset.act]; if(f){ if(b.tagName==='LABEL') return; f(b,e); } });
const clean=x=>{ if(x&&typeof x.ph==='string'&&x.ph.startsWith('blob:')) x.ph=''; };
S.posts.forEach(clean);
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
cloud=mountCloud({read:()=>S,persist,idle,refresh,fresh:()=>prepare({}),sample:Agenda.clone(SAVED[0]),
  photosOf:state=>Nutrition.photos(state.nutri),wipe:resetApp});
mountTraining({SCREENS, AFTER, A, I, esc, fmt, header, go, tab, back, openSheet, closeSheet,
  toast, read:()=>S, persist, library:LIB, templates, resetApp, render, cloud});
// Links de e-mail trazem o código depois do #, que o navegador não envia ao servidor.
const mailed=/^#(senha|confirmar)=([\w-]+)$/.exec(location.hash);
if(mailed)history.replaceState(null,'',location.pathname+location.search);
if(mailed?.[1]==='senha')route={s:'novaSenha',p:{token:mailed[2]}};
// Sem os registros, o controle antigo faria a falta deles parecer uma exclusão.
if(stored===null)cloud.unlink();
render('fade');
cloud.start();
if(mailed?.[1]==='confirmar')A.confirmEmail(mailed[2]);
if('serviceWorker' in navigator && /^https?:$/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
// Com registros ilegíveis não dá para saber quais fotos estão em uso. Preservar todas.
if(!unreadable)Media.sweep(Nutrition.photos(S.nutri)).catch(()=>{});
}
