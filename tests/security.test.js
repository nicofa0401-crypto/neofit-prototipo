const test=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const {startServer,client,jpeg}=require('./server-helper.cjs');
const {cleanJpeg}=require('../server/jpeg.js');
const {readConfig,findProblems}=require('../server/config.js');

const PASSWORD='uma frase bem comprida';
const accept={terms:true,adult:true,health:true};
async function setup(t,options) {
  const server=await startServer(options);
  t.after(()=>server.stop());
  return server;
}
// O fetch normaliza o caminho. Aqui ele segue como foi escrito.
const rawGet=(port,path,headers={})=>new Promise((resolve,reject)=>{
  http.get({port,host:'127.0.0.1',path,headers},res=>{
    const chunks=[];
    res.on('data',c=>chunks.push(c)).on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks)}));
  }).on('error',reject);
});

test('metadados saem da foto e arquivos malformados são recusados',async t=>{
  const block=(code,text)=>{const data=Buffer.from(text), head=Buffer.from([0xff,code,0,data.length+2]);return Buffer.concat([head,data]);};
  const dirty=Buffer.concat([jpeg(block(0xe1,'Exif GPS -23.5'),block(0xfe,'comentario')),Buffer.from('depois do fim')]);
  assert.deepEqual(cleanJpeg(dirty),jpeg());
  assert.deepEqual(cleanJpeg(jpeg(block(0xe0,'JFIF'))),jpeg(block(0xe0,'JFIF')));
  for(const bad of [Buffer.alloc(0),Buffer.from('ffd8ff','hex'),Buffer.from('ffd8ffe0ffff00','hex'),jpeg().subarray(0,20),Buffer.from('<svg onload=alert(1)>')])
    assert.equal(cleanJpeg(bad),null);
  const {member}=await setup(t);
  const ana=await member('ana');
  await ana('photos/p1',{raw:dirty});
  assert.deepEqual((await ana('photos/p1')).buffer,jpeg());
  const {id}=(await ana('social/photos',{raw:dirty})).data;
  assert.deepEqual((await ana('social/photos/'+id)).buffer,jpeg());
});
test('caminhos com truques não alcançam arquivos internos',async t=>{
  const {port}=await setup(t);
  for(const path of ['/../server/config.js','/assets/../server/app.js','/assets/%2e%2e/%2e%2e/server/app.js','/assets/..%5c..%5cserver%5capp.js','/server/package.json',
    '/.gitignore','/Dockerfile','//server/app.js','/assets/','/assets','/index.html%00.js','/node_modules/x.js']) {
    const {status}=await rawGet(port,path);
    assert.ok([400,403,404].includes(status),`${path} respondeu ${status}`);
  }
});
test('cabeçalhos de proteção acompanham páginas, API e erros',async t=>{
  const {port}=await setup(t);
  for(const path of ['/','/api/session','/api/sync','/nada']) {
    const {headers}=await rawGet(port,path);
    for(const name of ['content-security-policy','x-content-type-options','referrer-policy','permissions-policy'])assert.ok(headers[name],path+' '+name);
    assert.ok(!headers['x-powered-by']);
  }
});
test('arquivos vão comprimidos e não são reenviados sem mudança',async t=>{
  const {port}=await setup(t);
  const plain=await rawGet(port,'/social-ui.js');
  const small=await rawGet(port,'/social-ui.js',{'accept-encoding':'br, gzip'});
  assert.equal(small.headers['content-encoding'],'br');
  assert.ok(small.body.length<plain.body.length/2);
  assert.equal((await rawGet(port,'/social-ui.js',{'if-none-match':plain.headers.etag})).status,304);
});
test('https usa cookie seguro e HSTS',async t=>{
  const {url}=await setup(t,{publicUrl:'https://app.exemplo.com'});
  const answer=await client(url)('signup',{body:{email:'a@exemplo.com',password:PASSWORD,accept},headers:{origin:'https://app.exemplo.com'}});
  assert.match(answer.headers.get('set-cookie'),/^__Host-neofit=.*HttpOnly.*Secure/);
  assert.ok(answer.headers.get('strict-transport-security'));
});
test('o cadastro não aceita papel, confirmação ou outro campo interno',async t=>{
  const {url,db}=await setup(t);
  const call=client(url);
  await call('signup',{body:{email:'a@exemplo.com',password:PASSWORD,accept,role:'moderator',verified:1,suspended:0,id:'x',rev:99}});
  const user=db.get('SELECT * FROM users');
  assert.deepEqual([user.role,user.verified,user.rev,user.id==='x'],['user',0,0,false]);
  db.run('UPDATE users SET verified=1');
  assert.equal((await call('social/me',{body:{handle:'ana',name:'Ana',bio:'',visibility:'public',role:'moderator'}})).status,200);
  assert.equal(db.get('SELECT role FROM users').role,'user');
  assert.equal((await call('social/reports')).status,403);
});
test('uma conta não lê nem altera o que é de outra',async t=>{
  const {member,db}=await setup(t);
  const ana=await member('ana'), bia=await member('bia');
  await ana('photos/p1',{raw:jpeg()});
  assert.equal((await bia('photos/p1')).status,404);
  const {devices}=(await ana('devices')).data;
  await bia('devices/revoke',{body:{id:devices[0].id}});
  assert.equal((await ana('devices')).status,200);
  await ana('sync',{body:{changes:[{key:'profile',value:{name:'Ana',bio:'segredo'},base:0,at:1}]}});
  assert.ok(!JSON.stringify((await bia('sync?since=0')).data).includes('segredo'));
  assert.ok(!(await bia('account/export')).buffer.toString().includes('ana@exemplo.com'));
  assert.equal(db.get('SELECT COUNT(*) total FROM users').total,2);
});
test('textos hostis são guardados como texto e erros não revelam detalhes',async t=>{
  const {member,url}=await setup(t);
  const ana=await member('ana'), hostile=`<img src=x onerror=alert(1)>'; DROP TABLE users;--`;
  await ana('social/me',{body:{handle:'ana',name:"A'; DROP TABLE--",bio:hostile,visibility:'public'}});
  assert.equal((await ana('social/me')).status,200);
  const broken=await client(url)('login',{raw:'{"email":',method:'POST',headers:{'Content-Type':'application/json'}});
  assert.equal(broken.status,400);
  for(const body of [{email:['a'],password:{}},{email:'a@exemplo.com',password:null},{email:{$ne:null},password:'x'}]) {
    const {status,buffer}=await client(url)('login',{body});
    assert.equal(status,400);
    assert.ok(!/node:|\.js|SELECT|sqlite/i.test(buffer.toString()));
  }
  assert.equal((await ana('sync',{raw:Buffer.alloc(5*1024*1024),method:'POST',headers:{'Content-Type':'application/json'}})).status,413);
});
test('sem os três aceites não há conta, e um texto novo pausa a sincronização',async t=>{
  const {url,db,member}=await setup(t);
  for(const partial of [undefined,{},{...accept,health:false},{...accept,adult:'sim'}])
    assert.equal((await client(url)('signup',{body:{email:'z@exemplo.com',password:PASSWORD,accept:partial}})).data.code,'consent');
  assert.equal(db.get('SELECT COUNT(*) total FROM users').total,0);
  const ana=await member('ana');
  assert.equal((await ana('account/export')).data.account.consents.length,3);
  db.run("UPDATE consents SET version='2020-01-01'");
  assert.equal((await ana('session')).data.user.accepted,false);
  for(const path of ['sync','social/feed','photos/x'])assert.equal((await ana(path)).data.code,'consent',path);
  assert.equal((await ana('account/export')).status,200);
  assert.equal((await ana('consent',{body:{accept:{terms:true}}})).status,400);
  assert.equal((await ana('consent',{body:{accept}})).data.user.accepted,true);
  assert.equal((await ana('sync')).status,200);
  await ana('account/delete',{body:{password:PASSWORD}});
  assert.equal(db.get('SELECT COUNT(*) total FROM consents').total,0);
});
test('homologação pede convite, avisa que é teste e fica fora das buscas',async t=>{
  const {url}=await setup(t,{stage:'homologacao',invite:'beta-neofit',owner:'Empresa <Teste>',contact:'contato@exemplo.com'});
  const body={email:'a@exemplo.com',password:PASSWORD,accept};
  assert.equal((await client(url)('signup',{body})).data.code,'invite');
  assert.equal((await client(url)('signup',{body:{...body,invite:'beta-neofit '}})).status,200);
  const page=await fetch(url+'/privacidade.html'), text=await page.text();
  assert.match(page.headers.get('x-robots-tag'),/noindex/);
  assert.match(text,/stage-test/);
  assert.match(text,/Empresa &lt;Teste&gt;/);
  assert.ok(!text.includes('data-lacuna'));
  assert.deepEqual(await (await fetch(url+'/api/health')).json(),{ok:true});
});
test('configuração incompleta não abre fora deste computador',()=>{
  assert.deepEqual(findProblems(readConfig({})),[]);
  assert.equal(findProblems(readConfig({NEOFIT_ENV:'teste'})).length,1);
  assert.equal(findProblems(readConfig({NEOFIT_ENV:'producao'})).length,5);
  const ready={NEOFIT_ENV:'producao',PUBLIC_URL:'https://app.exemplo.com',SMTP_URL:'smtps://x',MAIL_FROM:'NeoFit <oi@exemplo.com>',NEOFIT_OWNER:'Empresa',NEOFIT_CONTACT:'oi@exemplo.com'};
  assert.deepEqual(findProblems(readConfig(ready)),[]);
  assert.equal(findProblems(readConfig({...ready,NEOFIT_ENV:'homologacao'})).length,1);
});
