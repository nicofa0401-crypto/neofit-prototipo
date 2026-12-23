// Jornadas em perfil temporário. As sessões de teste nunca entram no aplicativo distribuído.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');

async function main() {
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge'});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'America/Sao_Paulo',reducedMotion:'reduce'});
    page.setDefaultTimeout(5500);
    page.setDefaultNavigationTimeout(25000);
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    await page.route('https://**',r=>r.abort());
    await page.clock.setFixedTime(new Date('2026-12-23T15:00:00Z'));
    await page.goto(pathToFileURL(path.resolve('index.html')).href);
    const click=(name,i=0)=>page.locator(`[data-act="${name}"]`).nth(i).click();
    const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('neofit-v1')));
    const profile=()=>page.locator('[data-tab="perfil"]').click();
    const check=async name=>{
      assert.ok(await page.locator('.body').evaluate(b=>b.scrollWidth<=b.clientWidth+1),name);
      if(process.env.NEOFIT_SHOTS)await page.screenshot({path:path.join(process.env.NEOFIT_SHOTS,name+'.png')});
    };
    await click('tourEnd');await profile();await check('perfil-vazio');
    assert.doesNotMatch(await page.locator('.body').innerText(),/Rafa|Nível|Seguidores/);
    await click('progress');await click('back');await click('editProfile');
    await page.fill('#profileName','Pedro Sousa');
    await page.fill('#profileBio','Treino de força <teste>');
    await click('saveProfile');
    await click('psub');await click('star',1);await click('favorites');
    assert.equal(await page.locator('[data-act="useSaved"]').count(),1);
    await click('back');await click('guide');await click('intro');await click('back');await click('back');
    await page.evaluate(()=>{
      const s=JSON.parse(localStorage.getItem('neofit-v1'));
      const days=['2026-11-17','2026-11-24','2026-12-01','2026-12-08','2026-12-15','2026-12-22','2026-12-23'];
      const weights=[40,40,42.5,42.5,45,45,90];
      s.sessions=days.map((day,i)=>({day,id:'run'+i,title:'Peito',partial:i===6,startedAt:Date.parse(day),track:true,durationMs:180000,
        log:[{i:0,n:'Supino reto',eq:'barra',reps:10,kg:weights[i],set:1},{i:1,n:'Tríceps',eq:'polia',reps:12,kg:25,set:1}]})).reverse();
      localStorage.setItem('neofit-v1',JSON.stringify(s));
    });
    await page.reload();await profile();await check('perfil');
    assert.match(await page.locator('.nf-stats').innerText(),/6 sem/);
    assert.match(await page.locator('.pf-person').innerText(),/<teste>/);
    await click('editProfile');await page.fill('#profileBio','Treino de força e mobilidade');
    await click('saveProfile');await check('perfil-exemplo');
    await click('myPosts');await click('newPost');
    await page.fill('#npt','Treino da manhã');await click('publish');
    assert.equal(await page.locator('.pf-post p').innerText(),'Treino da manhã');
    await click('back');
    await click('awards');await check('conquistas');
    assert.match(await page.locator('.body').innerText(),/4 semanas seguidas/);
    await click('back');await click('progress');await check('progresso');
    assert.equal(await page.locator('.pf-peak').innerText(),'45 kg');
    assert.equal(await page.locator('.pf-delta').innerText(),'+5 kg');
    await click('period',1);await click('period',2);await check('ano');
    await page.selectOption('#lift','1');assert.equal(await page.locator('.pf-peak').innerText(),'25 kg');
    await page.selectOption('#lift','0');await click('period',0);
    await click('details');await click('review');await click('correct');
    await page.fill('#kg','47,5');await click('applyEdit');await click('back');await click('back');
    assert.equal(await page.locator('.pf-peak').innerText(),'47,5 kg');
    await page.setViewportSize({width:320,height:640});await check('progresso-compacto');
    await click('back');await click('config');await check('ajustes');
    const before=await state();
    for(const key of ['nutri','comu','series'])await page.locator('[data-k="'+key+'"]').click();
    await click('privacy');await check('privacidade');
    await page.locator('[value="Só amigos"]').check();await click('back');
    assert.equal((await state()).privacy,'Privado');
    await click('privacy');await page.locator('[value="Só amigos"]').check();await click('savePrivacy');
    await click('back');await check('perfil-compacto');
    assert.equal(await page.locator('[data-tab]').count(),2);
    assert.equal(await page.locator('[data-act=myPosts]').count(),0);
    await page.reload();await profile();
    const after=await state();
    assert.deepEqual(after.sessions,before.sessions);
    assert.deepEqual(after.nutri,before.nutri);
    assert.deepEqual(after.chats,before.chats);
    assert.deepEqual(after.posts,before.posts);
    assert.equal(after.privacy,'Só amigos');
    await click('psub');await click('favorites');
    assert.equal(await page.locator('[data-act=useSaved]').count(),1);
    await click('back');await click('config');await click('bell');await click('back');
    await click('reset');await check('reiniciar');await page.locator('.sheet .sec').click();
    assert.deepEqual((await state()).sessions,before.sessions);
    await click('reset');await click('confirmReset');
    await page.waitForSelector('[data-act=tourEnd]');
    assert.deepEqual((await state()).sessions,[]);
    assert.deepEqual(errors,[]);
    console.log('OK · perfil, progresso após correção, favoritos, preferências, privacidade e reinício isolado');
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
