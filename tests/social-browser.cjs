// Comunidade com quatro contas em navegadores separados. Usa um servidor temporário.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const {accessible}=require('./audit.cjs');
const {startServer}=require('./server-helper.cjs');

const PASSWORD='uma frase bem comprida', SHOTS=process.env.NEOFIT_SHOTS;
async function main() {
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge'});
  const server=await startServer(), errors=[];
  let stopped=false;
  async function device(name) {
    const context=await browser.newContext({viewport:{width:390,height:844},timezoneId:'America/Sao_Paulo',reducedMotion:'reduce'});
    await context.route('https://**',r=>r.abort());
    const page=await context.newPage();
    page.setDefaultTimeout(8000);
    page.on('pageerror',e=>{errors.push(name+': '+e.message);console.error(name,e.stack);});
    page.on('console',m=>{if(/Content Security Policy/.test(m.text()) && !/fonts/.test(m.text()))errors.push(m.text());});
    const click=(act,extra='')=>page.locator(`[data-act="${act}"]${extra}`).first().click();
    return {page,click,
      tab:async key=>{while(!await page.locator('#tabbar').isVisible())await click('back');await page.locator(`[data-tab="${key}"]`).click();},
      section:key=>click('soSection',`[data-k="${key}"]`),
      sees:(pattern,where='#phone')=>page.waitForFunction(([s,w])=>new RegExp(s).test(document.querySelector(w)?.innerText),[pattern,where]),
      toast:pattern=>page.waitForFunction(s=>new RegExp(s).test(document.getElementById('toast').textContent),pattern),
      check:async shot=>{
      await accessible(page,shot);
        for(const box of await page.locator('.body,.sheet').all())assert.ok(await box.evaluate(b=>b.scrollWidth<=b.clientWidth+1),shot+' excedeu a largura');
        if(SHOTS) {await page.waitForTimeout(350);await page.screenshot({path:path.join(SHOTS,shot+'.png')});}
      }};
  }
  async function signup(name) {
    const d=await device(name), email=name+'@exemplo.com';
    await d.page.goto(server.url);await d.click('tourEnd');
    await d.tab('comunidade');await d.sees('Treine com outras pessoas');
    if(name==='ana')await d.check('com-visitante');
    await d.click('account');await d.click('acSignup');
    await d.page.fill('#acEmail',email);await d.page.fill('#acPassword',PASSWORD);
    for(const box of await d.page.locator('.ac-consents input').all())await box.check();
    await d.page.locator('#acForm .btn').click();
    await d.sees('Tudo sincronizado');
    if(name==='ana') {
      await d.tab('comunidade');await d.sees('confirme seu e-mail');
    }
    server.db.run('UPDATE users SET verified=1 WHERE email=?',email);
    await d.page.reload();await d.tab('comunidade');await d.sees('Crie seu perfil');
    if(name==='ana')await d.check('com-sem-perfil');
    await d.click('soProfile');
    await d.page.fill('#soName',name[0].toUpperCase()+name.slice(1));await d.page.fill('#soHandle','@'+name+'.fit');
    if(name==='ana') {
      await d.page.setInputFiles('#soFile','assets/fit9.jpg');await d.page.waitForSelector('.so-head img');
      assert.equal(await d.page.locator('#soHandle').inputValue(),'@ana.fit');
      await d.check('com-criar-perfil');
    }
    await d.page.locator('[name="soVisibility"][value="public"]').check();
    await d.page.locator('#soProfileForm .bottom').click();
    await d.sees('Seu feed começa aqui');
    d.email=email;
    return d;
  }
  async function find(d,name) {
    await d.tab('comunidade');await d.click('soSearch');await d.page.fill('#soQuery',name);
    await d.page.locator('#soList .so-who',{hasText:'@'+name}).first().click();
    await d.sees('@'+name+'.fit');
  }
  const follow=async(d,name)=>{await find(d,name);await d.page.locator('.so-pair [data-act="soFollow"]').click();};
  async function publish(d,text) {
    if(text!=null)await d.page.fill('#soText',text);
    await d.click('soReview');await d.page.locator('.sheet').waitFor();
  }
  try {
    // Sem servidor a aba explica o que falta
    const local=await device('local');
    await local.page.goto(pathToFileURL(path.resolve('index.html')).href);await local.click('tourEnd');
    await local.tab('comunidade');await local.sees('endereço do servidor');await local.check('com-local');
    await local.page.context().close();

    const ana=await signup('ana'), bia=await signup('bia'), caio=await signup('caio');
    await bia.check('com-feed-vazio');

    // Busca, seguir e amizade
    await follow(ana,'bia');await ana.sees('Seguindo','.so-pair');
    await bia.page.waitForSelector('.so-bell i');
    await bia.click('bell');await bia.sees('Ana começou a seguir você','#soNotices');await bia.check('com-avisos');
    await follow(bia,'ana');await bia.sees('Amigos','.so-pair');await bia.check('com-pessoa');
    await bia.tab('comunidade');await bia.click('soSearch');await bia.sees('Pessoas que você segue');await bia.check('com-busca');

    // Publicação com foto só para amigos: Caio não encontra
    await ana.tab('comunidade');await ana.click('soNewPost');
    assert.ok(await ana.page.locator('[data-act="soReview"]').isDisabled());
    await ana.page.fill('#soText','Treino <b>da</b> manhã');
    await ana.page.setInputFiles('#soFile','assets/fit4.jpg');await ana.page.waitForSelector('.so-attached img');
    assert.equal(await ana.page.locator('#soText').inputValue(),'Treino <b>da</b> manhã');
    await ana.check('com-nova');
    await ana.click('soAudience');await ana.page.waitForSelector('[name="soWho"]');await ana.check('com-publico');await ana.click('soSetAudience');
    await publish(ana);await ana.sees('Apenas seus amigos','.sheet');await ana.check('com-confirmar');await ana.click('soPublish');
    await ana.sees('Treino <b>da</b> manhã','.so-post');
    await bia.tab('comunidade');await bia.sees('Treino <b>da</b> manhã','.so-post');
    await bia.page.waitForFunction(()=>document.querySelector('.so-post .so-photo')?.naturalWidth>0);
    await bia.check('com-feed');
    await find(caio,'ana');await caio.sees('Nenhuma publicação para mostrar');

    // Curtir, comentar e salvar
    await bia.click('soLike');await bia.page.waitForSelector('[data-act="soLike"][aria-pressed="true"]');
    await bia.click('soComments');await bia.page.fill('#soComment input','Boa!');await bia.page.keyboard.press('Enter');
    await bia.sees('Boa!','.sheet');await bia.check('com-comentarios');await bia.click('closeSheet','[aria-label]');
    await bia.sees('1 comentário','.so-post');
    await bia.page.waitForFunction(()=>!document.querySelector('.sheet'));
    await bia.click('soSave');await bia.toast('Publicação salva');
    await ana.page.waitForSelector('.so-bell i');await ana.click('bell');
    await ana.sees('Bia curtiu sua publicação','#soNotices');await ana.sees('Bia comentou','#soNotices');
    await ana.click('soOpenPost');await ana.sees('1 comentário','.so-post');

    // Story
    await ana.tab('comunidade');await ana.click('soNewStory');
    await ana.page.setInputFiles('#soFile','assets/fit5.jpg');await ana.page.waitForSelector('.so-story-preview');
    await ana.page.fill('#soCaption','Primeiro 5 km');await ana.check('com-novo-story');await ana.click('soSendStory');
    await ana.page.waitForSelector('[aria-label="Story de você"]');
    await bia.tab('comunidade');await bia.page.waitForSelector('.so-ring.new');await bia.click('soStory');
    await bia.sees('Primeiro 5 km');
    if(SHOTS)await bia.page.screenshot({path:path.join(SHOTS,'com-story.png')});
    await bia.click('soLikeStory');await bia.page.waitForSelector('[data-act="soLikeStory"][aria-pressed="true"]');
    await bia.page.fill('#soReply input','Demais!');await bia.page.keyboard.press('Enter');await bia.toast('Resposta enviada');
    await bia.click('soForward');await bia.page.waitForSelector('.so-tabs');
    await bia.page.waitForFunction(()=>!document.querySelector('.so-ring.new'));

    // Conversa em tempo real, treino sem cargas e cópia nos meus treinos
    await ana.sees('Chat\\s*1','.so-tabs');await ana.section('chat');await ana.sees('Demais!','#soMain');await ana.check('com-chats');
    await ana.click('soOpenChat');await ana.sees('Resposta a um story');
    await bia.section('chat');await bia.click('soOpenChat');await bia.sees('Demais!');
    await ana.page.fill('#soMessage','Bora treinar?');await ana.page.keyboard.press('Enter');
    await bia.sees('Bora treinar\\?','#soMessages');
    await bia.page.fill('#soMessage','meio escrito');
    await ana.click('soAttach');await ana.check('com-enviar');await ana.click('soSendPlan');
    await bia.sees('Salvar nos meus treinos','#soMessages');
    assert.equal(await bia.page.locator('#soMessage').inputValue(),'meio escrito');
    await bia.check('com-conversa');await ana.check('com-conversa-minha');
    const templates=()=>bia.page.evaluate(()=>JSON.parse(localStorage.getItem('neofit-v1')).templates);
    const before=(await templates()).length;
    await bia.click('soSavePlan');await bia.toast('salvo');
    const [saved]=await templates();
    assert.equal((await templates()).length,before+1);
    assert.ok(saved.id && saved.ex.length && saved.ex.every(e=>e.kg===0));
    await ana.page.locator('.mine .so-bubble',{hasText:'Bora treinar?'}).click({position:{x:10,y:10}});await ana.click('soUnsend');
    await bia.sees('Mensagem apagada','#soMessages');

    // Grupo fechado
    await ana.tab('comunidade');await ana.click('soNewGroup');await ana.page.fill('#soGroupName','Treino de sábado');
    await ana.page.locator('#soList input').first().check();await ana.sees('Criar grupo com 1 amigo');await ana.check('com-novo-grupo');
    await ana.click('soCreateGroup');await ana.sees('Bia e você');
    await ana.page.fill('#soMessage','Oi, grupo');await ana.page.keyboard.press('Enter');await ana.sees('Oi, grupo','#soMessages');
    await ana.click('soRoomMenu');await ana.sees('Convidar amigos','.sheet');await ana.check('com-grupo-fechado');await ana.click('closeSheet','[aria-label]');await ana.page.waitForFunction(()=>!document.querySelector('.sheet'));
    await bia.tab('comunidade');await bia.sees('Treino de sábado','#soMain');

    // Mapa, lista e página dos grupos
    await caio.tab('comunidade');await caio.section('grupos');await caio.page.waitForSelector('.so-map button');
    await caio.click('soGroup','[data-id="corrida"]');await caio.sees('1 participante|0 participantes');await caio.check('com-grupo-fora');
    await caio.click('soJoin');await caio.sees('Ver publicações');await caio.check('com-grupo');
    await caio.click('soGroupPosts');await caio.click('soPostHere');await publish(caio,'Parque às 7h');
    await caio.sees('Quem participa de Corrida','.sheet');await caio.click('soPublish');await caio.sees('Parque às 7h','.so-post');await caio.check('com-grupo-posts');
    await caio.tab('comunidade');await caio.section('grupos');await caio.page.waitForSelector('.so-map .joined');await caio.check('com-mapa');
    await caio.page.setViewportSize({width:320,height:640});await caio.check('com-mapa-compacto');
    const overlaps=await caio.page.locator('.so-map button').evaluateAll(all=>{
      const boxes=all.map(b=>b.getBoundingClientRect());
      return boxes.some((a,i)=>boxes.some((b,j)=>j>i && a.left<b.right && b.left<a.right && a.top<b.bottom && b.top<a.bottom));
    });
    assert.equal(overlaps,false,'grupos sobrepostos no mapa');
    await caio.page.setViewportSize({width:390,height:844});
    await caio.click('soLayout','[data-k="lista"]');await caio.check('com-lista');

    // Resumo de um treino concluído, sem cargas
    await caio.page.evaluate(()=>{
      const s=JSON.parse(localStorage.getItem('neofit-v1')), now=Date.now();
      const day=new Date(now).toLocaleDateString('en-CA');
      const plan=JSON.parse(JSON.stringify(s.templates[0] ?? {t:'Treino',ex:[{n:'Agachamento',eq:'barra',sets:1,reps:8,kg:77,rest:60}]}));
      s.sessions.unshift({id:crypto.randomUUID(),day,title:'Pernas',startedAt:now-3e6,endedAt:now,durationMs:3e6,partial:false,ex:plan.ex,
        log:[{i:0,n:0,reps:8,kg:77,at:now}]});
      localStorage.setItem('neofit-v1',JSON.stringify(s));
    });
    await caio.page.reload();await caio.tab('comunidade');await caio.click('soNewPost');
    await caio.click('soPickWorkout');await caio.click('soUseWorkout');await caio.sees('Pernas','.so-training');
    await caio.click('soAudience');await caio.page.locator('[name="soWho"][value="public"]').check();await caio.click('soSetAudience');
    await publish(caio);await caio.sees('Cargas e histórico continuam privados','.sheet');await caio.check('com-treino');await caio.click('soPublish');
    await caio.sees('Pernas','.so-post');
    assert.ok(!server.db.all('SELECT workout FROM posts').some(p=>p.workout?.includes('77')));

    // Denúncia, moderação e bloqueio
    await follow(ana,'caio');await ana.sees('Pernas');
    await ana.click('soPostMenu');await ana.check('com-menu');await ana.click('soReport');await ana.check('com-denuncia');
    await ana.click('soSendReport');await ana.toast('Escolha o motivo');
    await ana.page.locator('[value="spam"]').check();await ana.click('soSendReport');await ana.toast('Denúncia enviada');
    server.db.run("UPDATE users SET role='moderator' WHERE email=?",bia.email);
    await bia.page.reload();await bia.page.waitForFunction(()=>document.querySelector('[data-tab]'));
    await bia.tab('perfil');await bia.click('soModeration');await bia.sees('1 DENÚNCIA');await bia.check('com-moderacao');
    await bia.click('soDecide','[data-k="remove"]');await bia.sees('Nenhuma denúncia aberta');
    await find(ana,'caio');await ana.sees('Nenhuma publicação|Parque');
    assert.ok(!/Pernas/.test(await ana.page.locator('.body').innerText()));
    await ana.click('soPersonMenu');await ana.click('soBlock');await ana.check('com-bloquear');await ana.click('soConfirmBlock');await ana.toast('bloqueada');
    await caio.tab('comunidade');await caio.click('soSearch');await caio.page.fill('#soQuery','ana');await caio.sees('Ninguém encontrado');
    await ana.tab('perfil');await ana.click('soMine');await ana.check('com-meu-perfil');await ana.click('soBlocks');await ana.sees('Caio');
    await ana.click('soUnblock');await ana.sees('não bloqueou ninguém');

    // A escolha em Privacidade vale na comunidade
    await ana.tab('perfil');await ana.click('config');await ana.click('privacy');await ana.page.locator('[value="Privado"]').check();await ana.click('savePrivacy');
    await ana.page.waitForFunction(()=>JSON.parse(localStorage.getItem('neofit-v1')).privacy==='Privado');
    assert.equal(server.db.get("SELECT visibility FROM people WHERE handle='ana.fit'").visibility,'private');

    // Sem internet a comunidade avisa e o resto continua
    stopped=true;await server.stop();
    await bia.tab('comunidade');await bia.click('soSearch');await bia.page.fill('#soQuery','zzz');await bia.sees('Tentar de novo');
    await bia.tab('treino');await bia.check('com-offline-treino');
    assert.deepEqual(errors,[]);
    console.log('Comunidade: tudo certo');
  } finally {
    await browser.close();
    if(!stopped)await server.stop();
  }
}
main().catch(e=>{console.error(e);process.exit(1);});
