// Biblioteca com demonstração, série por tempo, sono, importação e avisos. Usa um servidor temporário.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const {accessible}=require('./audit.cjs');
const {startServer}=require('./server-helper.cjs');

async function main() {
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge'});
  const pushed=[], server=await startServer({pushRequest:async url=>{pushed.push(url);return new Response(null,{status:201});}});
  const errors=[];
  try {
    const context=await browser.newContext({viewport:{width:390,height:844},timezoneId:'America/Sao_Paulo',locale:'pt-BR',permissions:['notifications']});
    await context.route('https://**',r=>r.abort());
    const page=await context.newPage();
    page.setDefaultTimeout(6000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(/Content Security Policy/.test(m.text()) && !/fonts/.test(m.text()))errors.push(m.text());});
    // O serviço de avisos do navegador não existe no teste. O restante do caminho é real.
    await page.addInitScript(()=>{
      const bytes=text=>Uint8Array.from(atob(text.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
      let current=null;
      PushManager.prototype.getSubscription=async()=>current;
      PushManager.prototype.subscribe=async({applicationServerKey})=>current={options:{applicationServerKey:applicationServerKey.buffer},unsubscribe:async()=>{current=null;return true;},
        toJSON:()=>({endpoint:'https://fcm.googleapis.com/fcm/send/teste',keys:{p256dh:'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',auth:'BTBZMqHH6r4Tts7J_aSIgg'}})};
      window.beeps=0;
      const start=OscillatorNode.prototype.start;
      OscillatorNode.prototype.start=function(...a) {window.beeps++;return start.apply(this,a);};
    });
    const click=(act,extra='')=>page.locator(`[data-act="${act}"]${extra}`).first().click();
    const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('neofit-v1')));
    const text=()=>page.locator('.sheet,.body').last().innerText();
    const check=async name=>{
      // A tela nova entra com uma animação curta.
      await page.waitForTimeout(350);
      await accessible(page,name);
      assert.ok(await page.locator('.body').evaluate(b=>b.scrollWidth<=b.clientWidth+1),name+' excedeu a largura');
      if(process.env.NEOFIT_SHOTS)await page.screenshot({path:path.join(process.env.NEOFIT_SHOTS,'extra-'+name+'.png')});
    };
    await page.goto(server.url);
    await click('tourEnd');

    // Biblioteca: busca em inglês, demonstração e exercício por tempo.
    await click('goMontar');await page.fill('#planTitle','Core');await click('goAdd');
    assert.equal(await page.locator('.ag-find').count(),153);
    await check('biblioteca');
    await page.fill('#searchExercise','bench press');
    assert.match(await page.locator('#matches').innerText(),/Supino reto/);
    await page.fill('#searchExercise','agachamento livre');await click('demo');
    const moves=await page.evaluate(async()=>{
      const read=()=>document.querySelector('.dm-stage .dm-body').innerHTML, seen=new Set();
      for(let i=0;i<6;i++) {seen.add(read());await new Promise(done=>setTimeout(done,120));}
      return seen.size>3;
    });
    assert.ok(moves,'a figura precisa se mover');
    await check('demonstracao');
    await click('demoAgain');await click('closeSheet','.close');
    await page.fill('#searchExercise','prancha');await click('pick','[aria-pressed=false]');
    await page.fill('#searchExercise','supino reto');await click('pick','[aria-pressed=false]');await click('addPicked');
    assert.match(await text(),/3 × 30 s · peso do corpo · 90 s/);
    await click('editExercise');
    await page.fill('#sets','1');await page.fill('#restSeconds','5');await check('exercicio-tempo');await click('applyExercise');
    await click('saveWorkout');await click('start');
    assert.equal(await page.getByLabel('Aumentar carga em kg').count(),0);
    await page.getByLabel('Aumentar segundos').click();
    await check('serie-tempo');
    await click('complete');
    assert.equal((await state()).run.log[0].unit,'s');
    // O fim do descanso toca o som e volta para a série.
    await page.waitForSelector('.active-run',{timeout:9000});
    assert.equal(await page.evaluate(()=>window.beeps),3);
    await click('correct');
    assert.equal(await page.locator('#kg').count(),0);
    await page.fill('#reps','40');await click('applyEdit');
    assert.equal((await state()).run.log[0].reps,40);
    await click('pause');await click('confirmPartial');await click('partial');await click('today');

    // Sono: dois toques bastam e o que não foi informado fica vazio.
    await click('checkin');await check('checkin');
    await page.getByLabel('Aumentar sono').click();await page.getByLabel('Aumentar sono').click();
    await click('level','[data-key=energy][data-i="4"]');await click('saveCheckin');
    assert.deepEqual(Object.values((await state()).recovery),[{sleep:465,energy:4,soreness:null}]);
    await page.evaluate(()=>{
      const s=JSON.parse(localStorage.getItem('neofit-v1'));
      for(let i=1;i<14;i++)if(i!==5)s.recovery[Agenda.shift(Agenda.today(),-i)]={sleep:300+i*37%200,energy:i%3+2,soreness:i%4+1};
      localStorage.setItem('neofit-v1',JSON.stringify(s));
    });
    await page.reload();await check('treino-hoje');
    await click('recovery');await check('recuperacao');
    assert.equal(await page.locator('.pf-chart rect').count(),13);
    await click('back');

    // Importação: erro claro, unidade obrigatória, repetição marcada e desfazer.
    await click('history');await click('importer');await check('importar');
    await page.setInputFiles('#imFiles',{name:'foto.jpg',mimeType:'image/jpeg',buffer:Buffer.from('x')});
    await page.waitForSelector('#imError:visible');
    assert.match(await page.locator('#imError').innerText(),/não é aceito/);
    const strong='Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds\n2026-11-02 18:00:00,<b>Peito</b>,1h,Bench Press (Barbell),1,100,8,0,0\n2026-11-02 18:00:00,<b>Peito</b>,1h,Bench Press (Barbell),W,40,8,0,0\n2026-11-04 18:00:00,Pernas,50m,Squat (Barbell),1,200,5,0,0\n';
    const run='Tipo de atividade,Data,Título,Distância,Calorias,Tempo,FC Média\nCorrida,2026-11-05 06:10:00,Corrida no parque,"8,40",612,00:46:10,152\n';
    await page.setInputFiles('#imFiles',[{name:'strong.csv',mimeType:'text/csv',buffer:Buffer.from(strong)},{name:'Activities.csv',mimeType:'text/csv',buffer:Buffer.from(run)}]);
    await page.waitForSelector('#imSave');await check('conferir');
    assert.match(await text(),/3 treinos encontrados[\s\S]*1 série de aquecimento ficou de fora/);
    await click('importSave');
    assert.equal((await state()).sessions.length,1);
    await click('importUnit','[data-k=lb]');await click('importSave');
    assert.match(await text(),/<b>Peito<\/b>/);
    let sessions=(await state()).sessions;
    assert.equal(sessions.length,4);
    assert.equal(sessions.find(s=>s.title==='<b>Peito</b>').log[0].kg,45.36);
    await check('historico');
    await page.getByText('Corrida no parque').click();await check('atividade');
    assert.match(await text(),/8,4 km[\s\S]*152 bpm[\s\S]*Importado de Lista de atividades/);
    assert.equal(await page.locator('[data-act=review]').count(),0);
    await click('importRemove');await click('importRemoveConfirm');
    assert.equal((await state()).sessions.length,3);
    await click('importer');
    await page.setInputFiles('#imFiles',{name:'strong.csv',mimeType:'text/csv',buffer:Buffer.from(strong)});
    await page.waitForSelector('#imSave');
    assert.match(await text(),/2 treinos já estavam no histórico/);
    assert.ok(await page.locator('#imSave').isDisabled());
    await click('back');await click('importUndo');await click('importUndoConfirm');
    assert.equal((await state()).sessions.length,1);

    // Avisos: precisam de conta, guardam o horário e param ao sair.
    while(!await page.locator('#tabbar').isVisible())await click('back');
    await page.locator('[data-tab=perfil]').click();await click('config');await click('alerts');await check('avisos');
    assert.match(await text(),/Entre em uma conta/);
    await click('alert','[data-k=vibrate]');
    assert.equal(await page.locator('[data-k=vibrate]').getAttribute('aria-checked'),'false');
    await page.evaluate(()=>fetch('api/signup',{method:'POST',headers:{'X-NeoFit':'1','Content-Type':'application/json'},
      body:JSON.stringify({email:'ana@exemplo.com',password:'uma frase bem comprida',accept:{terms:true,adult:true,health:true}})}));
    await page.reload();await page.locator('[data-tab=perfil]').click();await click('account');
    await click('acMerge');
    await page.waitForFunction(()=>/Tudo sincronizado/.test(document.querySelector('.body').innerText));
    await click('back');await click('config');await click('alerts');
    await page.waitForSelector('[data-act=alertsOn]');await click('alertsOn');
    await page.waitForSelector('#alertTime');await check('avisos-ligados');
    await page.fill('#alertTime','06:30');
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('neofit-avisos')).minute===390);
    assert.deepEqual({...server.db.get('SELECT zone,minute,messages FROM push')},{zone:'America/Sao_Paulo',minute:390,messages:1});
    await click('alert','[data-k=train]');await page.waitForSelector('#alertTime',{state:'detached'});
    assert.equal(server.db.get('SELECT minute FROM push').minute,null);

    // O service worker mostra o aviso recebido.
    const cdp=await context.newCDPSession(page);
    let registration;
    cdp.on('ServiceWorker.workerRegistrationUpdated',e=>{registration??=e.registrations[0]?.registrationId;});
    await cdp.send('ServiceWorker.enable');
    await page.waitForTimeout(300);
    await cdp.send('ServiceWorker.deliverPushMessage',{origin:server.url,registrationId:registration,data:JSON.stringify({title:'Treino de hoje',body:'Core · 2 exercícios',open:'treino',tag:'treino'})});
    await page.waitForFunction(async()=>(await (await navigator.serviceWorker.ready).getNotifications()).some(n=>n.title==='Treino de hoje' && n.data.open==='treino'));
    await page.evaluate(()=>navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{open:'treino'}})));
    await page.waitForSelector('.home');
    await page.locator('[data-tab=perfil]').click();await click('config');await click('alerts');await click('alertsOff');
    await page.waitForSelector('[data-act=alertsOn]');
    assert.equal(server.db.get('SELECT COUNT(*) n FROM push').n,0);
    assert.deepEqual(errors,[]);
    console.log('OK · biblioteca, demonstração, série por tempo, sono, importação e avisos');
  } finally {
    await browser.close();
    await server.stop();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
