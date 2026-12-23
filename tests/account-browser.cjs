// Conta, sincronização entre dois aparelhos, uso sem servidor, cópias e exclusão. Usa um servidor temporário.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const {accessible}=require('./audit.cjs');
const {startServer,client}=require('./server-helper.cjs');

const EMAIL='ana@exemplo.com', PASSWORD='uma frase bem comprida';
async function main() {
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge'});
  let server=await startServer();
  const {dir,port,url}=server;
  const errors=[];
  async function device(name) {
    const context=await browser.newContext({viewport:{width:390,height:844},timezoneId:'America/Sao_Paulo',reducedMotion:'reduce',acceptDownloads:true});
    await context.route('https://**',r=>r.abort());
    const page=await context.newPage();
    return tools(page,name,context);
  }
  function tools(page,name,context) {
    page.setDefaultTimeout(8000);
    page.on('pageerror',e=>{errors.push(name+': '+e.message);console.error(name,e.message);});
    page.on('console',m=>{if(/Content Security Policy/.test(m.text()) && !/fonts/.test(m.text()))errors.push(m.text());});
    const click=(act,i=0)=>page.locator(`[data-act="${act}"]`).nth(i).click();
    // As telas internas não têm a barra. Volta até uma que tenha.
    const tab=async name=>{
      while(!await page.locator('#tabbar').isVisible())await click('back');
      await page.locator(`[data-tab="${name}"]`).click();
    };
    return {page,context,click,tab,
      state:()=>page.evaluate(()=>JSON.parse(localStorage.getItem('neofit-v1'))),
      text:()=>page.locator('.body').innerText(),
      open:()=>page.goto(url),
      account:async()=>{await tab('perfil');await click('account');},
      sees:pattern=>page.waitForFunction(s=>new RegExp(s).test(document.querySelector('.body').innerText),pattern),
      check:async shot=>{
      await accessible(page,shot);
        assert.ok(await page.locator('.body').evaluate(b=>b.scrollWidth<=b.clientWidth+1),shot);
        if(process.env.NEOFIT_SHOTS)await page.screenshot({path:path.join(process.env.NEOFIT_SHOTS,shot+'.png')});
      }};
  }
  async function credentials({page},password=PASSWORD) {
    await page.fill('#acEmail',EMAIL);await page.fill('#acPassword',password);
    await page.locator('#acForm .btn').click();
  }
  async function meal({page,click,tab},text,photo) {
    await tab('nutricao');await click('nuNew');
    await page.fill('#nuDesc',text);
    if(photo) {await page.setInputFiles('#nuPhoto',path.resolve(photo));await page.waitForSelector('#nuPhotoBox img');}
    await click('nuSave');await page.waitForSelector('.nu-meal');
  }
  const synced=async d=>{await d.account();await d.click('acSync');await d.sees('Tudo sincronizado');};
  const names=async d=>Object.values((await d.state()).nutri.days).flatMap(x=>x.meals.map(m=>m.desc)).sort();
  try {
    // Uso local em arquivo: a cópia leva os registros para o endereço do servidor.
    const local=await device('local');
    await local.page.goto(pathToFileURL(path.resolve('index.html')).href);
    await local.click('tourEnd');
    await meal(local,'Do arquivo','assets/fit9.jpg');
    await local.account();await local.sees('só neste navegador');await local.check('conta-local');
    const [download]=await Promise.all([local.page.waitForEvent('download'),local.click('acSave')]);
    const copy=path.join(dir,'copia.json');
    await download.saveAs(copy);
    await local.context.close();

    const a=await device('a');
    await a.open();await a.click('tourEnd');await a.account();
    await a.sees('mais de um aparelho');await a.check('conta-visitante');
    await a.page.setInputFiles('#acFile',{name:'x.json',mimeType:'application/json',buffer:Buffer.from('{"app":"outro"}')});
    await a.page.waitForFunction(()=>/não é uma cópia/.test(document.getElementById('toast').textContent));
    await a.page.setInputFiles('#acFile',copy);
    await a.page.waitForSelector('.sheet');await a.check('conta-restaurar');await a.click('acRestore');
    await a.page.waitForFunction(()=>/restaurada/.test(document.getElementById('toast').textContent));
    assert.deepEqual(await names(a),['Do arquivo']);
    await a.tab('nutricao');
    await a.page.waitForSelector('.nu-thumb img[src^="blob:"]');

    // Cadastro com consentimento para juntar
    await a.account();await a.click('acSignup');await a.check('conta-criar');
    await a.page.fill('#acEmail',EMAIL);await a.page.fill('#acPassword','aaaaaaaaaaaa');
    assert.equal(await a.page.locator('.ac-consents input:checked').count(),0);
    for(const box of await a.page.locator('.ac-consents input').all())await box.check();await a.page.locator('#acForm .btn').click();
    await a.page.waitForSelector('#acError:not([hidden])');await a.check('conta-erro');
    await credentials(a);
    await a.sees('Juntar os registros');await a.check('conta-juntar');
    assert.equal(server.db.all('SELECT * FROM records').length,0);
    await a.click('acMerge');await a.sees('Tudo sincronizado');await a.check('conta-ligada');
    assert.equal(server.db.all('SELECT * FROM photos').length,1);
    await a.page.goto(`${url}/#confirmar=${server.code('confirmar')}`);await a.page.reload();
    await a.page.waitForFunction(()=>/confirmado/.test(document.getElementById('toast').textContent));
    assert.equal(new URL(a.page.url()).hash,'');

    // Segundo aparelho sem registros recebe tudo, inclusive a foto
    const b=await device('b');
    await b.open();await b.click('tourEnd');await b.account();await b.click('acLogin');
    await credentials(b,'senha errada mesmo');
    await b.page.waitForSelector('#acError:not([hidden])');
    await credentials(b);await b.sees('Tudo sincronizado');
    assert.deepEqual(await names(b),['Do arquivo']);
    assert.deepEqual((await b.state()).agenda,(await a.state()).agenda);
    await b.page.reload();await b.tab('nutricao');await b.page.waitForSelector('.nu-thumb img[src^="blob:"]');
    await b.account();await b.click('acDevices');await b.sees('Este aparelho');await b.check('conta-aparelhos');

    // Envio automático, sem tocar em sincronizar
    await b.page.reload();await meal(b,'Do aparelho B');
    const until=async(work,label)=>{for(let i=0;i<60;i++){if(await work())return;await new Promise(r=>setTimeout(r,200));}assert.fail(label);};
    await until(()=>server.db.all("SELECT value FROM records").some(r=>r.value?.includes('Do aparelho B')),'envio automático');
    await synced(a);
    assert.deepEqual(await names(a),['Do aparelho B','Do arquivo']);

    // Formulário aberto não é trocado por dados que chegam
    await a.page.reload();await a.tab('nutricao');await a.click('nuNew');await a.page.fill('#nuDesc','Rascunho');
    await meal(b,'Segunda do B');await synced(b);
    await a.page.evaluate(()=>dispatchEvent(new Event('online')));await a.page.waitForTimeout(600);
    assert.equal(await a.page.locator('#nuDesc').inputValue(),'Rascunho');
    await a.click('nuCancel');
    if(await a.page.locator('.sheet').count())await a.page.locator('.sheet .btn').last().click();
    await until(async()=>(await names(a)).includes('Segunda do B'),'recebimento depois do formulário');

    // Servidor fora do ar: o aplicativo abre pelo cache e os dois aparelhos continuam editando
    await a.page.evaluate(()=>navigator.serviceWorker.ready);await b.page.evaluate(()=>navigator.serviceWorker.ready);
    await synced(b);await synced(a);
    await server.stop(true);
    await a.page.reload();await b.page.reload();
    const rename=async(d,name)=>{await d.tab('perfil');await d.click('editProfile');await d.page.fill('#profileName',name);await d.click('saveProfile');};
    await rename(b,'Nome antigo');await b.page.waitForTimeout(600);
    await rename(a,'Nome novo');
    await meal(a,'Offline A','assets/fit9.jpg');await meal(b,'Offline B');
    // Um aparelho exclui e o outro edita a mesma refeição
    const edit=async(d,from,work)=>{await d.tab('nutricao');await d.page.locator('.nu-meal',{hasText:from}).click();await work();};
    await edit(a,'Segunda do B',()=>a.click('nuDelete'));
    if(await a.page.locator('.sheet').count())await a.page.locator('.sheet .btn').last().click();
    await edit(b,'Segunda do B',async()=>{await b.page.fill('#nuDesc','Segunda editada');await b.click('nuSave');});
    await a.account();await a.sees('Sem conexão');await a.check('conta-offline');
    assert.match(await a.text(),/alterações por enviar/);
    server=await startServer({dir,port});
    await synced(a);await synced(b);await synced(a);
    const expected=['Do aparelho B','Do arquivo','Offline A','Offline B','Segunda editada'];
    assert.deepEqual(await names(a),expected);
    assert.deepEqual(await names(b),expected);
    assert.equal((await a.state()).profile.name,'Nome novo');
    assert.equal((await b.state()).profile.name,'Nome novo');
    const before=server.db.get('SELECT rev FROM users').rev;
    await synced(a);await synced(b);
    assert.equal(server.db.get('SELECT rev FROM users').rev,before);

    // Uma aba parada não desfaz o que a outra salvou
    const twin=tools(await a.context.newPage(),'a2',a.context);
    await twin.open();await twin.tab('nutricao');
    await meal(a,'Da primeira aba');
    await until(async()=>/Da primeira aba/.test(await twin.text()),'atualização entre abas');
    await meal(twin,'Da segunda aba');
    await synced(twin);
    assert.ok((await names(a)).includes('Da primeira aba') && (await names(a)).includes('Da segunda aba'));
    await twin.page.close();

    // Nova senha pelo link encerra o outro aparelho, que mantém os registros
    await a.page.reload();await a.account();await a.click('acLogout');await a.check('conta-sair');await a.click('acConfirmLogout');
    await a.page.waitForFunction(()=>!localStorage.getItem('neofit-sync'));
    await a.page.waitForSelector('[data-act="tourEnd"]');
    assert.deepEqual(await names(a),[]);
    await a.click('tourEnd');await a.account();await a.click('acLogin');await a.click('acForgot');
    await a.page.fill('#acEmail',EMAIL);await a.page.locator('#acForm .btn').click();await a.sees('Confira seu e-mail');
    const token=server.code('senha');
    await a.page.goto(url+'/?x#senha='+token);
    await a.page.fill('#acPassword','outra frase bem longa');await a.check('conta-nova-senha');
    await a.page.locator('#acForm .btn').click();await a.sees('Tudo sincronizado');
    assert.equal((await names(a)).length,7);
    await b.page.reload();await b.account();await b.sees('Entre de novo');await b.check('conta-expirada');
    assert.equal((await names(b)).length,5);
    await b.click('acLogin');
    assert.equal(await b.page.locator('#acEmail').inputValue(),EMAIL);
    await credentials(b,'outra frase bem longa');await b.sees('Tudo sincronizado');
    assert.equal((await names(b)).length,7);

    // Outra conta no mesmo navegador não recebe os registros da primeira
    const other=client(url);
    await other('signup',{body:{email:'bia@exemplo.com',password:PASSWORD,accept:{terms:true,adult:true,health:true}}});
    await b.context.clearCookies();await b.page.reload();await b.account();await b.click('acLogin');
    await b.page.fill('#acEmail','bia@exemplo.com');await b.page.fill('#acPassword',PASSWORD);await b.page.locator('#acForm .btn').click();
    await b.sees('registros de outra conta');await b.check('conta-outra');
    assert.equal(await b.page.locator('[data-act="acMerge"]').count(),0);
    await b.click('acReplace');await b.click('acConfirmReplace');await b.sees('Tudo sincronizado');
    assert.deepEqual(await names(b),[]);
    assert.ok(!(await other('sync')).data.records.some(r=>r.key.startsWith('meal:')));

    // Exportação e exclusão
    const [exported]=await Promise.all([a.page.waitForEvent('download'),a.click('acExport')]);
    const data=JSON.parse(await fs.readFile(await exported.path(),'utf8'));
    assert.equal(data.account.email,EMAIL);
    assert.equal(data.records.filter(r=>r.key.startsWith('meal:')).length,7);
    assert.equal(data.photos.length,2);
    await a.click('acDelete');await a.check('conta-excluir');
    await a.page.locator('#acErase').uncheck();
    await a.page.fill('#acPassword','outra frase bem longa');await a.page.locator('#acForm .btn').click();
    await a.sees('mais de um aparelho');
    assert.equal((await names(a)).length,7);
    assert.equal(server.db.all('SELECT * FROM users').length,1);
    assert.deepEqual(errors,[]);
    console.log('OK · cópia do modo local, cadastro, dois aparelhos, offline, conflitos, abas, nova senha, troca de conta, exportação e exclusão');
  } finally {
    await browser.close();
    await server.stop();
  }
}
main().catch(e=>{console.error(e);process.exit(1);});
