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
  bell:()=>sv('<path d="M6 16V11a6 6 0 1112 0v5l2 2H4z"/><path d="M10 21h4"/>',20,'#fff'),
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
const groupOf=n=>Object.keys(LIB).find(g=>LIB[g].some(e=>e[0]===n))||'Outro';
const equipOf=n=>{for(const g in LIB){const e=LIB[g].find(e=>e[0]===n);if(e)return e[1]}return 'livre'};
const ex=(n,sets,reps,kg)=>({n,sets,reps,kg,eq:equipOf(n)});
const WEEK=[
  {d:'Seg',full:'Segunda, 14',st:'feito',t:'Costas e Bíceps',min:52,x:418,y:1718,ex:[ex('Puxada frontal',4,10,55),ex('Remada curvada',4,10,40),ex('Remada baixa',3,12,45),ex('Rosca direta',3,12,14),ex('Rosca martelo',3,12,12)]},
  {d:'Ter',full:'Terça, 15',st:'feito',t:'Pernas',min:61,x:673,y:1493,ex:[ex('Agachamento livre',4,8,80),ex('Leg press',4,12,160),ex('Cadeira extensora',3,12,45),ex('Mesa flexora',3,12,35)]},
  {d:'Qua',full:'Quarta, 16',st:'faltou',t:'Braços',min:40,x:420,y:1258,ex:[ex('Rosca direta',3,12,14),ex('Rosca martelo',3,10,12),ex('Tríceps corda',3,12,25),ex('Tríceps francês',3,10,14)]},
  {d:'Qui',full:'Quinta, 17',st:'feito',t:'Ombros',min:44,x:708,y:1033,ex:[ex('Desenvolvimento',4,10,18),ex('Elevação lateral',3,15,8),ex('Elevação frontal',3,12,8),ex('Crucifixo inverso',3,12,6)]},
  {d:'Sex',full:'Hoje',st:'hoje',t:'Peito e Tríceps',min:45,x:430,y:800,ex:null},
  {d:'Sáb',full:'Sábado, 19',st:'plano',t:'Pernas e Glúteos',min:50,x:715,y:580,ex:[ex('Agachamento livre',3,10,70),ex('Stiff',4,10,40),ex('Elevação pélvica',4,12,60),ex('Afundo',3,12,12)]},
  {d:'Dom',full:'Domingo, 20',st:'descanso',t:'Descanso',min:0,x:418,y:355,ex:[]},
];
const SAVED=[
  {t:'Peito e Tríceps',when:'Usado ontem',tags:['Peito','Tríceps'],ic:'halter_v'},
  {t:'Pernas e Glúteos',when:'Usado há 3 dias',tags:['Pernas','Glúteos'],ic:'halter_v',from:5},
  {t:'Costas e Bíceps',when:'Usado há 4 dias',tags:['Costas','Bíceps'],ic:'halter_v',from:0},
  {t:'Ombros',when:'Usado há 1 semana',tags:['Ombros'],ic:'halter_v',from:3},
  {t:'Full body iniciante',when:'Salvo de @luna.treina',tags:['Corpo todo'],ic:'estrela'},
];
const FRIENDS={Luna:'#C45C9A',Iara:'#C98A2E',Lucas:'#2E9C88',Rafa:'#5B4BC4'};
const ini=(n,s=38)=>`<span class="ini" style="width:${s}px;height:${s}px;font-size:${Math.round(s*.4)}px;background:${FRIENDS[n]||'#5B4BC4'}">${esc(n[0])}</span>`;
const COMMS={CrossFit:{m:'1,2 mil',on:8,ic:'fogo.png',spot:[60,230,470,480]},'Musculação':{m:'3,4 mil',on:12,ic:'halter_v.png',spot:[520,450,1150,950]},Corrida:{m:'2,1 mil',on:5,ic:'relogio.png',spot:[0,1020,620,1480]},'Yoga e Funcional':{m:'980',on:3,ic:'estrela.png',spot:[580,1290,1150,1700]},Calistenia:{m:'640',on:2,ic:'grupo_v.png'}};
const PHASES=[['Bulking','Ganhar massa'],['Cutting','Perder gordura'],['Manutenção','Manter o peso'],['Recomposição','Perder gordura e ganhar massa'],['Low carb','Menos carboidrato'],['Vegetariana','Sem carne'],['Vegana','Sem nenhum alimento animal']];
const DRINKS=[['Água','gota.png'],['Café','cafe.png'],['Refri','refri.png'],['Shake','shake.png'],['Chá','cha.png'],['Outra','']];
const MEALTYPES=['Café da manhã','Almoço','Lanche','Jantar'];

/* ============ estado ============ */
const SCALE=1;
const KEY='neofit-v1';
const fresh=()=>({
  tourDone:false,tourStep:0,
  parts:{series:true,nutri:true,comu:true,dicas:true},privacy:'Público',
  sessions:[],
  today:[ex('Supino reto',4,10,40),ex('Supino inclinado',3,10,22),ex('Crucifixo',3,12,12),ex('Tríceps pulley',4,12,25),ex('Tríceps testa',3,10,20)],
  sabExtra:null,seen:{montar:false},
  run:null,
  nutri:{phase:'Bulking',custom:null,day:4,water:{4:5},waterGoal:8,meals:{4:[{type:'Café da manhã',desc:'Ovos, pão integral e banana',kcal:420,prot:28,carb:52,fat:14,time:'08:10',ph:'prato.jpg'},{type:'Almoço',desc:'Arroz, feijão, frango e salada',kcal:780,prot:52,carb:96,fat:18,time:'12:40',ph:'prato.jpg'}]},lanchePrompt:true},
  likes:{p1:false,p2:false,p3:false},joined:['Musculação','Corrida'],
  chats:{'Treino da manhã':[['Luna','Bora 6h amanhã?'],['Iara','Tô dentro. Vou fazer pernas.'],['Lucas','@treino'],['me','Fechado, chego 5h50.']],Luna:[['Luna','Valeu pela dica do supino!']],Iara:[['me','💪']],Lucas:[['Lucas','Olha esse treino de pernas']],'Pernas de quinta':[['Lucas','Mandei o treino no grupo']]},
  unread:{'Treino da manhã':3,Luna:1},
  posts:[],
});
let S;
let unreadable = false;
try {
  const stored = JSON.parse(localStorage.getItem(KEY) || '{}');
  S = Workout.restore({...fresh(),...stored}, Date.now());
} catch {
  unreadable = true;
  S = fresh();
}
function persist(next) {
  try {
    if (unreadable) throw new Error();
    localStorage.setItem(KEY, JSON.stringify(next));
    S = next;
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
const TABROOT={treino:'treino',montar:'treino',adicionar:'treino',ativo:null,descanso:null,nutricao:'nutricao',comunidade:'comunidade',conversa:null,comunidades:'comunidade',perfil:'perfil',config:'perfil',tour:null};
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
  document.querySelectorAll('.coach').forEach(c=>c.remove());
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
const day=d=>WEEK.find(w=>w.d===d);
const todayEx=()=>S.today;

const SCREENS={};const AFTER={};

/* ---------- Montar treino ---------- */
SCREENS.montar=()=>{ const t=todayEx();
  return `${status}<div class="body with-tabs" id="mbody">${header('Montar treino','Treino de hoje · sugerido para você')}
  <div class="card row"><span class="ic" style="width:56px;height:56px">${img('halter_v.png')}</span><div><b style="font-size:17px;font-weight:800">${esc(day('Sex').t)}</b><div class="t12 soft row" style="gap:6px;margin-top:2px">${I.clock()} 45 min ${I.bars()} <span id="cnt">${t.length}</span> exercícios</div><div class="chips" style="gap:6px;margin-top:6px"><span class="tag">Peito</span><span class="tag">Tríceps</span></div></div></div>
  <div style="margin:20px 4px 10px"><b class="t15" style="font-size:16px">Exercícios</b><div class="t12 muted">Segure ≡ e arraste para reordenar</div></div>
  <div class="list" id="list">${t.length?'':'<div class="empty">Nenhum exercício ainda. Adicione o primeiro.</div>'}</div>
  <button class="dashed" style="margin-top:14px" data-act="goAdd">${I.plus('#C9BEFF')}Adicionar exercício</button>
  <button class="link" data-act="ownEx">Não achou o seu? Crie um exercício próprio</button>
  <button class="btn" data-act="saveWorkout">Salvar treino</button></div>`; };
AFTER.montar=()=>{ buildList(); if(S.parts.dicas&&!S.seen.montar&&todayEx().length) setTimeout(()=>coach('#list .ex','Segure o ≡ do exercício destacado e arraste para mudar a ordem.',[['Entendi',true,()=>{S.seen.montar=true;save()}]]),500); };
function buildList(){ const list=document.getElementById('list'); if(!list||!todayEx().length) return; const STEP=66;
  let order=todayEx().map((_,i)=>i); const data=todayEx().slice(); const rows=[];
  list.innerHTML='';
  data.forEach((e,i)=>{ const el=document.createElement('div'); el.className='ex'; el.innerHTML=`<div class="grip">${I.grip()}</div><span class="num"></span><div style="flex:1"><b class="t15">${esc(e.n)}</b><div class="t11 muted" style="font-weight:600">${e.sets} × ${e.reps} · ${esc(e.eq)}</div></div><button class="trash" aria-label="Remover">${I.trash()}</button>`; list.appendChild(el); rows[i]=el; attach(el,i);
    el.querySelector('.trash').addEventListener('click',ev=>{ev.stopPropagation(); order=order.filter(x=>x!==i); el.style.opacity=0; setTimeout(()=>{el.style.display='none';commit();layout()},180); toast(`${e.n} removido`);}); });
  function layout(skip){ list.style.height=Math.max(0,order.length*STEP-10)+'px'; order.forEach((id,p)=>{ rows[id].querySelector('.num').textContent=p+1; if(id!==skip) rows[id].style.transform=`translateY(${p*STEP}px)`; }); const c=document.getElementById('cnt'); if(c) c.textContent=order.length; }
  function commit(){ S.today=order.map(i=>data[i]); save(); }
  function attach(el,id){ let y0=0,p0=0,drag=false,tm=null,pid=null,ly=0; const scroller=document.getElementById('mbody'), grip=el.querySelector('.grip');
    const move=y=>{ const base=p0*STEP+(y-y0)/SCALE; el.style.transform=`translateY(${base}px) rotate(-2.5deg) scale(1.02)`; const tgt=Math.max(0,Math.min(order.length-1,Math.round(base/STEP))); const cur=order.indexOf(id); if(tgt!==cur){order.splice(cur,1);order.splice(tgt,0,id);layout(id)} const r=scroller.getBoundingClientRect(); if(y>r.bottom-110*SCALE){scroller.scrollTop+=6;y0-=6*SCALE} else if(y<r.top+60*SCALE){scroller.scrollTop-=6;y0+=6*SCALE} };
    const begin=()=>{ drag=true; el.classList.add('drag'); navigator.vibrate&&navigator.vibrate(10); move(ly); };
    const end=()=>{ clearTimeout(tm); pid=null; el.classList.remove('pressed'); if(drag){drag=false;el.classList.remove('drag');layout();commit()} };
    el.addEventListener('pointerdown',e=>{ if(e.target.closest('.trash')) return; pid=e.pointerId; y0=ly=e.clientY; p0=order.indexOf(id); el.classList.add('pressed'); el.setPointerCapture(pid); tm=setTimeout(begin,grip.contains(e.target)?0:260); });
    el.addEventListener('pointermove',e=>{ if(e.pointerId!==pid) return; ly=e.clientY; if(!drag){ if(Math.abs(e.clientY-y0)>8){ const d=(e.clientY-y0)/SCALE; end(); scroller.scrollTop-=d; } return } e.preventDefault(); move(e.clientY); },{passive:false});
    el.addEventListener('pointerup',end); el.addEventListener('pointercancel',end); }
  layout(); }

/* coachmark */
function coach(sel,text,btns){ const t=document.querySelector(sel); if(!t) return; const sc=t.closest('.body'); if(sc){ const tb=t.getBoundingClientRect(),bb=sc.getBoundingClientRect(); const want=(tb.top-bb.top)/SCALE+sc.scrollTop-170; sc.scrollTop=Math.max(0,want); }
  const ph=document.getElementById('phone').getBoundingClientRect(), r0=t.getBoundingClientRect(); const r={width:r0.width/SCALE,height:r0.height/SCALE}; const top=(r0.top-ph.top)/SCALE, left=(r0.left-ph.left)/SCALE; const below=top+r.height+16+130<document.getElementById('phone').clientHeight-96;
  const el=document.createElement('div'); el.className='coach'; el.innerHTML=`<div class="hole" style="left:${left-6}px;top:${top-6}px;width:${r.width+12}px;height:${r.height+12}px"></div><div class="tip ${below?'':'up'}" style="${below?`top:${top+r.height+16}px`:`bottom:${document.getElementById('phone').clientHeight-top+16}px`}"><p>${text}</p><div class="row" style="gap:8px">${btns.map((b,i)=>`<button class="btn sm ${b[1]?'':'sec'}" data-i="${i}">${b[0]}</button>`).join('')}</div></div>`;
  document.getElementById('phone').appendChild(el); const kill=()=>{el.remove()}; el.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{kill();btns[+b.dataset.i][2]&&btns[+b.dataset.i][2]()}); setTimeout(()=>{ if(el.isConnected) kill() },9000); }

/* ---------- Adicionar exercício ---------- */
let addSel=[],addGroup='Peito',addQ='';
SCREENS.adicionar=()=>{ const inT=new Set(todayEx().map(e=>e.n)); const groups=['Todos',...Object.keys(LIB)];
  const items=(addGroup==='Todos'?Object.values(LIB).flat():LIB[addGroup]).filter(e=>e[0].toLowerCase().includes(addQ.toLowerCase()));
  return `${status}<div class="body with-tabs" style="padding-bottom:180px">${header('Adicionar exercício','Biblioteca NeoFit · 120 exercícios')}
  <label class="search">${I.search('#9C97C2')}<input id="q" placeholder="Buscar exercício" value="${esc(addQ)}"></label>
  <div class="chips" style="margin:12px 0;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none">${groups.map(g=>`<button class="chip ${g===addGroup?'on':''}" data-act="grp" data-g="${g}">${g}</button>`).join('')}</div>
  <div id="libl">${items.map(([n,eq])=>{ const has=inT.has(n),on=addSel.includes(n); return `<div class="lib"><div class="grow"><b class="t13">${esc(n)}</b><div class="t11 muted">${groupOf(n)} · ${eq}</div></div>${has?'<span class="pill" style="background:var(--card2);color:var(--muted)">Já no treino</span>':`<button class="addc ${on?'on':''}" data-act="pick" data-n="${esc(n)}" aria-label="Adicionar ${esc(n)}">${on?I.check():I.plus('#fff',14)}</button>`}</div>`}).join('')||'<div class="empty">Nada encontrado. Que tal criar o seu?</div>'}</div>
  <button class="card row" style="width:100%;text-align:left;margin-top:6px" data-act="ownEx">${I.pencil()}<div><b class="t13">Não achou? Crie o seu</b><div class="t11 muted">Só o nome e o grupo muscular. Ele entra no seu histórico como qualquer outro.</div></div></button></div>
  <div class="sticky"><button class="btn" data-act="addPicked" ${addSel.length?'':'style="opacity:.5"'}>${addSel.length?`Adicionar ${addSel.length} exercício${addSel.length>1?'s':''}`:'Escolha exercícios'}</button></div>`; };
AFTER.adicionar=()=>{ const q=document.getElementById('q'); q.addEventListener('input',()=>{ addQ=q.value; const pos=q.selectionStart; render('none'); const n=document.getElementById('q'); n.focus(); n.setSelectionRange(pos,pos); }); };

/* ---------- Nutrição ---------- */
const DAYS=[['Seg',14],['Ter',15],['Qua',16],['Qui',17],['Sex',18],['Sáb',19],['Dom',20]];
SCREENS.nutricao=()=>{ const N=S.nutri,d=N.day,meals=N.meals[d]||[],w=N.water[d]||0,goal=N.custom?.water||N.waterGoal;
  const sum=k=>meals.reduce((a,m)=>a+(+m[k]||0),0); const has=k=>meals.some(m=>m[k]!==''&&m[k]!=null);
  const byType=MEALTYPES.map(t=>[t,meals.find(m=>m.type===t)]); const extra=meals.filter(m=>!MEALTYPES.includes(m.type));
  return `${status}<div class="body with-tabs">
  <div class="top"><div class="grow"><h1 style="font-size:30px">Nutrição</h1><p class="soft" style="font-size:13px">Seu caderno de alimentação</p></div><button class="chip on" data-act="phase" style="height:36px">Fase: ${esc(N.custom&&N.phase==='custom'?N.custom.name:N.phase)} ▾</button></div>
  <div class="days">${DAYS.map(([a,n],i)=>`<button class="${i===d?'on':''}" data-act="nday" data-i="${i}">${a}<b>${n}</b></button>`).join('')}</div>
  <div class="card"><div class="t13 soft">${d===4?'Hoje você anotou':'Você anotou'}</div><div style="display:grid;grid-template-columns:1.3fr 1fr 1fr;margin-top:6px">${[['kcal','Calorias','kcal'],['prot','Proteína','g'],['carb','Carbo','g']].map(([k,l,u])=>`<div><b style="font-size:24px;font-weight:800">${has(k)?fmt(sum(k)):'—'}</b> <span class="acc t12" style="font-weight:700">${u}</span><div class="t12 soft">${l}</div></div>`).join('')}</div>
  ${N.custom&&N.phase==='custom'&&N.custom.kcal?`<div class="t11 acc" style="margin-top:6px;font-weight:700">Sua meta: ${fmt(N.custom.kcal)} kcal${N.custom.prot?` · ${N.custom.prot} g proteína`:''}</div>`:''}<div class="t11 muted" style="margin-top:6px">Você preenche só o que usa. O app não calcula nada por você.</div></div>
  <button class="card" style="width:100%;text-align:left;margin-top:12px" data-act="drink" id="hidra"><div class="row">${img('gota.png','style="width:28px"')}<div style="flex:1"><b class="t15">Hidratação</b><div class="t12 soft">${w} de ${goal} copos</div></div>${I.plus('#C9BEFF')}</div><div class="cups">${Array.from({length:goal},(_,i)=>`<i class="${i<w?'on':''}"></i>`).join('')}</div></button>
  <div style="margin:18px 4px 10px"><b style="font-size:18px;font-weight:800">Refeições</b></div>
  ${[...byType,...extra.map(m=>[m.type,m])].map(([t,m])=>m?`<button class="meal" data-act="meal" data-t="${esc(t)}"><span class="ph">${m.ph?`<img src="${m.ph.startsWith('blob:')?m.ph:'img/'+m.ph}" alt="">`:img('refeicao3d.png','style="width:26px;height:26px"')}</span><div style="flex:1"><b class="t15">${esc(t)}</b><div class="t12 soft">${m.kcal?`${fmt(m.kcal)} kcal`:''}${m.kcal&&m.prot?' · ':''}${m.prot?`${m.prot} g prot`:''}${!m.kcal&&!m.prot?esc(m.desc||'Anotado'):''}</div></div><span class="t12 muted">${esc(m.time||'')}</span></button>`
   :`<button class="meal" data-act="meal" data-t="${esc(t)}" id="m-${t.replace(/\W/g,'')}"><span class="ph vazio">${img('camera3d_v.png')}</span><div style="flex:1"><b class="t15">${esc(t)}</b><div class="t12 muted">Toque para anotar ou mandar foto</div></div>${I.plus('#C9BEFF')}</button>`).join('')}
  <button class="link" data-act="meal" data-t="Outra">+ Outra refeição</button></div>`; };
AFTER.nutricao=()=>{ const N=S.nutri; if(S.parts.dicas&&N.lanchePrompt&&N.day===4&&!(N.meals[4]||[]).some(m=>m.type==='Lanche')) setTimeout(()=>{ if(route.s==='nutricao') coach('#m-Lanche','Ainda falta o lanche. Quer anotar agora? Leva 10 segundos.',[['Anotar',true,()=>mealSheet('Lanche')],['Agora não',false,()=>{N.lanchePrompt=false;save()}]]) },700); };

function phaseSheet(){ const N=S.nutri; openSheet(`<h2 style="margin-top:14px">Fase da dieta</h2><p class="t12 muted" style="margin:2px 0 14px">Muda só o rótulo e as metas que você definir</p>
  ${PHASES.map(([n,d])=>`<button class="opt ${N.phase===n?'on':''}" data-act="setPhase" data-n="${n}"><div><b class="t13">${n}</b><div class="t11 muted">${d}</div></div><span class="radio">${N.phase===n?I.check('#fff',12):''}</span></button>`).join('')}
  ${N.custom?`<button class="opt ${N.phase==='custom'?'on':''}" data-act="setPhase" data-n="custom"><div><b class="t13">${esc(N.custom.name)}</b><div class="t11 muted">Sua dieta personalizada</div></div><span class="radio">${N.phase==='custom'?I.check('#fff',12):''}</span></button>`:''}
  <button class="opt" style="border:1.5px dashed rgba(169,155,255,.7);background:var(--card)" data-act="customDiet"><span class="ic" style="width:32px;height:32px;border-radius:10px;background:var(--accent)">${I.plus('#fff',14)}</span><div><b class="t13">${N.custom?'Editar dieta personalizada':'Dieta personalizada'}</b><div class="t11 acc">Crie com seu nome e suas metas</div></div></button>`); }
function customSheet(){ const c=S.nutri.custom||{}; openSheet(`<h2 style="margin-top:14px">Dieta personalizada</h2><p class="t12 muted" style="margin:2px 0 14px">Tudo opcional. Use como lembrete das suas metas.</p>
  <div class="label">Nome da dieta</div><div class="field"><input id="cn" placeholder="Ex.: Pré-campeonato, Dieta da nutri" value="${esc(c.name||'')}"></div>
  <div class="label">Metas diárias (opcional)</div><div class="grid4">${[['kcal','Calorias','kcal'],['prot','Proteína','g'],['carb','Carbo','g'],['fat','Gordura','g']].map(([k,l,u])=>`<label class="vbox"><span>${l} (${u})</span><input id="c-${k}" inputmode="numeric" placeholder="—" value="${esc(c[k]||'')}"></label>`).join('')}</div>
  <div class="label">Água por dia</div><div class="field row"><input id="c-water" inputmode="numeric" placeholder="Ex.: 8" value="${esc(c.water||'')}"><span class="t12 muted">copos</span></div>
  <div class="label">Observações</div><div class="field"><input id="c-obs" placeholder="Ex.: sem lactose, 5 refeições por dia" value="${esc(c.obs||'')}"></div>
  <button class="link" data-act="phase" style="text-align:left;padding-left:4px">‹ Voltar para as fases</button><button class="btn" data-act="saveCustom">${S.nutri.custom?'Salvar dieta':'Criar dieta'}</button>`); }
let drinkSel={t:'Água',ml:250,n:1};
function drinkSheet(){ const d=drinkSel; openSheet(`<h2 style="margin-top:14px">Adicionar bebida</h2><p class="t12 muted" style="margin:2px 0 14px">Conta para a hidratação de hoje</p>
  <div class="label">O que você bebeu?</div><div class="drinks">${DRINKS.map(([n,f])=>`<button class="${d.t===n?'on':''}" data-act="dType" data-n="${n}">${f?img(f):I.plus('#C9BEFF',22)}${n}</button>`).join('')}</div>
  <div class="label">Quantidade</div><div class="chips">${[200,250,500,1000].map(m=>`<button class="chip ${d.ml===m?'on':''}" data-act="dMl" data-v="${m}">${m<1000?m+' ml':'1 L'}</button>`).join('')}</div>
  <div class="card stepper" style="margin:14px 0"><button data-act="dN" data-v="-1" style="width:44px;height:44px;border-radius:12px">−</button><div class="v"><b style="font-size:22px">${d.n} ${d.n>1?'copos':'copo'}</b><span class="t11 muted">${fmt(d.n*d.ml)} ml</span></div><button class="plus" data-act="dN" data-v="1" style="width:44px;height:44px;border-radius:12px">+</button></div>
  <button class="btn" data-act="addDrink">Adicionar</button>`); }
let mealDraft=null;
function mealSheet(type){ const d=S.nutri.day,cur=(S.nutri.meals[d]||[]).find(m=>m.type===type);
  const now=new Date(); mealDraft=cur?{...cur}:{type,desc:'',kcal:'',prot:'',carb:'',fat:'',time:`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`,ph:''};
  const m=mealDraft; openSheet(`<h2 style="margin-top:14px">${cur?'Editar refeição':'Lançar refeição'}</h2><p class="t12 muted" style="margin:2px 0 14px">Anote do seu jeito: foto, texto ou os dois</p>
  <div class="label">Refeição</div><div class="chips" id="mtypes">${[...MEALTYPES,'Outra'].map(t=>`<button class="chip ${m.type===t?'on':''}" data-act="mType" data-t="${t}">${t}</button>`).join('')}</div>
  <label class="dashed" style="height:100px;margin-top:14px;flex-direction:column;gap:6px;cursor:pointer;overflow:hidden;position:relative" id="phbox">${m.ph?`<img src="${m.ph.startsWith('blob:')?m.ph:'img/'+m.ph}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.6">`:''}${img('camera3d_v.png','style="width:36px;position:relative"')}<span style="position:relative">${m.ph?'Trocar foto':'Tirar ou escolher foto'}</span><input type="file" accept="image/*" id="mph" hidden></label>
  <div class="label">O que você comeu?</div><div class="field"><input id="mdesc" placeholder="Ex.: iogurte com granola e banana" value="${esc(m.desc)}"></div>
  <div class="label">Valores (opcional)</div><div class="grid4">${[['kcal','Calorias'],['prot','Proteína (g)'],['carb','Carbo (g)'],['fat','Gordura (g)']].map(([k,l])=>`<label class="vbox"><span>${l}</span><input id="m-${k}" inputmode="numeric" placeholder="—" value="${esc(m[k]??'')}"></label>`).join('')}</div>
  <p class="t11 muted" style="margin:8px 4px">O app não calcula nada: preencha só o que quiser.</p>
  <div class="field row"><b class="t13" style="flex:1">Horário</b><input id="mtime" type="time" value="${esc(m.time)}" style="width:auto;text-align:right;font-weight:800"></div>
  <div class="row" style="margin-top:16px">${cur?'<button class="btn sec" style="width:110px" data-act="delMeal">Apagar</button>':''}<button class="btn" data-act="saveMeal">Salvar refeição</button></div>`,
  sh=>{ sh.querySelector('#mph').addEventListener('change',e=>{ const f=e.target.files[0]; if(!f) return; mealDraft.ph=URL.createObjectURL(f); const box=sh.querySelector('#phbox'); box.querySelector('img:not([src*="camera"])')?.remove(); box.insertAdjacentHTML('afterbegin',`<img src="${mealDraft.ph}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.6">`); box.querySelector('span').textContent='Trocar foto'; }); }); }
function readMeal(){ const q=id=>document.getElementById(id)?.value??''; Object.assign(mealDraft,{desc:q('mdesc'),kcal:q('m-kcal'),prot:q('m-prot'),carb:q('m-carb'),fat:q('m-fat'),time:q('mtime')}); }

/* ---------- Comunidade ---------- */
SCREENS.comunidade=p=>{ const sub=p.sub||'feed';
  const seg=`<div class="seg">${[['feed','Feed'],['chat','Chat'],['comunidades','Comunidades']].map(([k,l])=>`<button class="${sub===k?'on':''}" data-act="csub" data-k="${k}">${l}</button>`).join('')}</div>`;
  const head=`<div class="top"><div class="grow"><h1 style="font-size:30px">Comunidade</h1></div><button class="ibtn" data-act="searchPeople" aria-label="Buscar pessoas">${I.search()}</button></div>`;
  if(sub==='feed'){ const L=S.likes; const posts=[
      ...S.posts.map((p,i)=>`<article class="card post"><div class="row">${ini('Rafa')}<div style="flex:1"><b class="t15">Você</b><div class="t11 muted">${esc(p.where)} · agora</div></div></div>${p.text?`<p style="margin-top:10px">${esc(p.text)}</p>`:''}${p.ach?`<div class="ach">${img('trofeu.png')}<div><b style="font-size:20px;font-weight:800">Treino concluído</b><div style="color:#E4DCFF">${esc(day('Sex').t)}</div></div></div>`:''}${p.ph?`<div class="media"><img src="${p.ph}" alt=""></div>`:''}<div class="acts"><button>${'<span class="flex">💪</span>'} 0</button></div></article>`),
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

/* ---------- Perfil ---------- */
SCREENS.perfil=p=>{ const sub=p.sub||'posts';
  const grid=sub==='posts'?`<div class="grid3">${S.posts.filter(x=>x.ph).map(x=>`<div class="tile"><img src="${x.ph}" alt=""></div>`).join('')}<div class="tile">${img('selfie.jpg')}</div><div class="tile trophy">${img('trofeu.png')}4 semanas</div><div class="tile">${img('crossfit.jpg')}</div><div class="tile">${img('prato.jpg')}</div><div class="tile">${img('corrida.jpg')}</div><div class="tile">${img('selfie.jpg','style="object-position:30% 20%"')}</div></div>`
   :`${SAVED.map((s,i)=>`<div class="card row" style="margin-bottom:8px"><span class="ic">${img(s.ic+'.png')}</span><div style="flex:1"><b class="t15">${s.t}</b><div class="t11 muted">${(s.from!=null?WEEK[s.from].ex.length:5)} exercícios · ${s.from!=null?WEEK[s.from].min:45} min</div><div class="chips" style="gap:4px;margin-top:5px">${s.tags.map(t=>`<span class="tag">${t}</span>`).join('')}<span class="t11 muted" style="align-self:center">${s.when}</span></div></div><button class="btn sm" data-act="useSaved" data-i="${i}">Usar</button></div>`).join('')}<button class="dashed" data-act="goMontar">${I.plus('#C9BEFF')} Criar novo treino</button>`;
  return `${status}<div class="body with-tabs"><div class="top"><div class="grow"><h1 style="font-size:30px">Perfil</h1></div><button class="ibtn" data-act="config" aria-label="Configurações">${I.gear()}</button></div>
  <div class="avatar" style="width:96px;height:96px;font-size:40px;border:4px solid var(--accent)">R<span class="lv" style="width:30px;height:30px;font-size:12px">12</span></div>
  <h1 style="font-size:28px;margin-top:12px">Rafa</h1><p class="t13 muted">@rafa.treina · Nível 12</p>
  <div class="chips" style="gap:6px;margin:10px 0">${['Musculação','Força','Saúde'].map(t=>`<span class="chip" style="height:28px;font-size:12px">${t}</span>`).join('')}</div>
  <p class="soft" style="font-size:14px">Treino 4x por semana. Foco em força e em não pular o dia de perna.</p>
  <button class="nf-entry" style="width:100%" data-act="history"><span>Histórico de treinos<small>Neste dispositivo</small></span>${S.sessions.filter(s=>!s.partial).length} concluídos ${I.chev()}</button>
  <div class="row" style="margin:18px 4px 10px"><b class="t15" style="flex:1;font-size:17px">Conquistas</b><span class="t12 acc" style="font-weight:800">Ver todas</span></div>
  <div class="conq"><div>${img('trofeu.png')}4 semanas</div><div>${img('fogo.png')}7 dias</div><div>${img('estrela.png')}Nível 12</div><div class="lock">${img('halter_v.png')}100 treinos</div></div>
  <div class="ptabs"><button class="${sub==='posts'?'on':''}" data-act="psub" data-k="posts">Posts</button><button class="${sub==='salvos'?'on':''}" data-act="psub" data-k="salvos">Treinos salvos</button></div>${grid}</div>`; };

SCREENS.config=()=>{ const P=S.parts; const row=(k,ic,t,s)=>`<button class="set" data-act="part" data-k="${k}"><span class="ic">${img(ic)}</span><div class="grow"><b class="t13">${t}</b><div class="t11 muted">${s}</div></div><span class="tog ${P[k]?'on':''}"></span></button>`;
  return `${status}<div class="body with-tabs">${header('Configurações','Você decide o que fica ligado')}
  <div class="label">Partes do app</div><div class="card" style="padding:4px 14px"><div class="set"><span class="ic">${img('halter_v.png')}</span><div class="grow"><b class="t13">Treino</b><div class="t11 muted">Treino do dia e montar treino</div></div><span class="pill" style="background:rgba(169,155,255,.18);color:var(--accent-3)">Sempre ativo</span></div>
  ${row('series','grafico.png','Registrar séries','Carga e repetições de cada série')}${row('nutri','refeicao3d.png','Nutrição','Refeições, água e fase')}${row('comu','grupo_v.png','Comunidade','Feed, chat e comunidades')}${row('dicas','sino.png','Dicas rápidas','Aparecem rápido e saem')}</div>
  <p class="t11 muted" style="margin:8px 4px">Desligar só esconde a parte. Seus dados continuam salvos.</p>
  <div class="label">Conta</div><div class="card" style="padding:4px 14px">
  <button class="set" data-act="reTour"><span class="ic">${img('relogio.png')}</span><b class="t13 grow">Rever o tour</b>${I.chev()}</button>
  <button class="set" data-act="bell"><span class="ic">${img('sino.png')}</span><b class="t13 grow">Notificações</b>${I.chev()}</button>
  <button class="set" data-act="privacy"><span class="ic">${img('grupo_v.png')}</span><b class="t13 grow">Privacidade do perfil</b><span class="pill" style="background:rgba(169,155,255,.18);color:var(--accent-3)">${S.privacy}</span></button>
  <button class="set" data-act="reset"><span class="ic">${I.x('#F4A6B8')}</span><b class="t13 grow" style="color:#F4A6B8">Recomeçar o protótipo</b></button></div>
  <p class="t11" style="text-align:center;color:var(--dim);margin-top:18px">NeoFit 1.0 · Ícones por <a href="https://icons8.com" style="color:inherit">Icons8</a></p></div>`; };

/* ============ ações ============ */
const A={
  back, closeSheet:()=>closeSheet(),
  tourEnd:()=>{S.tourDone=true;S.tourStep=0;tab('treino')},
  part:(el)=>{const k=el.dataset.k;S.parts[k]=!S.parts[k];save();render('none')},
  reTour:()=>{S.tourDone=false;S.tourStep=0;hist.length=0;route={s:'tour',p:{}};render('fade')},
  reset:()=>{ if(!document.getElementById('cf')){ toast('Toque de novo para recomeçar do zero'); const b=document.querySelector('[data-act="reset"]'); b.id='cf'; return } try{localStorage.removeItem(KEY);unreadable=false}catch(e){toast('Não foi possível reiniciar.');return} S=fresh(); hist.length=0; route={s:'tour',p:{}}; render('fade'); },
  privacy:()=>{const o=['Público','Só amigos','Privado'];S.privacy=o[(o.indexOf(S.privacy)+1)%3];render('none')},
  goMontar:()=>go('montar'), goAdd:()=>{addSel=[];addQ='';go('adicionar')},
  bell:()=>openSheet(`<h2 style="margin-top:14px">Notificações</h2><div style="margin-top:14px">${[['Luna','reagiu com 💪 ao seu treino de quinta','2 h'],['Iara','te convidou para o grupo Pernas de quinta','ontem'],['Rafa','Sábado: Pernas e Glúteos planejado','ontem']].map(([n,t,h])=>`<div class="row" style="padding:10px 0;border-bottom:1px solid var(--line)">${ini(n,36)}<div style="flex:1" class="t13"><b>${n==='Rafa'?'Lembrete':n}</b> <span class="soft">${t}</span></div><span class="t11 muted">${h}</span></div>`).join('')}</div>`),
  grp:(el)=>{addGroup=el.dataset.g;render('none')},
  pick:(el)=>{const n=el.dataset.n;addSel=addSel.includes(n)?addSel.filter(x=>x!==n):[...addSel,n];render('none')},
  addPicked:()=>{ if(!addSel.length) return; S.today.push(...addSel.map(n=>ex(n,3,12,10))); toast(`${addSel.length} exercício${addSel.length>1?'s':''} adicionado${addSel.length>1?'s':''}`); addSel=[]; save(); back(); },
  ownEx:()=>openSheet(`<h2 style="margin-top:14px">Criar exercício</h2><p class="t12 muted" style="margin:2px 0 14px">Ele entra no seu histórico como qualquer outro</p><div class="label">Nome</div><div class="field"><input id="on" placeholder="Ex.: Remada na máquina articulada"></div><div class="label">Grupo muscular</div><div class="chips" id="og">${Object.keys(LIB).map((g,i)=>`<button class="chip ${i===0?'on':''}" data-act="ogp" data-g="${g}">${g}</button>`).join('')}</div><button class="btn" style="margin-top:18px" data-act="saveOwn">Criar e adicionar ao treino</button>`),
  ogp:(el)=>{document.querySelectorAll('#og .chip').forEach(c=>c.classList.toggle('on',c===el))},
  saveOwn:()=>{ const n=document.getElementById('on').value.trim(); if(!n){toast('Dá um nome para o exercício');return} const g=document.querySelector('#og .on').dataset.g; LIB[g].push([n,'livre']); S.today.push(ex(n,3,12,10)); save(); closeSheet(true); toast(`${n} criado e adicionado`); if(route.s==='adicionar') back(); else render('none'); },
  saveWorkout:()=>{ toast('Treino salvo: '+S.today.map(e=>e.n).join(' → ')); setTimeout(()=>back(),900); },
  nday:(el)=>{S.nutri.day=+el.dataset.i;render('none')},
  phase:()=>phaseSheet(), customDiet:()=>customSheet(),
  setPhase:(el)=>{ S.nutri.phase=el.dataset.n; save(); closeSheet(); render('none'); toast('Fase: '+(el.dataset.n==='custom'?S.nutri.custom.name:el.dataset.n)); },
  saveCustom:()=>{ const q=id=>document.getElementById(id).value.trim(); const name=q('cn')||'Minha dieta'; S.nutri.custom={name,kcal:q('c-kcal'),prot:q('c-prot'),carb:q('c-carb'),fat:q('c-fat'),water:+q('c-water')||0,obs:q('c-obs')}; S.nutri.phase='custom'; save(); closeSheet(); render('none'); toast(`Dieta "${name}" criada`); },
  drink:()=>drinkSheet(),
  dType:(el)=>{drinkSel.t=el.dataset.n;drinkSheet()}, dMl:(el)=>{drinkSel.ml=+el.dataset.v;drinkSheet()}, dN:(el)=>{drinkSel.n=Math.max(1,drinkSel.n+ +el.dataset.v);drinkSheet()},
  addDrink:()=>{ const d=S.nutri.day; const cups=Math.max(1,Math.round(drinkSel.n*drinkSel.ml/250)); S.nutri.water[d]=(S.nutri.water[d]||0)+cups; save(); closeSheet(); render('none'); toast(`${drinkSel.t}: +${fmt(drinkSel.n*drinkSel.ml)} ml`); drinkSel={t:'Água',ml:250,n:1}; },
  meal:(el)=>mealSheet(el.dataset.t),
  mType:(el)=>{ readMeal(); mealDraft.type=el.dataset.t; document.querySelectorAll('#mtypes .chip').forEach(c=>c.classList.toggle('on',c===el)); },
  saveMeal:()=>{ readMeal(); if(!mealDraft.desc&&!mealDraft.ph&&!mealDraft.kcal){toast('Anote algo ou mande uma foto');return} const d=S.nutri.day,L=S.nutri.meals[d]=(S.nutri.meals[d]||[]).filter(m=>m.type!==mealDraft.type); L.push(mealDraft); L.sort((a,b)=>(a.time||'').localeCompare(b.time||'')); save(); closeSheet(); render('none'); toast(`${mealDraft.type} anotado`); },
  delMeal:()=>{ const d=S.nutri.day; S.nutri.meals[d]=(S.nutri.meals[d]||[]).filter(m=>m.type!==mealDraft.type); save(); closeSheet(); render('none'); },
  csub:(el)=>{route.p={sub:el.dataset.k};render('none')},
  like:(el)=>{S.likes[el.dataset.id]=!S.likes[el.dataset.id];save();const sc=document.querySelector('.body').scrollTop;render('none');document.querySelector('.body').scrollTop=sc},
  comments:()=>openSheet(`<h2 style="margin-top:14px">Comentários</h2><div style="margin:14px 0">${[['Iara','Que constância! Bora pra 5'],['Lucas','Inspirou, amanhã eu vou']].map(([n,t])=>`<div class="row" style="margin-bottom:10px">${ini(n,32)}<div class="t13"><b>${n}</b> <span class="soft">${t}</span></div></div>`).join('')}</div><form class="field row" onsubmit="return false"><input placeholder="Escreva um comentário"><button class="t13 acc" style="font-weight:800" data-act="closeSheet">Enviar</button></form>`),
  share:()=>toast('Link copiado'),
  story:(el)=>openSheet(`<div class="row" style="margin-top:14px">${ini(el.dataset.n,44)}<div><b class="t15">${el.dataset.n}</b><div class="t12 muted">há 3 h</div></div></div><div class="media" style="border-radius:16px;overflow:hidden;margin-top:14px">${img(el.dataset.n==='Luna'?'corrida.jpg':el.dataset.n==='Iara'?'crossfit.jpg':'selfie.jpg','style="width:100%;display:block"')}</div><div class="acts" style="margin-top:10px"><button data-act="closeSheet"><span>💪</span> Reagir</button></div>`),
  newPost:(el)=>{ const pre=el?.dataset?.pre; openSheet(`<h2 style="margin-top:14px">Nova publicação</h2><p class="t12 muted" style="margin:2px 0 14px">Postar é sempre escolha sua</p>${pre?`<div class="ach" style="margin-top:0">${img('trofeu.png','style="width:52px"')}<div><b class="t15">Treino concluído</b><div style="color:#E4DCFF">${esc(day('Sex').t)}</div></div></div>`:''}<label class="dashed" style="height:90px;flex-direction:column;cursor:pointer" id="npb">${img('camera3d_v.png','style="width:32px"')}<span>Adicionar foto ou vídeo</span><input type="file" accept="image/*,video/*" hidden id="npf"></label><div class="field" style="margin-top:12px"><textarea id="npt" rows="3" placeholder="Escreva algo (opcional)" style="resize:none"></textarea></div><div class="label">Onde publicar</div><div class="chips" id="npw">${['Meu perfil',...S.joined].map((n,i)=>`<button class="chip ${i===0?'on':''}" data-act="npw" data-n="${n}">${n}</button>`).join('')}</div><button class="btn" style="margin-top:16px" data-act="publish" data-pre="${pre||''}">Publicar</button>`,
    sh=>sh.querySelector('#npf').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;sh.dataset.ph=URL.createObjectURL(f);sh.querySelector('#npb span').textContent='Foto adicionada ✓'})); },
  npw:(el)=>document.querySelectorAll('#npw .chip').forEach(c=>c.classList.toggle('on',c===el)),
  publish:(el)=>{ const sh=document.querySelector('.sheet'); const text=document.getElementById('npt').value.trim(); const where=document.querySelector('#npw .on').dataset.n; S.posts.unshift({text,where:where==='Meu perfil'?'Seu perfil':'Comunidade '+where,ach:!!el.dataset.pre,ph:sh.dataset.ph||''}); save(); closeSheet(); toast('Publicado'); if(S.parts.comu){ hist.length=0; route={s:'comunidade',p:{sub:'feed'}}; render('fade'); } },
  searchPeople:()=>openSheet(`<h2 style="margin-top:14px">Buscar pessoas</h2><label class="search" style="margin:14px 0">${I.search('#9C97C2')}<input placeholder="Nome ou @"></label>${['Luna','Iara','Lucas'].map(n=>`<div class="row" style="padding:8px 0">${ini(n,40)}<div style="flex:1"><b class="t13">${n}</b><div class="t11 muted">@${n.toLowerCase()}.treina</div></div><span class="pill" style="background:var(--card2);color:var(--muted)">Seguindo</span></div>`).join('')}`),
  openChat:(el)=>go('conversa',{k:el.dataset.k}),
  newGroup:()=>openSheet(`<h2 style="margin-top:14px">Novo grupo</h2><p class="t12 muted" style="margin:2px 0 14px">Fechado: só entra quem você convidar</p><div class="label">Nome</div><div class="field"><input id="gn" placeholder="Ex.: Corrida de sábado"></div><div class="label">Convidar</div>${['Luna','Iara','Lucas'].map(n=>`<label class="row" style="padding:8px 0">${ini(n,36)}<b class="t13" style="flex:1">${n}</b><input type="checkbox" style="width:22px;height:22px;accent-color:#7C5CFF" value="${n}" class="gm"></label>`).join('')}<button class="btn" style="margin-top:14px" data-act="mkGroup">Criar grupo</button>`),
  mkGroup:()=>{ const n=document.getElementById('gn').value.trim()||'Meu grupo'; if(S.chats[n]){toast('Já existe um grupo com esse nome');return} S.chats[n]=[['me','Grupo criado']]; save(); closeSheet(true); go('conversa',{k:n}); },
  saveShared:()=>toast('Pernas e Glúteos salvo em Treinos salvos'),
  comm:(el)=>commSheet(el.dataset.n), allComms:()=>go('comunidades'),
  join:(el)=>{ const n=el.dataset.n; if(!S.joined.includes(n)) S.joined.push(n); save(); closeSheet(true); render('none'); toast(`Você entrou em ${n}`); },
  leave:(el)=>{ S.joined=S.joined.filter(x=>x!==el.dataset.n); save(); closeSheet(); render('none'); toast('Você saiu da comunidade'); },
  psub:(el)=>{route.p={sub:el.dataset.k};const b=document.querySelector('.body');const sc=b.scrollTop;render('none');document.querySelector('.body').scrollTop=sc},
  useSaved:(el)=>{ const s=SAVED[+el.dataset.i]; if(s.from!=null){ S.today=WEEK[s.from].ex.map(e=>({...e})); } else if(s.t==='Full body iniciante'){ S.today=[ex('Agachamento livre',3,12,30),ex('Supino reto',3,12,30),ex('Remada baixa',3,12,30),ex('Desenvolvimento',3,12,10),ex('Rosca direta',3,12,8),ex('Tríceps pulley',3,12,15),ex('Elevação pélvica',3,12,30)]; } else S.today=fresh().today; WEEK[4].t=s.t; save(); toast(`${s.t} virou o treino de hoje`); go('montar'); },
  config:()=>go('config'),
};
document.getElementById('phone').addEventListener('click',e=>{ const t=e.target.closest('[data-tab]'); if(t){tab(t.dataset.tab);return} const b=e.target.closest('[data-act]'); if(!b) return; const f=A[b.dataset.act]; if(f){ if(b.tagName==='LABEL') return; f(b,e); } });
// WEEK[4].ex shares today's list
Object.defineProperty(WEEK[4],'ex',{get:()=>S.today});
Object.defineProperty(WEEK[4],'t',{get:()=>S.todayTitle||'Peito e Tríceps',set:v=>{S.todayTitle=v}});
const clean=x=>{ if(x&&typeof x.ph==='string'&&x.ph.startsWith('blob:')) x.ph=''; };
Object.values(S.nutri.meals).forEach(l=>l.forEach(clean)); S.posts.forEach(clean);
mountTraining({SCREENS, AFTER, A, I, esc, fmt, header, go, tab, back, openSheet, closeSheet,
  toast, read:()=>S, persist, week:WEEK, todayTitle:()=>WEEK[4].t, render});
render('fade');
}
