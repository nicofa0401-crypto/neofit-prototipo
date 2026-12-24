const test=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const {startServer,client}=require('./server-helper.cjs');
const {encrypt,clock}=require('../server/push.js');

const raw=text=>Buffer.from(text,'base64url');
const ACCEPT={terms:true,adult:true,health:true};
// Lado do navegador: chaves próprias e abertura da mensagem.
function browser(host='fcm.googleapis.com') {
  const pair=crypto.createECDH('prime256v1'), auth=crypto.randomBytes(16);
  pair.generateKeys();
  const subscription={endpoint:`https://${host}/send/${crypto.randomUUID()}`,p256dh:pair.getPublicKey('base64url'),auth:auth.toString('base64url')};
  return {subscription,open(body) {
    const salt=body.subarray(0,16), sender=body.subarray(21,21+body[20]), data=body.subarray(21+body[20]);
    const derive=(key,s,info,size)=>Buffer.from(crypto.hkdfSync('sha256',key,s,info,size));
    const secret=derive(pair.computeSecret(sender),auth,Buffer.concat([Buffer.from('WebPush: info\0'),pair.getPublicKey(),sender]),32);
    const decipher=crypto.createDecipheriv('aes-128-gcm',derive(secret,salt,'Content-Encoding: aes128gcm\0',16),derive(secret,salt,'Content-Encoding: nonce\0',12));
    decipher.setAuthTag(data.subarray(-16));
    const plain=Buffer.concat([decipher.update(data.subarray(0,-16)),decipher.final()]);
    return JSON.parse(plain.subarray(0,-1));
  }};
}
async function setup(t) {
  const sent=[], reply={status:201};
  const server=await startServer({pushRequest:async(url,options)=>{sent.push({url,...options});return new Response(null,reply);}});
  t.after(()=>server.stop());
  return {server,sent,reply};
}
const settings=(b,extra={})=>({...b.subscription,zone:'America/Sao_Paulo',minute:480,messages:true,...extra});

test('a cifra segue o exemplo da RFC 8291',()=>{
  const body=encrypt('When I grow up, I want to be a watermelon',raw('BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4'),raw('BTBZMqHH6r4Tts7J_aSIgg'),
    {salt:raw('DGv6ra1nlYgDCS1FRnbzlw'),privateKey:raw('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw')});
  assert.equal(body.toString('base64url'),'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
test('o horário respeita o fuso do aparelho',()=>{
  const at=Date.UTC(2026,11,25,1,30);
  assert.deepEqual(clock('America/Sao_Paulo',at),{day:'2026-12-24',minute:22*60+30});
  assert.deepEqual(clock('Asia/Tokyo',at),{day:'2026-12-25',minute:10*60+30});
});
test('só aceita serviços de navegador e dados válidos',async t=>{
  const {server}=await setup(t), b=browser();
  assert.equal((await client(server.url)('push',{body:settings(b)})).status,401);
  const ana=await server.member('ana');
  for(const endpoint of ['http://fcm.googleapis.com/x','https://localhost/x','https://169.254.169.254/x','https://fcm.googleapis.com.exemplo.com/x','https://fcm.googleapis.com:8443/x','https://a@fcm.googleapis.com/x','x'])
    assert.equal((await ana('push',{body:settings(b,{endpoint})})).status,400,endpoint);
  for(const change of [{p256dh:'AAAA'},{p256dh:Buffer.alloc(65,4).toString('base64url')},{auth:'x'},{zone:'Lua/Base'},{minute:1440},{minute:'8'},{messages:1}])
    assert.equal((await ana('push',{body:settings(b,change)})).status,400,JSON.stringify(change));
  for(const host of ['updates.push.services.mozilla.com','web.push.apple.com','wns2-by3p.notify.windows.com'])
    assert.equal((await ana('push',{body:settings(browser(host))})).status,200,host);
  // Cada sessão guarda um endereço só.
  assert.equal(server.db.get('SELECT COUNT(*) n FROM push').n,1);
});
test('treino do dia sai uma vez, no horário, só com treino por fazer',async t=>{
  const {server,sent}=await setup(t), b=browser(), ana=await server.member('ana');
  const {data}=await ana('push');
  await ana('push',{body:settings(b)});
  const eight=Date.UTC(2099,0,5,11), minute=6e4;
  const change=(key,value,base=0)=>ana('sync',{body:{changes:[{key,value,base,at:1}]}});
  // A sessão de teste vence antes de 2099.
  server.db.run('UPDATE sessions SET expires=?',eight*2);
  assert.equal(await server.push.tick(eight),0);
  await change('plan:2099-01-05',{t:'Peito',ex:[{n:'Supino reto',sets:3,reps:10,kg:0,eq:'barra'}]});
  const session=(id,log,extra)=>({id,title:'x',day:'2099-01-05',startedAt:1,durationMs:1,track:true,partial:false,log,...extra});
  await change('session:corrida',session('corrida',[],{activity:{kind:'Corrida',distance:1,hr:null,kcal:null}}));
  assert.equal(await server.push.tick(eight-minute),0);
  assert.equal(await server.push.tick(eight+minute),1);
  assert.equal(await server.push.tick(eight+2*minute),0);
  assert.deepEqual(b.open(sent[0].body),{title:'Treino de hoje',body:'Peito · 1 exercício',open:'treino',tag:'treino'});
  assert.equal(sent[0].redirect,'error');
  // A assinatura identifica o servidor com a chave que o navegador recebeu.
  const [,jwt,key]=/^vapid t=([^,]+), k=(.+)$/.exec(sent[0].headers.Authorization), [head,claims,sign]=jwt.split('.'), point=raw(key);
  assert.equal(key,data.key);
  assert.equal(JSON.parse(raw(claims)).aud,'https://fcm.googleapis.com');
  const publicKey=crypto.createPublicKey({format:'jwk',key:{kty:'EC',crv:'P-256',x:point.subarray(1,33).toString('base64url'),y:point.subarray(33).toString('base64url')}});
  assert.ok(crypto.verify('sha256',Buffer.from(head+'.'+claims),{key:publicKey,dsaEncoding:'ieee-p1363'},raw(sign)));
  // Mudar o horário libera outro aviso, mas o treino feito encerra o assunto.
  await ana('push',{body:settings(b,{minute:540})});
  await change('session:feito',session('feito',[{i:0,set:1,n:'Supino reto',kg:1,reps:1}]));
  assert.equal(await server.push.tick(eight+61*minute),0);
});
test('mensagem avisa quem está fora, sem mostrar o texto',async t=>{
  const {server,sent,reply}=await setup(t), b=browser(), ana=await server.member('ana'), bia=await server.member('bia');
  await ana('social/follow',{body:{user:bia.id,on:true}});await bia('social/follow',{body:{user:ana.id,on:true}});
  const chat=(await ana('social/chat/direct',{body:{user:bia.id}})).data.chat;
  await bia('push',{body:settings(b)});
  const say=async text=>{
    const answer=await ana('social/chat/send',{body:{chat,id:crypto.randomUUID(),text}});
    assert.equal(answer.status,200,JSON.stringify(answer.data));
    await new Promise(done=>setTimeout(done,20));
  };
  await say('segredo');
  assert.equal(sent.length,1);
  assert.equal(b.open(sent[0].body).body,'Ana enviou uma mensagem');
  await say('outra logo em seguida');
  assert.equal(sent.length,1);
  // Uma permissão retirada apaga o endereço.
  reply.status=410;
  await server.push.message(bia.id,'Ana','outra');
  assert.equal(server.db.get('SELECT COUNT(*) n FROM push').n,0);
  reply.status=201;
  await bia('push',{body:settings(b,{messages:false})});
  await server.push.message(bia.id,'Ana','terceira');
  assert.equal(sent.length,2);
  await bia('logout',{method:'POST'});
  assert.equal(server.db.get('SELECT COUNT(*) n FROM push').n,0);
});
