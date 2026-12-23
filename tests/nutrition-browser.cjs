// Jornada do diário alimentar em perfil temporário, com fotos no IndexedDB.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const {accessible}=require('./audit.cjs');

async function main() {
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge'});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'America/Sao_Paulo',reducedMotion:'reduce'});
    page.setDefaultTimeout(6000);
    page.setDefaultNavigationTimeout(25000);
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    await page.route('https://**',r=>r.abort());
    await page.clock.setFixedTime(new Date('2027-01-01T19:20:00Z'));
    await page.goto(pathToFileURL(path.resolve('index.html')).href);
    const click=(name,i=0)=>page.locator(`[data-act="${name}"]`).nth(i).click();
    const nutri=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('neofit-v1')).nutri);
    const text=()=>page.locator('.body').innerText();
    const toast=()=>page.locator('#toast').innerText();
    const diary=()=>page.locator('[data-tab="nutricao"]').click();
    const stored=()=>page.evaluate(()=>new Promise((resolve,reject)=>{
      const open=indexedDB.open('neofit-media',1);
      open.onerror=()=>reject(open.error);
      open.onsuccess=()=>{
        const all=open.result.transaction('photos').objectStore('photos').getAll();
        all.onsuccess=()=>{open.result.close();resolve(all.result.map(p=>({id:p.id,type:p.blob.type,size:p.blob.size})));};
      };
    }));
    const check=async name=>{
      await accessible(page,name);
      assert.ok(await page.locator('.body').evaluate(b=>b.scrollWidth<=b.clientWidth+1),name);
      if(process.env.NEOFIT_SHOTS)await page.screenshot({path:path.join(process.env.NEOFIT_SHOTS,name+'.png')});
    };
    const loaded=selector=>page.waitForFunction(s=>{const i=document.querySelector(s);return i?.complete && i.naturalWidth>0;},selector);
    const today='2027-01-01', past='2026-12-29';

    await click('tourEnd');await diary();await check('nutricao-vazia');
    assert.doesNotMatch(await text(),/Ovos|frango/);
    assert.equal(await page.locator('.dates button:disabled').count(),2);

    // Registro com foto e valores
    await click('nuNew');
    assert.equal(await page.locator('#nuType').inputValue(),'Lanche');
    assert.equal(await page.locator('#nuTime').inputValue(),'16:20');
    await click('nuSave');
    assert.match(await toast(),/Escreva/);
    await page.setInputFiles('#nuPhoto',{name:'nota.txt',mimeType:'image/png',buffer:Buffer.from('texto')});
    await page.waitForFunction(()=>/abrir a imagem/.test(document.getElementById('toast').textContent));
    await page.setInputFiles('#nuPhoto',path.resolve('assets/fit9.jpg'));
    await loaded('#nuPhotoBox img');
    await page.fill('#nuDesc','Iogurte com banana <b>e granola</b>');
    await click('nuValues');
    await page.fill('[data-value=kcal]','abc');await click('nuApplyValues');
    assert.match(await toast(),/Energia/);
    await page.fill('[data-value=kcal]','1.240');await page.fill('[data-value=prot]','12,5');
    await check('nutricao-valores');await click('nuApplyValues');
    assert.equal(await page.locator('#nuDesc').inputValue(),'Iogurte com banana <b>e granola</b>');
    await loaded('#nuPhotoBox img');await check('nutricao-registro');
    assert.equal((await stored()).length,0);
    await click('nuSave');await page.waitForSelector('.nu-meal');
    await page.reload();await diary();await loaded('.nu-thumb img[src^="blob:"]');
    let photos=await stored();
    assert.equal(photos.length,1);
    assert.equal(photos[0].type,'image/jpeg');
    assert.equal((await nutri()).days[today].meals[0].photo,photos[0].id);
    assert.equal((await nutri()).days[today].meals[0].kcal,1240);
    assert.match(await text(),/<b>e granola<\/b>/);

    // Segunda refeição do mesmo tipo, cancelamento e troca de foto
    await click('nuNew');await page.selectOption('#nuType','Lanche');
    await page.fill('#nuDesc','Fruta');await page.fill('#nuTime','10:00');await click('nuSave');
    await page.waitForSelector('.nu-meal >> nth=1');
    assert.match(await text(),/1 refeição sem calorias/);
    await click('nuEdit',1);await page.fill('#nuDesc','Outra coisa');await click('nuCancel');
    await page.locator('.sheet [data-act=closeSheet].btn').click();
    await click('nuDropPhoto');await click('nuCancel');await click('nuDiscard');
    assert.deepEqual((await stored()).map(p=>p.id),[photos[0].id]);
    await click('nuEdit',1);await page.setInputFiles('#nuPhoto',path.resolve('assets/fit5.jpg'));
    await loaded('#nuPhotoBox img');await page.waitForSelector('#nuPhotoBox img[src^="blob:"]');
    await page.waitForFunction(()=>!document.querySelector('#nuPhotoBox [data-photo]'));
    await click('nuSave');await page.waitForSelector('.nu-meal');
    await page.waitForTimeout(150);
    const swapped=await stored();
    assert.equal(swapped.length,1);
    assert.notEqual(swapped[0].id,photos[0].id);

    // Outro dia pelo calendário
    const frozen=(await nutri()).days[today];
    await click('nuCalendar');await check('nutricao-calendario');await click('nuMonth');
    await page.locator(`[data-key="${past}"]`).click();await click('nuOpenDay');
    assert.match(await text(),/Nenhuma refeição registrada neste dia/);
    await click('nuNew');assert.equal(await page.locator('#nuTime').inputValue(),'');
    await page.selectOption('#nuType','Almoço');
    assert.equal(await page.locator('[data-act=nuSave]').innerText(),'Salvar almoço de terça');
    await page.fill('#nuDesc','Arroz e feijão');await click('nuSave');
    await page.waitForSelector('.nu-meal');
    assert.deepEqual((await nutri()).days[today],frozen);

    // Bebidas do dia selecionado
    await click('nuDrink');await page.locator('[data-type="Chá"]').click();
    await page.selectOption('#nuMl','300');await click('nuCount',1);await check('nutricao-bebida');
    assert.equal(await page.locator('[data-act=nuSaveDrink]').innerText(),'Adicionar 600 ml de chá');
    await click('nuSaveDrink');
    assert.match(await text(),/600 ml de 2\.000 ml · 2,4 copos/);
    await click('nuDrinks');await loaded('.nf-entry .symbol');await check('nutricao-bebidas');await click('nuEditDrink');
    await click('nuCount',0);await click('nuSaveDrink');
    assert.equal((await nutri()).days[past].drinks[0].count,1);
    await click('nuEditDrink');await click('nuDeleteDrink');
    assert.deepEqual((await nutri()).days[past].drinks,[]);
    await click('back');await click('nuToday');
    await click('nuDrink');for(let i=0;i<4;i++)await click('nuCount',1);await click('nuSaveDrink');

    // Fase, metas e dieta própria valem a partir de hoje
    await click('nuPhase');await page.locator('[value=cutting]').check();await check('nutricao-fase');
    await click('nuPickedGoals');await page.fill('[data-value=kcal]','2.000');await page.fill('[data-value=prot]','150');
    await page.fill('[data-value=cups]','10');await check('nutricao-metas');await click('nuSaveGoals');
    assert.equal(await page.locator('[value=cutting]').isChecked(),true);
    await click('nuChoose');
    assert.match(await text(),/1\.240 de 2\.000 kcal\s+Faltam 760 kcal/);
    await check('nutricao-diario');
    await click('nuPhase');await click('nuNewDiet');await click('nuSaveDiet');
    assert.match(await toast(),/nome/);
    await page.fill('#nuDietName','Meu plano');await page.fill('[data-value=kcal]','1200');
    await page.fill('[data-value=carb]','180');await page.fill('#nuDietNotes','Revisar no fim do mês.');
    await check('nutricao-dieta');await click('nuSaveDiet');await check('nutricao-fase-dieta');await click('back');
    assert.match(await text(),/40 kcal acima da meta/);
    await page.locator(`.dates [data-key="${past}"]`).click();
    assert.match(await text(),/Sem fase/);
    assert.doesNotMatch(await text(),/1\.200/);
    await click('nuToday');
    await click('nuPhase');await click('nuEditDiet');await click('nuAskDiet');await click('nuRemoveDiet');
    await click('back');assert.match(await text(),/Sem fase/);

    // Tela compacta e exclusão
    await page.setViewportSize({width:320,height:640});await check('nutricao-compacta');
    await click('nuEdit',1);await check('nutricao-registro-compacto');await click('nuDelete');await check('nutricao-excluir');
    await page.locator('.sheet .sec').click();await click('nuDelete');await click('nuConfirmDelete');
    await page.waitForFunction(()=>document.querySelectorAll('.nu-meal').length===1);
    await page.waitForTimeout(150);
    assert.equal((await stored()).length,0);

    // Falha de gravação mantém o rascunho e não deixa foto sobrando
    await click('nuNew');await page.fill('#nuDesc','Jantar em casa');
    await page.setInputFiles('#nuPhoto',path.resolve('assets/fit9.jpg'));await page.waitForSelector('#nuPhotoBox img');
    const kept=await nutri();
    await page.evaluate(()=>{window.original=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('QuotaExceededError');};});
    await click('nuSave');
    await page.waitForFunction(()=>/salvar/.test(document.getElementById('toast').textContent));
    assert.equal(await page.locator('#nuDesc').inputValue(),'Jantar em casa');
    await page.waitForTimeout(150);
    assert.deepEqual(await nutri(),kept);
    assert.equal((await stored()).length,0);
    await page.evaluate(()=>{Storage.prototype.setItem=window.original;});
    await click('nuSave');await page.waitForSelector('.nu-meal >> nth=1');
    assert.equal((await stored()).length,1);

    // Recomeçar apaga também as fotos
    await page.locator('[data-tab="perfil"]').click();await click('config');await click('reset');await click('confirmReset');
    await page.waitForSelector('[data-act=tourEnd]');
    assert.equal((await stored()).length,0);
    assert.deepEqual((await nutri()).days,{});
    assert.deepEqual(errors,[]);
    console.log('OK · diário por data, fotos após recarga, valores, bebidas, fases, dietas, exclusão e falha de gravação');
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
