// Percorre as telas com dados reais de uso e confere nomes, contraste, alvos, títulos, largura e teclado.
const {chromium}=require('playwright');
const path=require('node:path');
const fs=require('node:fs/promises');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {startServer}=require('./server-helper.cjs');
const {audit}=require('./audit.cjs');

async function main() {
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge'});
  const server=await startServer(), found=new Map();
  let visited=0, failed=false;
  try {
    const bia=await server.member('bia'), ana=await server.member('ana');
    for(const [a,b] of [[ana,bia],[bia,ana]])await a('social/follow',{body:{user:b.id,on:true}});
    const send=async(call,path,body)=>{
      const answer=await call('social/'+path,{body});
      assert.equal(answer.status,200,path+' '+JSON.stringify(answer.data));
      return answer.data;
    };
    const post=randomUUID();
    await send(bia,'post',{id:post,text:'Treino de hoje feito',audience:'public'});
    await send(bia,'comment',{id:randomUUID(),post,text:'Primeiro comentário'});
    await send(ana,'report',{kind:'post',target:post,reason:'spam',note:''});
    const {chat}=await send(bia,'chat/direct',{user:ana.id});
    await send(bia,'chat/send',{id:randomUUID(),chat,text:'Oi, Ana'});
    server.db.run("UPDATE users SET role='moderator' WHERE id=?",ana.id);
    const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',timezoneId:'America/Sao_Paulo'});
    await context.route('https://**',r=>r.abort());
    const page=await context.newPage();
    page.setDefaultTimeout(8000);
    page.on('pageerror',()=>{failed=true;});
    const look=async where=>{
      visited++;
      for(const text of await page.evaluate(audit))found.set(text,[...(found.get(text)||[]),where]);
    };
    const click=(act,i=0)=>page.locator(`[data-act="${act}"]`).nth(i).click();
    await page.goto(server.url);await look('tour');
    await click('tourEnd');
    await click('savedPlans');await click('useSaved');await look('editor');
    await page.keyboard.press('Escape');
    if(await page.locator('[data-act="applyTemplate"]').count())await click('applyTemplate');
    await click('saveWorkout');await click('start');await look('execucao');
    await click('pause');await look('pausa');
    await page.evaluate(()=>{persist({...JSON.parse(localStorage.getItem('neofit-v1')),run:null});go('config');});
    await click('install');await look('painel');
    // O teclado fica preso no painel, Escape fecha e o foco volta para quem abriu.
    assert.equal(await page.evaluate(()=>document.getElementById('view').inert),true);
    for(let i=0;i<12;i++) {
      await page.keyboard.press('Tab');
      assert.ok(await page.evaluate(()=>!document.getElementById('view').contains(document.activeElement)));
    }
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.act),'install');
    await page.evaluate(()=>tab('perfil'));
    await click('account');await click('acSignup');await look('criarConta');
    assert.match(await page.title(),/Criar conta/);
    await page.evaluate(()=>go('entrar'));
    await page.fill('#acEmail','ana@exemplo.com');await page.fill('#acPassword','uma frase bem comprida');
    await page.locator('#acForm .btn').click();
    await page.waitForFunction(()=>/Juntar|Tudo sincronizado/.test(document.querySelector('.body').innerText));
    await look('contaEscolha');
    if(await page.locator('[data-act="acMerge"]').count())await click('acMerge');
    await page.waitForFunction(()=>/Tudo sincronizado/.test(document.querySelector('.body').innerText));
    await page.evaluate(()=>tab('comunidade'));await page.locator('.so-post').waitFor();
    const sources=(await fs.readdir('.')).filter(f=>f.endsWith('.js'));
    const code=(await Promise.all(sources.map(f=>fs.readFile(f,'utf8')))).join('\n');
    const screens=[...new Set([...code.matchAll(/SCREENS\.(\w+)\s*=/g)].map(m=>m[1]))];
    const skipped=[];
    for(const size of [{width:390,height:844},{width:320,height:568}]) {
      await page.setViewportSize(size);
      for(const screen of screens) {
        failed=false;
        const ok=await page.evaluate(async name=>{
          try {go(name,{});await new Promise(r=>setTimeout(r,120));return true;} catch(error) {return false;}
        },screen);
        if(ok && !failed)await look(`${screen} ${size.width}`);else {skipped.push(screen);await page.evaluate(()=>tab('treino'));}
      }
      for(const act of ['soSection'])for(const key of ['feed','chat','grupos']) {
        await page.evaluate(()=>tab('comunidade'));await page.locator(`[data-act="${act}"][data-k="${key}"]`).click();
        await page.waitForTimeout(250);await look(`${key} ${size.width}`);
      }
    }
    for(const legal of ['privacidade.html','termos.html']) {
      await page.goto(server.url+'/'+legal);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(process.env.NEOFIT_SHOTS)await page.screenshot({path:path.join(process.env.NEOFIT_SHOTS,legal+'.png')});
    }
    for(const [text,where] of found)console.log(`${text}  [${[...new Set(where)].slice(0,3).join(', ')}]`);
    if(skipped.length)console.log('Telas que exigem um item escolhido:',[...new Set(skipped)].join(', '));
    assert.equal(found.size,0,'há problemas de acessibilidade');
    console.log(`OK · ${visited} verificações de nome, contraste, alvo, título, largura e teclado`);
  } finally {await browser.close();await server.stop();}
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
