// Avisos com o aplicativo fechado, pelo padrão Web Push. O texto segue cifrado para o aparelho e o serviço do navegador só faz a entrega.
const crypto=require('node:crypto');

const MINUTE=6e4, LATE=60, MAX_DEVICES=10;
// Só os serviços dos navegadores são aceitos. Um endereço livre permitiria usar o servidor para chamar outras máquinas.
const HOSTS=/^(?:fcm\.googleapis\.com|(?:[\w-]+\.)*push\.services\.mozilla\.com|(?:[\w-]+\.)*push\.apple\.com|(?:[\w-]+\.)*notify\.windows\.com)$/;
const b64=data=>Buffer.from(data).toString('base64url');
const bytes=(text,size)=>{
  const data=typeof text==='string' && /^[\w-]+={0,2}$/.test(text)?Buffer.from(text,'base64url'):null;
  return data?.length===size?data:null;
};

// RFC 8291: cada mensagem usa um par de chaves novo e só o navegador inscrito consegue abrir.
function encrypt(text,p256dh,auth,{salt=crypto.randomBytes(16),privateKey=null}={}) {
  const pair=crypto.createECDH('prime256v1');
  if(privateKey)pair.setPrivateKey(privateKey);else pair.generateKeys();
  const sender=pair.getPublicKey();
  const derive=(secret,salted,info,size)=>Buffer.from(crypto.hkdfSync('sha256',secret,salted,info,size));
  const secret=derive(pair.computeSecret(p256dh),auth,Buffer.concat([Buffer.from('WebPush: info\0'),p256dh,sender]),32);
  const key=derive(secret,salt,'Content-Encoding: aes128gcm\0',16), nonce=derive(secret,salt,'Content-Encoding: nonce\0',12);
  const cipher=crypto.createCipheriv('aes-128-gcm',key,nonce);
  const head=Buffer.alloc(5);
  head.writeUInt32BE(4096);
  head[4]=sender.length;
  return Buffer.concat([salt,head,sender,cipher.update(text),cipher.update(Buffer.from([2])),cipher.final(),cipher.getAuthTag()]);
}
// Hora e data no fuso de cada aparelho.
function clock(zone,now) {
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',
    hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(p=>[p.type,p.value]));
  return {day:`${parts.year}-${parts.month}-${parts.day}`,minute:Number(parts.hour)*60+Number(parts.minute)};
}

function createPush({db,subject,refuse,limit,readJson,online=()=>false,request=fetch}) {
  db.run('INSERT OR IGNORE INTO info VALUES (?,?)','vapid',JSON.stringify(crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'}).privateKey.export({format:'jwk'})));
  const jwk=JSON.parse(db.get("SELECT value FROM info WHERE name='vapid'").value);
  const signer=crypto.createPrivateKey({key:jwk,format:'jwk'});
  const publicKey=b64(Buffer.concat([Buffer.from([4]),Buffer.from(jwk.x,'base64url'),Buffer.from(jwk.y,'base64url')]));
  function authorization(endpoint,now) {
    const body=[{typ:'JWT',alg:'ES256'},{aud:new URL(endpoint).origin,exp:Math.floor(now/1000)+12*3600,sub:subject}].map(part=>b64(JSON.stringify(part))).join('.');
    return `vapid t=${body}.${b64(crypto.sign('sha256',Buffer.from(body),{key:signer,dsaEncoding:'ieee-p1363'}))}, k=${publicKey}`;
  }
  async function deliver(row,message,ttl) {
    try {
      const response=await request(row.endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
        headers:{Authorization:authorization(row.endpoint,Date.now()),'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',TTL:String(ttl),Urgency:'normal'},
        body:encrypt(JSON.stringify(message),Buffer.from(row.p256dh,'base64url'),Buffer.from(row.auth,'base64url'))});
      await response.body?.cancel();
      // A pessoa retirou a permissão ou desinstalou o aplicativo.
      if([404,410].includes(response.status))db.run('DELETE FROM push WHERE endpoint=?',row.endpoint);
      else if(!response.ok)console.error('Aviso recusado pelo serviço do navegador:',response.status);
      return response.ok;
    } catch(error) {
      console.error('Falha ao enviar aviso:',error.message);
      return false;
    }
  }
  const active=`FROM push p JOIN sessions s ON s.hash=p.session AND s.expires>$now JOIN users u ON u.id=p.user`;

  /* ---------- treino do dia ---------- */
  // Atividade importada de relógio não conta como o treino planejado.
  function planned(user,day) {
    const row=db.get('SELECT value FROM records WHERE user=? AND key=? AND value IS NOT NULL',user,'plan:'+day);
    const done=row && db.get(`SELECT 1 FROM records WHERE user=? AND key GLOB 'session:*' AND value IS NOT NULL
      AND json_extract(value,'$.day')=? AND json_array_length(value,'$.log')>0`,user,day);
    return row && !done?JSON.parse(row.value):null;
  }
  async function tick(now=Date.now()) {
    const jobs=[];
    for(const row of db.all(`SELECT p.* ${active} WHERE p.minute IS NOT NULL`,{now})) {
      const {day,minute}=clock(row.zone,now);
      if(row.sent===day || minute<row.minute || minute>=row.minute+LATE)continue;
      const plan=planned(row.user,day);
      if(!plan)continue;
      // Marcar antes do envio evita repetir o aviso se o servidor reiniciar no meio.
      db.run('UPDATE push SET sent=? WHERE endpoint=?',day,row.endpoint);
      const count=plan.ex.length;
      jobs.push(deliver(row,{title:'Treino de hoje',body:`${plan.t} · ${count} exercício${count===1?'':'s'}`.slice(0,160),open:'treino',tag:'treino'},3600));
    }
    await Promise.all(jobs);
    return jobs.length;
  }

  /* ---------- mensagens ---------- */
  // O aviso diz só quem escreveu. O texto da conversa não aparece na tela bloqueada.
  const recent=new Map();
  function message(user,name,chat,now=Date.now()) {
    if(online(user))return Promise.resolve();
    const key=user+':'+chat;
    if(now-(recent.get(key) ?? 0)<30000)return Promise.resolve();
    recent.set(key,now);
    return Promise.all(db.all(`SELECT p.* ${active} WHERE p.user=$user AND p.messages=1`,{now,user})
      .map(row=>deliver(row,{title:'NeoFit',body:`${name} enviou uma mensagem`,open:'mensagens',tag:'conversa-'+chat},86400)));
  }

  const routes={
    'GET /api/push':()=>({key:publicKey}),
    async 'POST /api/push'({req,session}) {
      limit('push:'+session.user,60,10);
      const {endpoint,p256dh,auth,zone,minute,messages}=await readJson(req);
      const valid=typeof endpoint==='string' && endpoint.length<=1000 && URL.canParse(endpoint);
      const url=valid && new URL(endpoint);
      if(!valid || url.protocol!=='https:' || url.port || url.username || !HOSTS.test(url.hostname))refuse(400,'Este navegador usa um serviço de avisos que não é aceito.','push');
      const key=bytes(p256dh,65), secret=bytes(auth,16);
      try {encrypt('',key,secret);} catch {refuse(400,'Pedido inválido.');}
      try {clock(String(zone),0);} catch {refuse(400,'Pedido inválido.');}
      if(minute!==null && !(Number.isInteger(minute) && minute>=0 && minute<1440) || typeof messages!=='boolean')refuse(400,'Pedido inválido.');
      db.transaction(()=>{
        const old=db.get('SELECT user,zone,minute,sent FROM push WHERE endpoint=?',endpoint);
        // Mudar o horário permite um novo aviso no mesmo dia.
        const sent=old?.user===session.user && old.minute===minute && old.zone===zone?old.sent:null;
        db.run('DELETE FROM push WHERE endpoint=? OR session=?',endpoint,session.hash);
        db.run('INSERT INTO push VALUES (?,?,?,?,?,?,?,?,?,?)',endpoint,session.user,session.hash,b64(key),b64(secret),zone,minute,messages?1:0,sent,Date.now());
        db.run(`DELETE FROM push WHERE user=$user AND endpoint NOT IN
          (SELECT endpoint FROM push WHERE user=$user ORDER BY created DESC,rowid DESC LIMIT ${MAX_DEVICES})`,{user:session.user});
      });
      return {};
    },
    'POST /api/push/remove'({session}) {
      db.run('DELETE FROM push WHERE session=?',session.hash);
      return {};
    }
  };
  let timer=null;
  return {routes,tick,message,publicKey,
    start() {timer=setInterval(()=>tick().catch(error=>console.error('Falha nos avisos:',error)),MINUTE);timer.unref();},
    clean(now=Date.now()) {for(const [key,at] of recent)if(now-at>MINUTE)recent.delete(key);},
    stop:()=>clearInterval(timer)};
}
module.exports={createPush,encrypt,clock};
