// Importação de treinos. A pessoa escolhe os arquivos, confere a lista e só então os registros entram no histórico.
function mountImport({SCREENS,AFTER,A,read,persist,render,go,back,openSheet,closeSheet,toast,esc,fmt,icon,button,body,dayName,clock}) {
  const G=Agenda, SHOWN=60;
  const head=title=>`<header class="nf-bar"><button aria-label="Voltar" data-act="back">${icon('voltar')}</button><h2>${title}</h2></header>`;
  const count=(n,one,many=one+'s')=>`${fmt(n)} ${n===1?one:many}`;
  const date=key=>G.date(key).toLocaleDateString('pt-BR');
  const distance=m=>m>=1000?`${(m/1000).toLocaleString('pt-BR',{maximumFractionDigits:2})} km`:`${fmt(m)} m`;
  const describe=s=>[s.log.length?count(s.log.length,'série'):s.activity.kind,s.durationMs?clock(s.durationMs):'',s.activity?.distance?distance(s.activity.distance):''].filter(Boolean).join(' · ');
  const HOW=[
    ['Hevy','No Hevy, abra Perfil, Ajustes, Exportar e importar dados e toque em Exportar treinos.'],
    ['Strong','No Strong, abra Perfil, Ajustes e Exportar dados do Strong.'],
    ['Apple Watch e Apple Saúde','No iPhone, abra Saúde, toque na sua foto e em Exportar todos os dados de saúde. Salve o ZIP em Arquivos e escolha aqui.'],
    ['Garmin','No Garmin Connect pelo computador, abra a atividade, toque na engrenagem e em Exportar arquivo. Para várias de uma vez, use Exportar CSV na lista de atividades.'],
    ['Outros relógios','Polar, Suunto, Coros, Amazfit e Samsung costumam exportar cada treino em FIT, TCX ou GPX pelo aplicativo ou site da marca.'],
    ['Strava','No site do Strava, abra Configurações, Minha conta e peça o download dos seus dados. Escolha aqui o ZIP recebido.']
  ];
  let found=null, status=[], chosen=new Set(), unit=null, busy=false, all=false;
  SCREENS.importar=()=>{
    const done=Importer.batches(read().sessions);
    return body(`${head('Importar treinos')}
      <div><h1>Traga seu histórico</h1><p>Escolha o arquivo exportado pelo relógio ou pelo outro aplicativo. Você confere tudo antes de salvar.</p></div>
      <p id="imError" class="ac-error" role="alert" hidden></p>
      <label class="btn im-file" id="imLabel"><span>${busy?'Lendo o arquivo…':'Escolher arquivos'}</span>
        <input id="imFiles" type="file" multiple accept=".csv,.fit,.tcx,.gpx,.xml,.zip,.gz,text/csv,application/zip,application/gpx+xml" ${busy?'disabled':''}></label>
      <small>CSV, FIT, TCX, GPX, XML ou ZIP. O arquivo é lido no aparelho. O percurso no mapa não é guardado.</small>
      <div><h2>Onde encontro o arquivo?</h2>${HOW.map(([name,text])=>`<details><summary>${name}</summary><p>${text} O caminho pode mudar com a versão.</p></details>`).join('')}</div>
      ${done.length?`<div><h2>Importações feitas</h2>${done.map(b=>`<div class="nf-entry"><span>${esc(b.app)}<small>${count(b.count,'treino')} · ${new Date(b.at).toLocaleDateString('pt-BR')}</small></span>
        <button data-act="importUndo" data-key="${esc(b.key)}" class="im-undo" aria-label="Desfazer importação de ${esc(b.app)}">Desfazer</button></div>`).join('')}</div>`:''}`,'stack pf');
  };
  AFTER.importar=()=>{
    document.getElementById('imFiles').onchange=async event=>{
      const files=[...event.target.files], place=document.getElementById('imLabel');
      if(!files.length || busy)return;
      busy=true;
      place.querySelector('span').textContent='Lendo o arquivo…';
      event.target.disabled=true;
      const error=document.getElementById('imError');
      error.hidden=true;
      try {
        const next=await Importer.read(files);
        busy=false;
        // A pessoa saiu da tela durante a leitura.
        if(!place.isConnected)return;
        found=next;unit=null;all=false;
        status=Importer.compare(found.sessions,read().sessions);
        chosen=new Set(found.sessions.flatMap((s,i)=>status[i]==='novo'?[i]:[]));
        go('importReview');
      } catch(problem) {
        busy=false;
        if(!place.isConnected)return;
        place.querySelector('span').textContent='Escolher arquivos';
        event.target.disabled=false;event.target.value='';
        error.textContent=problem.message;
        error.hidden=false;
      }
    };
  };
  const saveLabel=()=>chosen.size?`Importar ${count(chosen.size,'treino')}`:'Escolha os treinos';
  SCREENS.importReview=()=>{
    if(!found)return SCREENS.importar();
    const list=found.sessions, same=status.filter(s=>s==='igual').length, near=status.filter(s=>s==='parecido').length;
    const notes=[same && `${count(same,'treino')} já ${same===1?'estava':'estavam'} no histórico.`,
      near && `${count(near,'treino')} ${near===1?'começa':'começam'} junto com outro registro e ${near===1?'ficou desmarcado':'ficaram desmarcados'}.`,
      found.warmup && `${count(found.warmup,'série')} de aquecimento ${found.warmup===1?'ficou':'ficaram'} de fora.`,
      found.ignored && `${count(found.ignored,'linha ou arquivo','linhas ou arquivos')} sem dados suficientes ${found.ignored===1?'ficou':'ficaram'} de fora.`].filter(Boolean);
    return body(`${head('Conferir importação')}
      <div><strong>${esc(found.app)}</strong><h1>${count(list.length,'treino encontrado','treinos encontrados')}</h1>
        <p>De ${date(list.at(-1).day)} a ${date(list[0].day)}. ${notes.join(' ')}</p></div>
      ${found.unit?`<fieldset class="im-unit"><legend>O arquivo não diz a unidade das cargas. Qual você usava?</legend><div class="pf-filters">
        ${[['kg','Quilos'],['lb','Libras']].map(([k,t])=>`<button data-act="importUnit" data-k="${k}" aria-pressed="${unit===k}">${t}</button>`).join('')}</div></fieldset>`:''}
      <div><div class="pf-between"><h2>Treinos</h2><button data-act="importAll">${chosen.size?'Desmarcar todos':'Marcar novos'}</button></div>
        ${list.slice(0,all?list.length:SHOWN).map((s,i)=>`<label class="nf-entry"><span>${esc(s.title)}<small>${date(s.day)} · ${esc(describe(s))}${status[i]==='igual'?' · Já importado':status[i]==='parecido'?' · Parece repetido':''}</small></span>
          <input type="checkbox" data-pick="${i}" ${chosen.has(i)?'checked':''} ${status[i]==='igual'?'disabled':''}></label>`).join('')}
        ${!all && list.length>SHOWN?button('importMore',`Mostrar os outros ${fmt(list.length-SHOWN)}`,'linklike'):''}</div>
      <button class="btn bottom" data-act="importSave" id="imSave" ${chosen.size?'':'disabled'}>${saveLabel()}</button>`,'stack agenda pf');
  };
  AFTER.importReview=()=>{
    document.querySelectorAll('[data-pick]').forEach(box=>{box.onchange=()=>{
      if(box.checked)chosen.add(+box.dataset.pick);else chosen.delete(+box.dataset.pick);
      const save=document.getElementById('imSave');
      save.disabled=!chosen.size;
      save.textContent=saveLabel();
      document.querySelector('[data-act=importAll]').textContent=chosen.size?'Desmarcar todos':'Marcar novos';
    };});
  };
  function redraw() {
    const top=document.querySelector('.body').scrollTop;
    render('none');
    document.querySelector('.body').scrollTop=top;
  }
  function info(s) {
    if(!s.from)return '';
    const {activity:a}=s, facts=a?[a.distance!==null && [distance(a.distance),'Distância'],a.hr!==null && [a.hr+' bpm','Coração em média'],a.kcal!==null && [fmt(a.kcal)+' kcal','Energia do aparelho']].filter(Boolean):[];
    return `${facts.length?`<div class="nf-stats im-facts">${facts.map(([value,label])=>`<span>${value}<small>${label}</small></span>`).join('')}</div>`:''}
      <p>${a && a.kind!==s.title?esc(a.kind)+' · ':''}Importado de ${esc(s.from.app)}.</p>`;
  }
  Object.assign(A,{
    importer:()=>go('importar'),
    importUnit:el=>{unit=el.dataset.k;redraw();},
    importMore:()=>{all=true;redraw();},
    importAll:()=>{chosen=chosen.size?new Set():new Set(status.flatMap((s,i)=>s==='novo'?[i]:[]));redraw();},
    importSave:()=>{
      if(found.unit && !unit) {
        document.querySelector('[data-act=importUnit]').focus();
        return toast('Escolha quilos ou libras antes de importar.');
      }
      const items=found.sessions.filter((_,i)=>chosen.has(i));
      if(!persist(Importer.save(read(),items,{pounds:unit==='lb' && !!found.unit})))return;
      found=null;
      back();
      go('historico');
      toast(`${count(items.length,'treino importado','treinos importados')}.`);
    },
    importUndo:el=>{
      const batch=Importer.batches(read().sessions).find(b=>b.key===el.dataset.key);
      openSheet(`<h2>Desfazer a importação?</h2><p>${count(batch.count,'treino')} de ${esc(batch.app)} ${batch.count===1?'sai':'saem'} do histórico. Os treinos feitos no NeoFit continuam.</p>
        ${button('closeSheet','Manter','sec')}<button class="btn pf-danger" data-act="importUndoConfirm" data-key="${esc(batch.key)}">Apagar importação</button>`,sheet=>sheet.querySelector('.sec').focus());
    },
    importUndoConfirm:el=>{
      if(!persist(Importer.undo(read(),el.dataset.key)))return;
      closeSheet(true);render('none');toast('Importação desfeita.');
    },
    importRemove:el=>openSheet(`<h2>Apagar este registro?</h2><p>O treino importado sai do histórico e das contagens.</p>
      ${button('closeSheet','Manter','sec')}<button class="btn pf-danger" data-act="importRemoveConfirm" data-id="${esc(el.dataset.id)}">Apagar registro</button>`,sheet=>sheet.querySelector('.sec').focus()),
    importRemoveConfirm:el=>{
      if(!persist({...read(),sessions:read().sessions.filter(s=>s.id!==el.dataset.id)}))return;
      closeSheet(true);back();toast('Registro apagado.');
    }
  });
  return {info,describe};
}
