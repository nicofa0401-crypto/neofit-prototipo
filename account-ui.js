// Telas de conta, aparelhos e cópias. O arquivo de cópia usa o mesmo formato da exportação da conta.
function mountAccount({SCREENS,AFTER,A,read,persist,render,go,back,tab,openSheet,closeSheet,toast,esc,fmt,icon,button,body,cloud}) {
  const R=Records;
  const byId=id=>document.getElementById(id);
  const page=(content,cls='')=>body(content,'stack pf ac '+cls);
  const top=title=>`<header class="nf-bar"><button aria-label="Voltar" data-act="back">${icon('voltar')}</button><h2>${title}</h2></header>`;
  const link=(act,symbol,title,sub='')=>`<button class="nf-entry" data-act="${act}">${icon(symbol)}
    <span>${title}${sub?`<small>${sub}</small>`:''}</span>${icon('avancar',18)}</button>`;
  const legal=A.legalLinks();
  const count=(n,one,many)=>`${fmt(n)} ${n===1?one:many}`;
  const moment=time=>new Date(time).toLocaleString('pt-BR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  const replace=screen=>go(screen,{},{replace:true,anim:'fade'});

  /* ---------- formulários ---------- */
  const emailField=(value='')=>`<label class="ag-field">E-mail<input id="acEmail" type="email" autocomplete="username" autocapitalize="none"
    spellcheck="false" maxlength="254" required value="${esc(value)}"></label>`;
  const passwordField=(id,label,fresh)=>`<label class="ag-field">${label}<input id="${id}" type="password" maxlength="200" required
    ${fresh?'minlength="10"':''} autocomplete="${fresh?'new-password':'current-password'}"></label>`;
  const form=(content,label,cls='')=>`<form id="acForm" class="stack ac-form">${content}
    <p id="acError" class="ac-error" role="alert" hidden></p><button class="btn bottom ${cls}">${label}</button></form>`;
  const RULE='<p>Use pelo menos 10 caracteres. Uma frase curta funciona bem.</p>';
  // Nada vem marcado. O item de saúde fica separado porque pede um consentimento próprio.
  const CONSENTS=[['terms','Li e aceito os <a href="termos.html" target="_blank" rel="noopener">termos de uso</a> e a <a href="privacidade.html" target="_blank" rel="noopener">política de privacidade</a>.'],
    ['adult','Tenho 18 anos ou mais.'],
    ['health','Autorizo guardar na conta meus treinos, atividades importadas, sono, disposição, dor, refeições, metas e fotos. Eles podem revelar informações sobre a minha saúde e servem só para mostrar e sincronizar meus registros.']];
  const consents=()=>`<fieldset class="ac-consents"><legend>Sua autorização</legend>${CONSENTS.map(([kind,text])=>
    `<label class="ag-check"><input type="checkbox" name="${kind}" required><span>${text}</span></label>`).join('')}
    <p>Sem conta, os registros ficam só neste navegador. Para retirar a autorização, exclua a conta.</p></fieldset>`;
  const accept=()=>Object.fromEntries(CONSENTS.map(([kind])=>[kind,byId('acForm').elements[kind].checked]));
  // Impede dois envios e mostra a resposta do servidor ao lado do formulário.
  function submit(work) {
    const element=byId('acForm'), send=element.querySelector('.btn'), warning=byId('acError');
    element.onsubmit=async event=>{
      event.preventDefault();
      if(send.disabled)return;
      send.disabled=true;
      warning.hidden=true;
      try {await work();} catch(error) {
        if(!element.isConnected)return toast(error.message);
        warning.textContent=error.message;
        warning.hidden=false;
      } finally {send.disabled=false;}
    };
  }
  async function attempt(work) {
    try {return await work();} catch(error) {toast(error.message);}
  }
  SCREENS.criarConta=()=>page(top('Criar conta')+`<div><h1>Leve seus registros com você</h1>
      <p>Treinos, fichas, refeições, fotos e metas ficam guardados na sua conta. Outras pessoas do aplicativo não têm acesso a eles.</p></div>
    ${form(emailField()+passwordField('acPassword','Senha',true)+RULE+
      (cloud.state.invite?'<label class="ag-field">Código de convite<input id="acInvite" autocomplete="off" autocapitalize="none" maxlength="60" required></label>':'')+consents(),'Criar conta')}
    ${button('acLogin','Já tenho conta','linklike')}`);
  AFTER.criarConta=()=>submit(async()=>{
    await cloud.signup({email:byId('acEmail').value,password:byId('acPassword').value,invite:byId('acInvite')?.value,accept:accept()});
    replace('conta');
  });
  SCREENS.entrar=()=>page(top('Entrar')+form(emailField(cloud.state.email)+passwordField('acPassword','Senha'),'Entrar')+
    button('acForgot','Esqueci minha senha','linklike')+(cloud.state.linked?'':button('acSignup','Criar conta','linklike')));
  AFTER.entrar=()=>submit(async()=>{
    await cloud.login({email:byId('acEmail').value,password:byId('acPassword').value});
    replace('conta');
  });
  SCREENS.esqueci=()=>page(top('Recuperar senha')+`<p>Informe o e-mail da conta. Você receberá um link para criar uma nova senha.</p>
    ${form(emailField(cloud.state.email),'Enviar link')}`);
  AFTER.esqueci=()=>submit(async()=>{
    await cloud.api('forgot',{body:{email:byId('acEmail').value}});
    byId('acForm').outerHTML=`<div role="status"><h1>Confira seu e-mail</h1>
      <p>Se houver uma conta com esse endereço, o link chega em alguns minutos e vale por 30. Veja também a caixa de spam.</p></div>`;
  });
  SCREENS.novaSenha=()=>page(top('Nova senha')+form(passwordField('acPassword','Nova senha',true)+RULE+
    '<p>Os outros aparelhos serão desconectados.</p>','Salvar e entrar')+button('acForgot','Pedir outro link','linklike'));
  AFTER.novaSenha=({token})=>submit(async()=>{
    await cloud.reset({token,password:byId('acPassword').value});
    toast('Senha alterada.');
    replace('conta');
  });
  SCREENS.senha=()=>page(top('Alterar senha')+form(`<input type="email" autocomplete="username" value="${esc(cloud.state.email||'')}" hidden>`+
    passwordField('acCurrent','Senha atual')+passwordField('acPassword','Nova senha',true)+RULE+
    '<p>Os outros aparelhos serão desconectados.</p>','Alterar senha'));
  AFTER.senha=()=>submit(async()=>{
    await cloud.api('password',{body:{current:byId('acCurrent').value,next:byId('acPassword').value}});
    back();
    toast('Senha alterada.');
  });
  SCREENS.excluirConta=()=>page(top('Excluir conta')+`<div><h1>Excluir a conta e os dados do servidor?</h1>
      <p>Os registros e as fotos da conta serão apagados. Não é possível desfazer. As cópias de segurança do servidor vencem em até 7 dias.</p></div>
    <div>${link('acSave','salvar','Salvar uma cópia antes','Arquivo com registros e fotos')}</div>
    ${form(`<label class="ag-check"><input type="checkbox" id="acErase" checked>Apagar também deste navegador</label>`+
      passwordField('acPassword','Confirme sua senha'),'Excluir minha conta','pf-danger')}`);
  AFTER.excluirConta=()=>submit(async()=>{
    await cloud.remove(byId('acPassword').value,byId('acErase').checked);
    replace('conta');
    toast('Conta excluída.');
  });

  /* ---------- conta ---------- */
  function progress() {
    const {busy,problem,last,mode}=cloud.state;
    const waiting=cloud.pending();
    const left=waiting?count(waiting,'alteração por enviar','alterações por enviar'):'';
    if(busy)return ['Sincronizando',left];
    if(mode==='offline' || problem==='offline')return ['Sem conexão',left?left+'. O envio acontece quando a conexão voltar.':'Você pode continuar registrando.'];
    if(problem)return ['Não foi possível sincronizar',problem];
    if(waiting)return [left,'Toque em sincronizar para enviar agora.'];
    return last?['Tudo sincronizado',`Última vez em ${moment(last)}`]:['Preparando a sincronização',''];
  }
  const copies=()=>`<section><h2>Cópia em arquivo</h2>
    ${link('acSave','salvar','Salvar uma cópia','Registros e fotos deste navegador')}
    <label class="nf-entry ac-file">${icon('voltar')}<span>Restaurar de um arquivo<small>Junta a cópia aos registros atuais</small></span>
      ${icon('avancar',18)}<input type="file" id="acFile" accept=".json,application/json" aria-label="Restaurar de um arquivo"></label></section>`;
  const amounts=({sessions,meals,plans})=>[sessions&&count(sessions,'treino feito','treinos feitos'),
    plans&&count(plans,'dia planejado','dias planejados'),meals&&count(meals,'refeição','refeições')].filter(Boolean).join(', ');
  const HOME={
    local:()=>`<div><h1>Seus registros estão só neste navegador</h1>
      <p>As contas funcionam quando o NeoFit é aberto pelo endereço do servidor. Salve uma cópia aqui e restaure lá para levar seus registros.</p></div>`,
    loading:()=>'<p role="status">Conferindo sua conta…</p>',
    offline:()=>`<div><h1>Sem conexão com o servidor</h1><p>Seus registros continuam salvos neste navegador.</p></div>
      ${button('acRetry','Tentar de novo')}`,
    guest:()=>`<div><h1>Use o NeoFit em mais de um aparelho</h1>
      <p>Com uma conta, seus registros ficam guardados no servidor. Sem conta, tudo continua funcionando neste navegador.</p></div>
      ${button('acSignup','Criar conta')}${button('acLogin','Entrar','sec')}`,
    expired:()=>`<div><h1>Entre de novo</h1><p>A sessão de ${esc(cloud.state.email)} terminou. Seus registros continuam neste navegador e o envio volta quando você entrar.</p></div>
      ${button('acLogin','Entrar')}${button('acForget','Apagar deste navegador','linklike')}`,
    choice() {
      const {other,email}=cloud.state;
      if(other)return `<div><strong>${esc(email)}</strong><h1>Este navegador tem registros de outra conta</h1>
        <p>Para usar esta conta aqui, os registros da outra precisam sair deste navegador. O que ainda não foi enviado será perdido.</p></div>
        ${button('acReplace','Usar esta conta aqui')}${button('acCancel','Cancelar','sec')}`;
      const text=amounts(cloud.summary());
      return `<div><strong>${esc(email)}</strong><h1>Juntar os registros deste navegador à conta?</h1>
        <p>${text?`Encontramos ${text} aqui.`:'Encontramos registros aqui.'} Se a conta já tiver um treino planejado para o mesmo dia, vale o da conta.</p></div>
        ${button('acMerge','Juntar à minha conta')}${button('acReplace','Usar só os dados da conta','sec')}${button('acCancel','Sair desta conta','linklike')}`;
    },
    consent:()=>`<div><strong>${esc(cloud.state.email)}</strong><h1>Leia os termos para continuar</h1>
      <p>Sua conta fica pausada até o aceite. Os registros deste navegador continuam aqui.</p></div>${form(consents(),'Aceitar e continuar')}`,
    linked() {
      const {email,user,busy}=cloud.state;
      const [title,detail]=progress(), settled=title==='Tudo sincronizado';
      return `<div><strong>Conta</strong><p class="ac-email">${esc(email)}</p></div>
        ${user && !user.verified && user.canMail?`<div class="ac-note"><p>Confirme seu e-mail pelo link que enviamos.</p><button data-act="acVerify">Enviar de novo</button></div>`:''}
        <div class="nf-entry" role="status">${icon(busy?'tempo':settled?'feito':'pendente')}<span>${esc(title)}<small>${esc(detail)}</small></span></div>
        ${button('acSync','Sincronizar agora','sec')}
        <section><h2>Segurança</h2>${link('acDevices','perfil','Aparelhos conectados')}${link('acPassword','privado','Alterar senha')}</section>`;
    }
  };
  const home=()=>{const {mode,linked}=cloud.state;return linked && mode==='offline'?HOME.linked():HOME[mode]();};
  SCREENS.conta=()=>page(top('Conta e sincronização')+`<div id="acHome" class="stack">${home()}</div>
    ${copies()}
    ${['linked','consent'].includes(cloud.state.mode)?`<section><h2>Seus dados</h2>${link('acExport','lista','Exportar dados da conta','Tudo o que o servidor guarda sobre você')}
      ${link('acLogout','voltar','Sair da conta')}${link('acDelete','pendente','Excluir conta')}</section>`:''}
    <section><h2>Regras e privacidade</h2>${legal}</section>`);
  const bindConsent=()=>{if(cloud.state.mode==='consent')submit(()=>cloud.consent(accept()));};
  AFTER.conta=()=>{bindConsent();byId('acFile').onchange=e=>{const file=e.target.files[0];e.target.value='';if(file)attempt(()=>openCopy(file));};};
  let shown='';
  cloud.listen(()=>{
    if(!byId('acHome') || document.querySelector('.sheet'))return;
    // O estado muda a cada envio. Trocar só o que mudou preserva o foco e a rolagem.
    const {mode}=cloud.state;
    if(mode===shown) {
      const focused=document.activeElement?.dataset?.act;
      // O formulário em preenchimento não pode ser refeito.
      if(mode==='consent')return;
      byId('acHome').innerHTML=home();
      if(focused)byId('acHome').querySelector(`[data-act="${focused}"]`)?.focus({preventScroll:true});
    } else render('none');
    shown=mode;
  });

  /* ---------- aparelhos ---------- */
  const browserName=agent=>{
    const app=/Edg/.test(agent)?'Edge':/OPR/.test(agent)?'Opera':/Firefox/.test(agent)?'Firefox':/Chrome/.test(agent)?'Chrome':/Safari/.test(agent)?'Safari':'Navegador';
    const system=/Android/.test(agent)?'Android':/iPhone|iPad/.test(agent)?'iOS':/Windows/.test(agent)?'Windows':/Mac OS/.test(agent)?'Mac':/Linux/.test(agent)?'Linux':'';
    return app+(system?' em '+system:'');
  };
  SCREENS.aparelhos=()=>page(top('Aparelhos conectados')+'<div id="acDevices" aria-live="polite"><p>Carregando…</p></div>');
  AFTER.aparelhos=async()=>{
    const box=byId('acDevices');
    try {
      const {devices}=await cloud.api('devices');
      box.innerHTML=devices.map(d=>`<div class="nf-entry"><span>${esc(browserName(d.agent))}
        <small>${d.current?'Este aparelho':`Usado em ${moment(d.seen)}`}</small></span>
        ${d.current?'':`<button class="ac-small" data-act="acRevoke" data-id="${esc(d.id)}">Desconectar</button>`}</div>`).join('');
    } catch(error) {box.innerHTML=`<p>${esc(error.message)}</p>`;}
  };

  /* ---------- cópia em arquivo ---------- */
  const encode=blob=>new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(reader.error);
    reader.onload=()=>resolve(reader.result.slice(reader.result.indexOf(',')+1));
    reader.readAsDataURL(blob);
  });
  function decode(text) {
    const bytes=Uint8Array.from(atob(text),c=>c.charCodeAt(0));
    if(bytes[0]!==0xff || bytes[1]!==0xd8 || bytes[2]!==0xff)throw Error();
    return new Blob([bytes],{type:'image/jpeg'});
  }
  function download(blob,name) {
    const url=URL.createObjectURL(blob), a=document.createElement('a');
    a.href=url;a.download=name;
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  async function saveCopy() {
    toast('Preparando a cópia…');
    const records=[...R.decompose(read())].map(([key,value])=>({key,value:R.clean(key,value)})).filter(r=>r.value!==undefined);
    const parts=[`{"app":"neofit","format":1,"exportedAt":${Date.now()},"records":${JSON.stringify(records)},"photos":[`];
    let saved=0, absent=0;
    for(const id of Nutrition.photos(read().nutri)) {
      // Uma foto que só está na conta é baixada antes de entrar no arquivo.
      const blob=await Media.url(id).then(()=>Media.get(id)).catch(()=>null);
      if(!blob) {absent++;continue;}
      parts.push(`${saved++?',':''}{"id":${JSON.stringify(id)},"data":"`,await encode(blob),'"}');
    }
    parts.push(']}');
    download(new Blob(parts,{type:'application/json'}),`neofit-copia-${Agenda.today()}.json`);
    toast(absent?`Cópia salva sem ${count(absent,'foto indisponível','fotos indisponíveis')}.`:'Cópia salva.');
  }
  let copy=null;
  async function openCopy(file) {
    let data;
    try {data=JSON.parse(await file.text());} catch {data=null;}
    if(data?.app!=='neofit' || data.format!==1 || !Array.isArray(data.records) || !Array.isArray(data.photos))
      throw Error('Este arquivo não é uma cópia do NeoFit.');
    const records=new Map();
    let ignored=0;
    for(const item of data.records) {
      const value=R.clean(item?.key,item?.value);
      if(value)records.set(item.key,value);else if(item?.value!==null)ignored++;
    }
    const of=kind=>[...records.keys()].filter(key=>R.kind(key)===kind).length;
    const text=amounts({sessions:of('session'),plans:of('plan'),meals:of('meal')});
    copy={records,photos:data.photos};
    openSheet(`<h2>Restaurar esta cópia?</h2><p>${Number.isFinite(data.exportedAt)?`Salva em ${moment(data.exportedAt)}. `:''}${text?`Tem ${text}. `:''}
      Itens iguais serão trocados pelos da cópia. Os outros registros continuam.</p>
      ${ignored?`<p>${count(ignored,'item não pôde ser lido e ficará','itens não puderam ser lidos e ficarão')} de fora.</p>`:''}
      ${button('acRestore','Restaurar')+button('closeSheet','Cancelar','sec')}`);
  }
  async function restore() {
    const {records,photos}=copy;
    closeSheet(true);
    toast('Restaurando…');
    const wanted=new Set([...records].filter(([key])=>R.kind(key)==='meal').map(([,m])=>m.photo).filter(Boolean));
    let failed=0;
    for(const item of photos) {
      if(!wanted.has(item?.id))continue;
      let blob;
      try {blob=decode(item.data);} catch {failed++;continue;}
      try {await Media.save(item.id,blob);} catch {throw Error('Falta espaço neste navegador para as fotos. Nada foi alterado.');}
    }
    const all=R.decompose(read());
    records.forEach((value,key)=>all.set(key,value));
    if(!persist(R.compose(read(),all)))return;
    copy=null;
    cloud.touch();
    render('none');
    toast(failed?`Cópia restaurada sem ${count(failed,'foto danificada','fotos danificadas')}.`:'Cópia restaurada.');
  }

  /* ---------- ações ---------- */
  const inWorkout=()=>{
    if(!read().run)return false;
    toast('Conclua ou descarte o treino em andamento antes.');
    return true;
  };
  function confirmExit(title,text,action,label) {
    openSheet(`<h2>${title}</h2><p>${text}</p>${button('closeSheet','Cancelar','sec')+button(action,label,'pf-danger')}`,
      sheet=>sheet.querySelector('.sec').focus());
  }
  const lostText=()=>{const n=cloud.pending();return n?` ${count(n,'alteração ainda não foi enviada e será perdida','alterações ainda não foram enviadas e serão perdidas')}.`:'';};
  Object.assign(A,{
    account:()=>{shown=cloud.state.mode;go('conta');if(cloud.state.linked)cloud.sync();},
    acSignup:()=>go('criarConta'),acLogin:()=>go('entrar'),acForgot:()=>go('esqueci'),
    acPassword:()=>go('senha'),acDevices:()=>go('aparelhos'),acDelete:()=>{if(!inWorkout())go('excluirConta');},
    acRetry:()=>cloud.connect(),
    acSync:()=>cloud.sync({manual:true}),
    acMerge:()=>attempt(()=>cloud.link('merge')),
    acReplace:()=>{
      if(!inWorkout())confirmExit('Apagar os registros deste navegador?',
        `Este navegador vai mostrar só os dados da conta.${cloud.state.other?lostText():' Para guardar o que está aqui, salve uma cópia antes.'}`,'acConfirmReplace','Apagar e usar a conta');
    },
    acConfirmReplace:()=>{closeSheet(true);attempt(()=>cloud.link('replace'));},
    acCancel:()=>attempt(()=>cloud.cancelChoice()),
    acVerify:()=>attempt(async()=>{await cloud.api('verify/send',{method:'POST'});toast('E-mail enviado.');}),
    confirmEmail:token=>attempt(async()=>{
      await cloud.api('verify',{body:{token}});
      await cloud.connect();
      toast('E-mail confirmado.');
    }),
    acRevoke:el=>attempt(async()=>{await cloud.api('devices/revoke',{body:{id:el.dataset.id}});AFTER.aparelhos();}),
    acSave:()=>attempt(saveCopy),
    acRestore:()=>attempt(restore),
    acExport:()=>attempt(async()=>{
      toast('Preparando seus dados…');
      download(await cloud.api('account/export',{answer:'blob',wait:300000}),`neofit-conta-${Agenda.today()}.json`);
    }),
    acLogout:()=>{
      if(!inWorkout())confirmExit('Sair da conta?',`Os registros saem deste navegador e continuam na conta.${lostText()}`,'acConfirmLogout','Sair');
    },
    acConfirmLogout:()=>{closeSheet(true);attempt(()=>cloud.logout());},
    acForget:()=>{
      if(!inWorkout())confirmExit('Apagar os registros deste navegador?',`O que já foi enviado continua na conta.${lostText()}`,'acConfirmForget','Apagar');
    },
    acConfirmForget:()=>{closeSheet(true);attempt(()=>cloud.forget());}
  });
}
