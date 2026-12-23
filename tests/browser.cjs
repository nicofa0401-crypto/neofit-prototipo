// Teste de jornada em um contexto isolado do Playwright.
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
const {accessible} = require('./audit.cjs');

async function main() {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge'});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
    page.setDefaultTimeout(6000); page.setDefaultNavigationTimeout(20000);
    const errors = [];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    await page.route('https://**',r=>r.abort());
    await page.goto(pathToFileURL(path.resolve('index.html')).href);
    const action = name => page.locator('[data-act="'+name+'"]').first().click();
    const state = () => page.evaluate(()=>JSON.parse(localStorage.getItem('neofit-v1')));
    const check = async name=>{
      await accessible(page,name);
      const horizontal = await page.locator('.body').evaluate(b=>b.scrollWidth-b.clientWidth);
      assert.ok(horizontal<=1,name+' excedeu a largura');
      if (process.env.NEOFIT_SHOTS) await page.screenshot({path:path.join(process.env.NEOFIT_SHOTS,name+'.png')});
    };
    await check('inicio');
    await action('intro');await action('back');
    await action('tourEnd');await check('treino');
    // O primeiro dia começa vazio. A ficha vem de um modelo e as cargas começam em zero.
    assert.deepEqual((await state()).agenda,{});
    await action('savedPlans');await action('useSaved');await action('applyTemplate');await action('saveWorkout');
    assert.ok(Object.values((await state()).agenda)[0].ex.every(e=>e.kg===0));
    await action('trail');await check('trilha');await action('today');
    for(const tab of ['nutricao','comunidade','perfil','treino']) await page.locator('[data-tab="'+tab+'"]').click();
    await action('start');await check('serie');
    await page.getByLabel('Aumentar carga em kg').click();
    await action('complete');await check('descanso');
    await page.getByText('+15 s',{exact:true}).click();
    assert.ok((await state()).run.restTotal>=100);
    await action('pause');await action('today');await page.reload();
    await action('resume');await action('skip');await check('segunda');
    await action('correct');await page.locator('#kg').fill('43,5');await action('applyEdit');
    assert.equal((await state()).run.log[0].kg,43.5);
    await action('pause');await action('confirmPartial');await action('partial');
    assert.equal((await state()).sessions[0].partial,true);
    await action('today');await action('start');await action('pause');
    await action('confirmDiscard');await action('discard');
    assert.equal((await state()).run,null);
    assert.equal((await state()).sessions.length,1);
    await page.setViewportSize({width:320,height:640});await check('compacto');
    await action('start');await check('compacto-serie');
    const sets=(await state()).run.plan.reduce((n,x)=>n+x.sets,0);
    for(let i=0;i<sets;i++){
      await action('complete');
      if(i<sets-1) await action('skip');
    }
    await check('resumo');
    await action('review');await action('correct');await page.locator('#reps').fill('13');
    await action('applyEdit');await page.reload();
    await action('history');await action('details');await action('review');
    assert.equal((await state()).sessions[0].log[0].reps,13);
    assert.equal((await state()).sessions[0].log.length,sets);
    await page.reload();
    await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('QuotaExceededError')}});
    await action('start');
    assert.match(await page.locator('#toast').innerText(),/salvar/);
    assert.equal((await state()).run,null);
    assert.deepEqual(errors,[]);
    console.log('OK · jornada de treino, retomada, histórico, correção, falha de gravação e navegação');
  } finally {await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
