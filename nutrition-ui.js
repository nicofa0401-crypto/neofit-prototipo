// Diário alimentar. Rascunhos ficam em memória e só entram no estado ao salvar.
function mountNutrition({SCREENS,AFTER,A,esc,fmt,go,back,tab,openSheet,closeSheet,toast,read,persist,
  render,icon,button,row,body,dayName,weekdays}) {
  const G=Agenda, N=Nutrition;
  const byId=id=>document.getElementById(id);
  const newId=()=>crypto.randomUUID?.() ?? Date.now().toString(36)+Math.random().toString(36).slice(2);
  const page=(content,cls='')=>body(content,'stack agenda nu '+cls);
  const heading=(title,action='back',extra='')=>`<header class="nf-bar">
    <button aria-label="Voltar" data-act="${action}">${icon('voltar')}</button><h2>${title}</h2>${extra}</header>`;
  const option=(value,label,on)=>`<option value="${esc(value)}" ${on?'selected':''}>${esc(label)}</option>`;
  const safe=action=>{try{return action();}catch(error){toast(error.message);}};
  const data=()=>read().nutri;
  const commit=nutri=>persist({...read(),nutri});
  const plural=(n,one,many)=>n===1?one:many;
  const amount=value=>value==null?'':fmt(value);
  const ml=value=>fmt(value)+' ml';
  const cups=value=>{const n=Math.round(value/N.CUP*10)/10;return `${fmt(n)} ${plural(n,'copo','copos')}`;};
  const lower=type=>type==='Outra'?'refeição':type.toLowerCase();
  let selected=null, cursor, draft=null, drink=null, picked=null, busy=false;
  const current=()=>selected && selected<=G.today()?selected:G.today();
  const when=key=>key===G.today()?'hoje':G.date(key).toLocaleDateString('pt-BR',{weekday:'long'}).replace('-feira','');

  /* ---------- fotos ---------- */
  async function fillPhotos(root) {
    for(const holder of root.querySelectorAll('[data-photo]')) {
      const url=await Media.url(holder.dataset.photo).catch(()=>null);
      if(!holder.isConnected)continue;
      if(url)holder.innerHTML=`<img src="${url}" alt="${esc(holder.dataset.alt||'')}">`;
      else {
        holder.classList.add('missing');
        if(holder.dataset.alt)holder.innerHTML=`${icon('fotos',28)}<small>Foto indisponível neste navegador</small>`;
      }
    }
  }

  /* ---------- diário ---------- */
  function strip(key) {
    const today=G.today();
    return `<div class="dates">${G.week(key).map((day,i)=>{
      const has=N.hasRecord(data(),day);
      return `<button data-act="nuDay" data-key="${day}" aria-pressed="${day===key}" ${day>today?'disabled':''}
        aria-label="${dayName(G.date(day))}${day===today?', hoje':''}${has?', com registros':''}">
        ${weekdays[i]}<b>${G.date(day).getDate()}</b><small>${day===today?'hoje':has?'●':''}</small></button>`;
    }).join('')}</div>`;
  }
  const bar=(label,value,goal)=>`<progress aria-label="${label}" value="${Math.min(value,goal)}" max="${goal}"></progress>`;
  function balance(value,goal) {
    const left=Math.round((goal-value)*10)/10;
    return left>0?`Faltam ${fmt(left)} kcal`:left===0?'Meta atingida':`${fmt(-left)} kcal acima da meta`;
  }
  function summary(meals,goals) {
    const totals=N.totals(meals);
    const {sum,missing}=totals.kcal;
    const macros=N.FIELDS.slice(1);
    const hasGoal=N.FIELDS.some(f=>goals[f.key]!=null);
    if(!hasGoal && N.FIELDS.every(f=>totals[f.key].sum===null))
      return row('nuGoals','progresso','Definir metas diárias');
    return `<section class="nu-summary"><div class="pf-between"><h2>Calorias e macros</h2><button data-act="nuGoals">${hasGoal?'Metas':'Definir metas'}</button></div>
      <p class="nu-energy"><b>${sum===null?'—':fmt(sum)}</b> ${goals.kcal?`de ${fmt(goals.kcal)} kcal`:'kcal'}</p>
      ${goals.kcal?bar('Energia',sum??0,goals.kcal)+`<small>${balance(sum??0,goals.kcal)}</small>`:''}
      <div class="nu-macros">${macros.map(({key,name})=>{
        const value=totals[key].sum,goal=goals[key];
        return `<div><small>${name}</small><b>${value===null?'—':fmt(value)}${goal?` <i>/ ${fmt(goal)} g</i>`:value===null?'':' <i>g</i>'}</b>
          ${goal?bar(name,value??0,goal):''}</div>`;
      }).join('')}</div>
      ${meals.length && missing?`<small>${missing} ${plural(missing,'refeição sem calorias. O total soma','refeições sem calorias. O total soma')} só os valores preenchidos.</small>`:''}</section>`;
  }
  function mealRow(meal) {
    const values=[meal.kcal!=null&&`${fmt(meal.kcal)} kcal`,meal.prot!=null&&`${fmt(meal.prot)} g de proteína`].filter(Boolean).join(' · ');
    return `<button class="nf-entry nu-meal" data-act="nuEdit" data-id="${esc(meal.id)}">
      <i class="nu-thumb" ${meal.photo?`data-photo="${esc(meal.photo)}"`:''}>${icon('nutricao',24)}</i>
      <span>${esc(meal.type)}${meal.time?' · '+meal.time:''}<small>${esc(meal.desc||(values?'':meal.photo?'Foto sem anotação':'Sem anotação'))}</small>
        ${values?`<small>${values}</small>`:''}</span>${icon('avancar',18)}</button>`;
  }
  // A sugestão segue o relógio e some quando a refeição do horário já está anotada.
  function suggestion(meals) {
    const hour=new Date().getHours();
    const type=hour<11?'Café da manhã':hour<15?'Almoço':hour<18?'Lanche':'Jantar';
    return meals.some(m=>m.type===type)?null:type;
  }
  function hydration(drinks,goal) {
    const total=N.volume(drinks);
    const steps=goal?Math.ceil(goal/N.CUP):0;
    const text=total?`${goal?`${ml(total)} de ${ml(goal)}`:ml(total)} · ${cups(total)}`:'Nenhuma bebida registrada';
    return `<section><div class="pf-between"><h2>Hidratação</h2><button data-act="nuDrink" aria-label="Adicionar bebida">Adicionar</button></div>
      ${goal?`<div class="nu-cups" role="img" aria-label="${text}">${Array.from({length:steps},(_,i)=>
        `<i style="--fill:${Math.max(0,Math.min(1,total/N.CUP-i))*100}%"></i>`).join('')}</div>`:''}
      <p>${text}</p>
      ${drinks.length?`<button class="nu-more" data-act="nuDrinks">Ver bebidas do dia</button>`:''}</section>`;
  }
  SCREENS.nutricao=()=>{
    const key=current(), today=key===G.today(), n=data();
    const {meals,drinks}=N.day(n,key), plan=N.target(n,key);
    const next=today && read().parts.dicas && meals.length?suggestion(meals):null;
    return page(`<header class="nf-bar"><h1>Nutrição</h1><button aria-label="Calendário" data-act="nuCalendar">${icon('calendario',25)}</button></header>
      ${strip(key)}
      <div class="nu-day"><strong>${dayName(G.date(key))}</strong></div>
      ${meals.length?`${summary(meals,plan.goals)}
        <section><div class="pf-between"><h2>Refeições</h2><button data-act="nuNew" aria-label="Adicionar refeição">Adicionar</button></div>
        ${meals.map(mealRow).join('')}
        ${next?`<button class="nf-entry" data-act="nuNew" data-type="${next}">${icon('mais',20)}<span>Anotar ${lower(next)}</span>${icon('avancar',18)}</button>`:''}</section>`:
        `<section><h1>${today?'O que você comeu hoje?':'Nenhuma refeição registrada neste dia'}</h1>
          <p>Use uma foto, uma anotação ou as duas.</p>${button('nuNew','Adicionar refeição')}</section>
        ${summary(meals,plan.goals)}`}
      ${hydration(drinks,plan.goals.water)}
      <div><button class="nf-entry" data-act="nuPhase">${icon('ajustes')}<span>Fase da dieta</span><em>${esc(plan.name)}</em>${icon('avancar',18)}</button></div>
      ${today?'':button('nuToday','Voltar para hoje','linklike')}`,'with-tabs');
  };
  AFTER.nutricao=()=>fillPhotos(document.querySelector('.nu'));

  SCREENS.nuCalendar=()=>{
    const today=G.today(), days=G.month(cursor);
    const {meals,drinks}=N.day(data(),cursor);
    const energy=N.totals(meals).kcal.sum;
    const facts=[meals.length&&`${meals.length} ${plural(meals.length,'refeição','refeições')}`,energy!==null&&`${fmt(energy)} kcal`,
      drinks.length&&ml(N.volume(drinks))].filter(Boolean).join(' · ');
    return page(heading('Diário alimentar','back','<button data-act="nuCalendarToday">Hoje</button>')+`
      <div class="nf-bar"><h2>${G.date(cursor).toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</h2>
        <button aria-label="Mês anterior" data-act="nuMonth" data-change="-1">${icon('voltar')}</button>
        <button aria-label="Próximo mês" data-act="nuMonth" data-change="1" ${days.at(-1)>=today?'disabled':''}>${icon('avancar')}</button></div>
      <div class="month-grid">${weekdays.map(d=>`<small>${d[0]}</small>`).join('')}
        ${days.map((key,i)=>{
          const has=N.hasRecord(data(),key);
          return `<button style="${i?'':'grid-column:'+(1+G.offset(key))}" data-act="nuCalendarDay" data-key="${key}" ${key>today?'disabled':''}
            aria-pressed="${key===cursor}" aria-label="${dayName(G.date(key))}${has?', com registros':''}" ${has?'data-status="Concluído"':''}><b>${i+1}</b></button>`;
        }).join('')}</div>
      <div class="legend"><span data-status="Concluído">Com registros</span></div>
      <div class="preview"><strong>${dayName(G.date(cursor))}</strong><p>${facts||'Nenhum registro neste dia.'}</p></div>
      ${button('nuOpenDay','Ver dia','bottom')}`);
  };

  /* ---------- refeição ---------- */
  function begin(meal,key=current()) {
    draft={key,meal:{...meal},saved:meal.id?meal:null,blob:null,preview:null,before:JSON.stringify(meal)};
    go('nuMeal');
  }
  function newMeal(type) {
    const key=current(), today=key===G.today(), now=new Date();
    const {meals}=N.day(data(),key);
    const free=N.TYPES.find(t=>!meals.some(m=>m.type===t)) || 'Outra';
    begin({type:type||(today&&suggestion(meals))||free,desc:'',kcal:null,prot:null,carb:null,fat:null,photo:null,
      time:today?[now.getHours(),now.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':'):''},key);
  }
  function leave() {
    if(draft?.preview)URL.revokeObjectURL(draft.preview);
    draft=null;
    back();
  }
  const picker=label=>`<input type="file" accept="image/*" id="nuPhoto" class="nu-file" aria-label="${label}">`;
  function photoBox() {
    const {preview,meal}=draft;
    if(!preview && !meal.photo)return `<label class="nu-photo empty">${icon('fotos',30)}<span>Adicionar foto</span>${picker('Adicionar foto')}</label>`;
    return `<div class="nu-photo" ${preview?'':`data-photo="${esc(meal.photo)}" data-alt="Foto da refeição"`}>
        ${preview?`<img src="${preview}" alt="Foto da refeição">`:''}</div>
      <div class="nu-photo-actions"><label>Trocar foto${picker('Trocar foto')}</label><button data-act="nuDropPhoto">Remover foto</button></div>`;
  }
  const saveLabel=()=>`Salvar ${lower(draft.meal.type)} de ${when(draft.key)}`;
  SCREENS.nuMeal=()=>{
    const {meal,key,saved}=draft;
    const facts=N.FIELDS.filter(f=>meal[f.key]!=null).map(f=>`${fmt(meal[f.key])} ${f.unit}${f.key==='kcal'?'':' de '+f.name.toLowerCase()}`).join(' · ');
    return page(heading(saved?'Editar refeição':'Novo registro','nuCancel','<button data-act="nuCancel">Cancelar</button>')+`
      <strong>${dayName(G.date(key))}</strong>
      <div class="ag-fields"><label class="ag-field">Refeição<select id="nuType">${N.TYPES.map(t=>option(t,t,t===meal.type)).join('')}</select></label>
        <label class="ag-field">Horário<input type="time" id="nuTime" value="${esc(meal.time)}"></label></div>
      <label class="ag-field">O que você comeu?<textarea id="nuDesc" rows="2" maxlength="300" placeholder="Ex.: iogurte com banana e granola">${esc(meal.desc)}</textarea></label>
      <div id="nuPhotoBox">${photoBox()}</div>
      <div><button class="nf-entry" data-act="nuValues">${icon('progresso')}<span>${facts?'Editar valores':'Adicionar valores'}<small>${facts||'Calorias e macros, opcional'}</small></span>${icon('avancar',18)}</button></div>
      ${saved?button('nuDelete','Excluir refeição','linklike'):''}
      ${button('nuSave',saveLabel(),'bottom')}`);
  };
  AFTER.nuMeal=()=>{
    byId('nuType').onchange=e=>{draft.meal.type=e.target.value;document.querySelector('[data-act=nuSave]').textContent=saveLabel();};
    byId('nuTime').onchange=e=>{draft.meal.time=e.target.value;};
    byId('nuDesc').oninput=e=>{draft.meal.desc=e.target.value;};
    watchPhoto();
  };
  function watchPhoto() {
    byId('nuPhoto').onchange=e=>{const file=e.target.files[0];if(file)attach(file);};
    fillPhotos(byId('nuPhotoBox'));
  }
  function setPhoto(blob) {
    if(draft.preview)URL.revokeObjectURL(draft.preview);
    draft.blob=blob;
    draft.preview=blob?URL.createObjectURL(blob):null;
    draft.meal.photo=null;
    if(!byId('nuPhotoBox'))return;
    byId('nuPhotoBox').innerHTML=photoBox();
    watchPhoto();
    byId('nuPhoto').focus({preventScroll:true});
  }
  async function attach(file) {
    if(busy)return toast('Aguarde a foto carregar.');
    const target=draft;
    busy=true;
    try {
      const blob=await Media.prepare(file);
      if(draft===target)setPhoto(blob);
    } catch(error) {
      if(draft===target)toast(error.message);
    } finally {busy=false;}
  }
  async function saveMeal() {
    if(busy)return toast('Aguarde a foto carregar.');
    const {key,blob,saved}=draft;
    const meal={...draft.meal,id:draft.meal.id||newId(),photo:blob?newId():draft.meal.photo};
    if(!safe(()=>N.saveMeal(data(),key,meal)))return;
    if(blob) {
      busy=true;
      try {
        await Media.save(meal.photo,blob);
      } catch {
        return toast('Não foi possível guardar a foto. Libere espaço ou salve sem ela.');
      } finally {busy=false;}
    }
    if(!commit(N.saveMeal(data(),key,meal))) {
      if(blob)Media.remove(meal.photo).catch(()=>{});
      return;
    }
    if(saved?.photo && saved.photo!==meal.photo)Media.remove(saved.photo).catch(()=>{});
    leave();
    toast(meal.type==='Outra'?'Refeição salva.':`${meal.type}: registro salvo.`);
  }
  function deleteMeal() {
    const {key,saved}=draft;
    if(!commit(N.removeMeal(data(),key,saved.id)))return;
    if(saved.photo)Media.remove(saved.photo).catch(()=>{});
    leave();
    toast('Refeição excluída.');
  }

  /* ---------- valores e metas ---------- */
  const numberField=({key,name,unit},value)=>`<label class="ag-field">${name} (${unit})
    <input data-value="${key}" inputmode="decimal" maxlength="9" placeholder="Em branco" value="${amount(value)}"></label>`;
  // Um texto inválido precisa chegar à validação como NaN para gerar o aviso.
  const readValues=()=>Object.fromEntries([...document.querySelectorAll('[data-value]')].map(el=>[el.dataset.value,N.parse(el.value)]));
  const readGoals=()=>{const {cups:count,...values}=readValues();return {...values,water:count===null?null:count*N.CUP};};
  const goalFields=goals=>`<div class="ag-fields">${numberField(N.FIELDS[0],goals.kcal)}
    ${numberField({key:'cups',name:'Água',unit:'copos'},goals.water==null?null:goals.water/N.CUP)}
    ${N.FIELDS.slice(1).map(f=>numberField(f,goals[f.key])).join('')}</div>
    <p>Cada copo tem ${N.CUP} ml. Você define os valores e pode deixar campos em branco.</p>`;
  SCREENS.nuValues=()=>page(heading('Valores nutricionais')+`
    <div><strong>${esc(draft.meal.type)} · ${dayName(G.date(draft.key))}</strong>${draft.meal.desc?`<h1>${esc(draft.meal.desc)}</h1>`:''}
      <p>Preencha os valores que quiser registrar. Você pode deixar os outros em branco.</p></div>
    ${N.FIELDS.map(f=>numberField(f,draft.meal[f.key])).join('')}
    ${button('nuApplyValues','Aplicar valores','bottom')}`);
  function applyValues() {
    const values=readValues();
    const wrong=N.FIELDS.find(f=>values[f.key]!==null && !(values[f.key]<=f.max));
    if(wrong)return toast(`${wrong.name}: informe de 0 a ${fmt(wrong.max)} ${wrong.unit} ou deixe em branco.`);
    Object.assign(draft.meal,values);
    back();
  }

  SCREENS.nuPhase=()=>{
    const n=data(), active=N.target(n,G.today()).id;
    const radio=(id,name,desc)=>`<label>
      <span>${esc(name)}<small>${esc(desc)}</small></span><input type="radio" name="plan" value="${esc(id)}" ${picked===id?'checked':''}></label>`;
    return page(heading('Fase da dieta')+`<div role="radiogroup" aria-label="Fase da dieta">
      ${N.PHASES.map(p=>`<div class="nf-entry nu-plan">${radio(p.id,p.name,p.desc)}</div>`).join('')}
      ${n.diets.length?'<h2 class="nu-group">Minhas dietas</h2>':''}
      ${n.diets.map(d=>`<div class="nf-entry nu-plan">${radio(d.id,d.name,d.notes||'Dieta personalizada')}
        <button aria-label="Editar ${esc(d.name)}" data-act="nuEditDiet" data-id="${esc(d.id)}">${icon('editar',20)}</button></div>`).join('')}</div>
      <div><button class="nf-entry" data-act="nuPickedGoals">${icon('progresso')}<span id="nuGoalsLabel"></span>${icon('avancar',18)}</button>
        ${row('nuNewDiet','mais','Criar dieta personalizada')}</div>
      <p>A troca vale a partir de hoje. Os dias anteriores mantêm a fase e as metas que tinham.</p>
      <button class="btn bottom" data-act="nuChoose" data-active="${esc(active)}">Salvar fase</button>`);
  };
  function describePicked() {
    const plan=N.plan(data(),picked), {goals}=plan;
    const facts=[goals.kcal&&`${fmt(goals.kcal)} kcal`,goals.prot&&`${fmt(goals.prot)} g de proteínas`,goals.water&&cups(goals.water)].filter(Boolean).join(' · ');
    byId('nuGoalsLabel').innerHTML=`Metas de ${esc(plan.name)}<small>${facts||'Nenhuma meta definida'}</small>`;
  }
  AFTER.nuPhase=()=>{
    document.querySelectorAll('[name=plan]').forEach(el=>{el.onchange=()=>{picked=el.value;describePicked();};});
    describePicked();
  };
  const notice=id=>N.target(data(),G.today()).id===id?'As metas valem a partir de hoje. Os dias anteriores não mudam.':
    'As metas começam a valer quando você escolher esta opção em Fase da dieta.';
  SCREENS.nuGoals=({id})=>{
    const plan=N.plan(data(),id);
    return page(heading('Metas diárias')+`<div><strong>Fase da dieta</strong><h1>${esc(plan.name)}</h1></div>
      ${goalFields(plan.goals)}<p>${notice(id)}</p>
      <button class="btn bottom" data-act="nuSaveGoals" data-id="${esc(id)}">Salvar metas</button>`);
  };
  SCREENS.nuDiet=({id})=>{
    const diet=data().diets.find(d=>d.id===id) || {name:'',notes:'',goals:{water:8*N.CUP}};
    return page(heading(id?'Editar dieta':'Dieta personalizada')+`
      <label class="ag-field">Nome da dieta<input id="nuDietName" maxlength="40" placeholder="Ex.: Plano da nutricionista" value="${esc(diet.name)}"></label>
      ${goalFields(diet.goals)}
      <label class="ag-field">Observações<textarea id="nuDietNotes" rows="3" maxlength="300" placeholder="Ex.: sem lactose, cinco refeições por dia">${esc(diet.notes)}</textarea></label>
      <p>${id?notice(id):'A dieta passa a valer a partir de hoje.'}</p>
      ${id?`<button class="btn linklike" data-act="nuAskDiet" data-id="${esc(id)}">Excluir dieta</button>`:''}
      <button class="btn bottom" data-act="nuSaveDiet" data-id="${esc(id||'')}">${id?'Salvar dieta':'Criar e usar dieta'}</button>`);
  };
  function openGoals(id) {
    if(data().diets.some(d=>d.id===id))go('nuDiet',{id});else go('nuGoals',{id});
  }

  /* ---------- bebidas ---------- */
  function drinkSheet(item) {
    drink={...item};
    const volumes=[...new Set([50,100,150,200,250,300,350,500,750,1000,item.ml])].sort((a,b)=>a-b);
    openSheet(`<h2 id="nuDrinkTitle">${item.id?'Editar bebida':'Adicionar bebida'}</h2><p>${dayName(G.date(drink.key))}</p>
      <div class="nu-chips" role="group" aria-label="Bebida">${N.DRINKS.map(t=>`<button data-act="nuDrinkType" data-type="${t}">${t}</button>`).join('')}</div>
      <div class="ag-fields"><label class="ag-field">Volume por copo<select id="nuMl">${volumes.map(v=>option(v,ml(v),v===item.ml)).join('')}</select></label>
        <label class="ag-field">Horário<input type="time" id="nuDrinkTime" value="${esc(item.time)}"></label></div>
      <div class="nu-count"><span>Quantidade</span><button aria-label="Diminuir quantidade" data-act="nuCount" data-change="-1">−</button>
        <b id="nuCount" aria-live="polite"></b><button aria-label="Aumentar quantidade" data-act="nuCount" data-change="1">+</button></div>
      ${button('nuSaveDrink','')}${item.id?button('nuDeleteDrink','Excluir bebida','sec'):''}`,sheet=>{
        sheet.setAttribute('aria-labelledby','nuDrinkTitle');
        sheet.querySelector('#nuMl').onchange=e=>{drink.ml=Number(e.target.value);paintDrink();};
        sheet.querySelector('#nuDrinkTime').onchange=e=>{drink.time=e.target.value;};
        paintDrink();
        sheet.querySelector('[aria-pressed=true]').focus();
      });
  }
  function paintDrink() {
    document.querySelectorAll('[data-act=nuDrinkType]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.type===drink.type));
    byId('nuCount').textContent=drink.count;
    document.querySelector('[data-act=nuSaveDrink]').textContent=drink.id?'Salvar bebida':
      `Adicionar ${ml(drink.ml*drink.count)}${drink.type==='Outra'?'':' de '+drink.type.toLowerCase()}`;
  }
  function addDrink() {
    const key=current(), now=new Date();
    drinkSheet({key,id:null,type:'Água',ml:N.CUP,count:1,
      time:key===G.today()?[now.getHours(),now.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':'):''});
  }
  function saveDrink() {
    const {key,...item}=drink;
    const next=safe(()=>N.saveDrink(data(),key,{...item,id:item.id||newId()}));
    if(!next || !commit(next))return;
    closeSheet(true);render('none');
    toast(item.id?'Bebida atualizada.':`${item.type==='Outra'?'Bebida':item.type}: ${ml(item.ml*item.count)} registrados.`);
  }
  SCREENS.nuDrinks=()=>{
    const {drinks}=N.day(data(),current());
    return page(heading('Bebidas do dia')+`<div><strong>${dayName(G.date(current()))}</strong><h1>${ml(N.volume(drinks))}</h1></div>
      <div>${drinks.map(d=>`<button class="nf-entry" data-act="nuEditDrink" data-id="${esc(d.id)}">${icon('agua')}
        <span>${esc(d.type)}<small>${d.time?d.time+' · ':''}${fmt(d.count)} × ${ml(d.ml)}</small></span>${ml(d.ml*d.count)} ${icon('avancar',18)}</button>`).join('')||
        '<p>Nenhuma bebida registrada neste dia.</p>'}</div>
      ${button('nuDrink','Adicionar bebida','bottom')}`);
  };

  const show=key=>{selected=key===G.today()?null:key;};
  Object.assign(A,{
    nuDay:el=>{
      const top=document.querySelector('.nu').scrollTop;
      show(el.dataset.key);render('none');
      document.querySelector('.nu').scrollTop=top;
      document.querySelector('.dates [aria-pressed=true]').focus({preventScroll:true});
    },
    nuToday:()=>{selected=null;render('none');},
    nuCalendar:()=>{cursor=current();go('nuCalendar');},
    nuCalendarToday:()=>{cursor=G.today();render('none');},
    nuCalendarDay:el=>{cursor=el.dataset.key;render('none');},
    nuMonth:el=>{
      const days=G.month(cursor,Number(el.dataset.change));
      const key=days[Math.min(G.date(cursor).getDate(),days.length)-1];
      cursor=key>G.today()?G.today():key;
      render('none');
    },
    nuOpenDay:()=>{show(cursor);tab('nutricao');},
    nuNew:el=>newMeal(el.dataset.type),
    nuEdit:el=>{const meal=N.day(data(),current()).meals.find(m=>m.id===el.dataset.id);if(meal)begin(meal);},
    nuCancel:()=>{
      if(busy)return toast('Aguarde a foto carregar.');
      if(!draft.blob && JSON.stringify(draft.meal)===draft.before)return leave();
      openSheet(`<h2>Descartar alterações?</h2><p>O que está salvo no diário continua igual.</p>
        ${button('closeSheet','Continuar editando')+button('nuDiscard','Descartar alterações','sec')}`,sheet=>sheet.querySelector('.btn').focus());
    },
    nuDiscard:leave,
    nuDropPhoto:()=>{if(busy)toast('Aguarde a foto carregar.');else setPhoto(null);},
    nuValues:()=>go('nuValues'),nuApplyValues:applyValues,
    nuSave:saveMeal,
    nuDelete:()=>{
      if(busy)return toast('Aguarde a foto carregar.');
      const {saved,key}=draft;
      openSheet(`<h2>Excluir ${lower(saved.type)}?</h2><p>${saved.photo?'A anotação e a foto':'A anotação'} de ${dayName(G.date(key))}${saved.time?', às '+saved.time+',':''} ${saved.photo?'serão removidas':'será removida'} do diário.</p>
        ${button('closeSheet','Manter refeição','sec')+button('nuConfirmDelete','Excluir refeição','pf-danger')}`,sheet=>sheet.querySelector('.sec').focus());
    },
    nuConfirmDelete:deleteMeal,
    nuPhase:()=>{picked=N.target(data(),G.today()).id;go('nuPhase');},
    nuGoals:()=>openGoals(N.target(data(),G.today()).id),
    nuPickedGoals:()=>openGoals(picked),
    nuChoose:el=>{
      if(picked===el.dataset.active)return back();
      const next=safe(()=>N.choose(data(),picked));
      if(next && commit(next)){back();toast(`Fase: ${N.plan(data(),picked).name}.`);}
    },
    nuSaveGoals:el=>{
      const next=safe(()=>N.saveGoals(data(),el.dataset.id,readGoals()));
      if(next && commit(next)){back();toast('Metas salvas.');}
    },
    nuNewDiet:()=>go('nuDiet'),
    nuEditDiet:el=>go('nuDiet',{id:el.dataset.id}),
    nuSaveDiet:el=>{
      const id=el.dataset.id||newId();
      const next=safe(()=>N.saveDiet(data(),{id,name:byId('nuDietName').value,notes:byId('nuDietNotes').value,goals:readGoals()}));
      if(!next || !commit(next))return;
      picked=id;
      back();
      toast(el.dataset.id?'Dieta salva.':'Dieta criada. Ela vale a partir de hoje.');
    },
    nuAskDiet:el=>openSheet(`<h2>Excluir dieta?</h2><p>Os dias em que você usou esta dieta mantêm as metas registradas.</p>
      ${button('closeSheet','Manter dieta','sec')}<button class="btn pf-danger" data-act="nuRemoveDiet" data-id="${esc(el.dataset.id)}">Excluir dieta</button>`,
      sheet=>sheet.querySelector('.sec').focus()),
    nuRemoveDiet:el=>{
      if(!commit(N.removeDiet(data(),el.dataset.id)))return;
      picked=N.target(data(),G.today()).id;
      back();
      toast('Dieta excluída.');
    },
    nuDrink:addDrink,
    nuDrinks:()=>go('nuDrinks'),
    nuEditDrink:el=>{const key=current(),item=N.day(data(),key).drinks.find(d=>d.id===el.dataset.id);if(item)drinkSheet({...item,key});},
    nuDrinkType:el=>{drink.type=el.dataset.type;paintDrink();},
    nuCount:el=>{drink.count=Math.max(1,Math.min(99,drink.count+Number(el.dataset.change)));paintDrink();},
    nuSaveDrink:saveDrink,
    nuDeleteDrink:()=>{
      if(!commit(N.removeDrink(data(),drink.key,drink.id)))return;
      closeSheet(true);render('none');toast('Bebida excluída.');
    }
  });
}
