// Navegador isolado com datas controladas. As sessões abaixo só existem durante este teste.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const {accessible}=require('./audit.cjs');

async function main(){
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'America/Sao_Paulo',reducedMotion:'reduce'});
    page.setDefaultTimeout(7000);
    page.setDefaultNavigationTimeout(25000);
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    await page.route('https://**',r=>r.abort());
    await page.clock.setFixedTime(new Date('2026-12-23T15:00:00Z'));
    await page.goto(pathToFileURL(path.resolve('index.html')).href);
    const click=(name,i=0)=>page.locator(`[data-act="${name}"]`).nth(i).click();
    const check=async name=>{
      await accessible(page,name);
      const el=page.locator('.screen');
      assert.ok(await el.evaluate(n=>n.scrollWidth<=n.clientWidth+1 && n.scrollHeight<=n.clientHeight+1),name);
      if(process.env.NEOFIT_SHOTS)await page.screenshot({path:path.join(process.env.NEOFIT_SHOTS,name+'.png')});
    };
    const scene=async i=>{
      await page.waitForSelector(`[data-scene="${i}"] canvas[data-ready]`);
      await check('cena'+i);
    };
    const open=async()=>{
      await page.locator('[data-tab="perfil"]').click();
      await click('archive');
    };
    await click('tourEnd');await open();await click('viewMonth');
    assert.match(await page.locator('.rc h1').innerText(),/Sem treinos/);
    await page.evaluate(()=>{
      const s=JSON.parse(localStorage.getItem('neofit-v1'));
      s.profile={name:'Rafa',bio:'Treino de força'};
      const days=[2,3,5,6,9,11,12,14,16,17,19,20,23,25,27,28];
      const series=(n,kg,reps)=>({n,eq:'barra',kg,reps,set:1,i:0});
      const session=(day,i,log,durationMs)=>({day,id:'id'+i,title:'Força',startedAt:Date.parse(day),track:true,partial:false,durationMs,log});
      s.sessions=Array.from({length:14},(_,i)=>session('2026-10-'+String(i+1).padStart(2,'0'),30+i,
        [series('Supino reto',40,10),series('Agachamento livre',70,8),series('Stiff',55,10)],(i===0?44:47)*60000));
      days.forEach((d,i)=>{
        const log=i%2?[series('Supino reto',42.5,10)]:[series('Agachamento livre',80,8)];
        if(i%3===0)log.push(series('Stiff',60,10));
        if(i===0)log.push(series('Supino reto',42.5,10));
        s.sessions.push(session('2026-11-'+String(d).padStart(2,'0'),i,log,2850000));
      });
      localStorage.setItem('neofit-v1',JSON.stringify(s));
    });
    await page.reload();await open();await check('arquivo');
    await click('viewMonth');await scene(0);
    await click('rcStart');await scene(1);
    assert.equal(await page.locator('.rc-play').count(),0);
    for(let i=2;i<=5;i++){
      await click('rcNext');await scene(i);
      await click('rcDetails');
      await check('detalhe'+i);
      if(i===2)assert.equal(await page.locator('.hit').count(),16);
      if(i===3)assert.equal(await page.locator('.rc .nf-entry').count(),3);
      if(i===4)assert.match(await page.locator('.rc-rank').first().innerText(),/Supino/);
      if(i===5)assert.match(await page.locator('table').innerText(),/12 h 40 min/);
      await click('back');await scene(i);
    }
    await click('shareRecap');await check('opcoes');
    const download=async full=>{
      await click('rcPreview');await page.waitForSelector('#poster + small + button:enabled');
      await check(full?'preview-cargas':'preview-privado');
      const [file]=await Promise.all([page.waitForEvent('download'),click('savePoster')]);
      const bytes=await fs.readFile(await file.path());
      assert.equal(bytes.readUInt32BE(16),1080);
      assert.equal(bytes.readUInt32BE(20),1920);
      assert.equal(bytes.toString('ascii',1,4),'PNG');
      if(process.env.NEOFIT_SHOTS)await file.saveAs(path.join(process.env.NEOFIT_SHOTS,file.suggestedFilename()));
      await click('back');
      return bytes;
    };
    const hidden=await download(false);
    await click('rcWeights');
    const withRecords=await download(true);
    assert.notDeepEqual(hidden,withRecords);
    await click('back');await click('replay');await scene(0);await click('back');
    await page.setViewportSize({width:320,height:640});
    await page.locator('[data-act=viewMonth][data-i="1"]').click();
    await click('rcJump',5);await page.waitForSelector('canvas[data-ready]');await check('compacto-recap');
    await page.locator('.rc-tap').click();
    assert.match(await page.locator('.rc h1').innerText(),/Sem comparação/);
    await click('back');await click('back');
    await page.emulateMedia({reducedMotion:'no-preference'});
    await click('viewMonth');await click('rcStart');await click('rcToggle');
    assert.equal(await page.locator('.rc-play').getAttribute('aria-label'),'Reproduzir');
    await click('rcToggle');
    await page.waitForSelector('[data-scene="2"]',{timeout:15000});
    await click('back');
    assert.deepEqual(errors,[]);
    console.log('OK · seis cenas, arquivo, pausa, avanço, detalhes e dois PNGs em 1080 × 1920');
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
