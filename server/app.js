// API de contas e sincronização. Também entrega o aplicativo, para que os dois usem o mesmo endereço.
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const {openDatabase}=require('./db.js');
const {createPhotos}=require('./photos.js');
const {createMailer,messages}=require('./mail.js');
const sync=require('./sync.js');
const {createLive}=require('./live.js');
const {createSharedPhotos}=require('./shared-photos.js');
const {createSocial}=require('./social.js');
const {createPush}=require('./push.js');
const auth=require('./auth.js');
const {createAssets}=require('./assets.js');
const policy=require('./policy.js');
const {recordDeletion}=require('./backup.js');
const {randomUUID}=require('node:crypto');

const ROOT=path.join(__dirname,'..');
const TYPES={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',
  svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',webmanifest:'application/manifest+json; charset=utf-8'};
// Só estes caminhos são públicos. O código do servidor, os testes e os dados ficam de fora.
const PUBLIC=/^\/(?:[\w-]+\.(?:js|css|html|webmanifest)|assets\/(?:[\w-]+\/)*[\w-]+\.(?:js|svg|png|jpg))$/;
const HEADERS={
  'Content-Security-Policy':["default-src 'self'","style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    'font-src https://fonts.gstatic.com',"img-src 'self' blob: data:","object-src 'none'","base-uri 'none'",
    "form-action 'self'","frame-ancestors 'none'"].join('; '),
  'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cross-Origin-Opener-Policy':'same-origin',
  'Cross-Origin-Resource-Policy':'same-origin',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
};
const MINUTE=6e4, JSON_MAX=4*1024*1024;

class Refusal extends Error {
  constructor(status,message,code) {super(message);this.status=status;this.code=code;}
}
const refuse=(status,message,code)=>{throw new Refusal(status,message,code);};

function createApp({dir,publicUrl,backupDir=path.join(dir,'backups'),smtpUrl='',from='NeoFit <nao-responda@localhost>',trustProxy=false,
  stage='local',owner='',contact='',invite='',pushRequest,
  mailer=createMailer({smtpUrl,from,dir})}) {
  const db=openDatabase(dir);
  const photos=createPhotos(db,dir);
  const limits=auth.limiter();
  const assets=createAssets(html=>policy.fill(html,{owner,contact,stage}));
  const origin=new URL(publicUrl).origin;
  const secure=origin.startsWith('https:');
  const cookieName=secure?'__Host-neofit':'neofit';
  const canMail=mailer.real || !secure;

  const send=(user,message)=>mailer.send({to:user.email,...message})
    .catch(error=>console.error('Falha ao enviar e-mail:',error.message));
  const link=(name,token)=>`${origin}/#${name}=${token}`;
  const cookie=(value,maxAge)=>`${cookieName}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure?'; Secure':''}`;
  function readCookie(req) {
    const found=(req.headers.cookie||'').split(/;\s*/).find(c=>c.startsWith(cookieName+'='));
    return found?.slice(cookieName.length+1);
  }
  // Atrás de um proxy, o último endereço da lista é o único que o próprio proxy escreveu.
  const address=req=>(trustProxy && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress;
  function limit(key,max,minutes) {
    if(!limits.allow(key,max,minutes*MINUTE))refuse(429,'Muitas tentativas. Aguarde alguns minutos e tente de novo.','limit');
  }

  async function readBody(req,max) {
    if(Number(req.headers['content-length'])>max)refuse(413,'O envio é grande demais.','size');
    const chunks=[];
    let size=0;
    for await(const chunk of req) {
      size+=chunk.length;
      if(size>max)refuse(413,'O envio é grande demais.','size');
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }
  async function readJson(req) {
    if(!/^application\/json\b/.test(req.headers['content-type']||''))refuse(415,'Formato não aceito.');
    try {
      const data=JSON.parse(await readBody(req,JSON_MAX));
      if(data && typeof data==='object' && !Array.isArray(data))return data;
    } catch(error) {if(error instanceof Refusal)throw error;}
    return refuse(400,'Pedido inválido.');
  }
  function readEmail(value) {
    const email=typeof value==='string'?value.trim().toLowerCase():'';
    if(email.length>254 || !/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(email))refuse(400,'Confira o e-mail.','email');
    return email;
  }
  function readNewPassword(value,email) {
    if(typeof value!=='string' || value.length<10 || value.length>200)refuse(400,'Use uma senha de 10 a 200 caracteres.','password');
    if(new Set(value).size<4 || value.toLowerCase()===email)refuse(400,'Escolha uma senha mais difícil de adivinhar.','password');
    return value;
  }
  const profile=user=>({id:user.id,email:user.email,verified:!!user.verified,rev:user.rev,canMail,accepted:policy.accepted(db,user.id)});
  const userById=id=>db.get('SELECT * FROM users WHERE id=?',id);
  async function confirmPassword(session,password) {
    limit('confirm:'+session.user,10,15);
    if(typeof password!=='string' || password.length>200 || !await auth.checkPassword(password,userById(session.user).password))
      refuse(403,'Senha incorreta.','password');
  }
  function enter(req,res,user) {
    const {token,maxAge}=auth.openSession(db,user.id,req.headers['user-agent']);
    res.setHeader('Set-Cookie',cookie(token,maxAge));
    return {user:profile(user)};
  }
  const sendVerification=user=>canMail && send(user,messages.verify(link('confirmar',auth.createCode(db,user.id,'verify'))));

  const live=createLive(hash=>!!db.get('SELECT 1 FROM sessions WHERE hash=? AND expires>?',hash,Date.now()));
  const shared=createSharedPhotos(db,dir);
  const push=createPush({db,refuse,limit,readJson,request:pushRequest,online:user=>live.online(user),
    subject:/^[^\s@]+@[^\s@]+$/.test(contact)?'mailto:'+contact:origin});
  // Sem SMTP o link de confirmação só existe em arquivo, então o teste local não depende dele.
  const social=createSocial({db,live,push,photos:shared,refuse,limit,readJson,readBody,mustVerify:mailer.real});

  /* ---------- rotas ---------- */
  const open={
    'GET /api/health':()=>{db.get('SELECT 1 FROM info');return {ok:true};},
    'GET /api/session':({session})=>({neofit:true,canMail,invite:!!invite,user:session?profile({...session,id:session.user}):null}),
    async 'POST /api/signup'({req,res,ip}) {
      limit('signup:'+ip,10,60);
      const data=await readJson(req);
      const email=readEmail(data.email), password=readNewPassword(data.password,email);
      if(invite && !auth.sameText(data.invite,invite))refuse(403,'Confira o código de convite.','invite');
      if(!policy.complete(data.accept))refuse(400,'Confirme os três itens para criar a conta.','consent');
      const taken=()=>refuse(409,'Já existe uma conta com esse e-mail. Entre ou crie uma nova senha.','taken');
      if(db.get('SELECT 1 FROM users WHERE email=?',email))taken();
      const user={id:randomUUID(),email,verified:0,rev:0};
      const hash=await auth.hashPassword(password);
      const changes=db.transaction(()=>{
        const {changes}=db.run('INSERT INTO users (id,email,password,created) VALUES (?,?,?,?) ON CONFLICT DO NOTHING',user.id,email,hash,Date.now());
        if(changes)policy.record(db,user.id);
        return changes;
      });
      if(!changes)taken();
      sendVerification(user);
      return enter(req,res,user);
    },
    async 'POST /api/login'({req,res,ip}) {
      limit('login:'+ip,60,15);
      const data=await readJson(req);
      const email=readEmail(data.email);
      limit(`login:${ip}:${email}`,10,15);
      limit('login-email:'+email,50,60);
      if(typeof data.password!=='string' || data.password.length>200)refuse(400,'Informe a senha.');
      const user=db.get('SELECT * FROM users WHERE email=?',email);
      const valid=await auth.checkPassword(data.password,user?.password ?? await auth.decoy);
      if(!user || !valid)refuse(401,'E-mail ou senha incorretos.','credentials');
      limits.reset(`login:${ip}:${email}`);
      return enter(req,res,user);
    },
    async 'POST /api/forgot'({req,ip}) {
      limit('forgot:'+ip,10,60);
      const email=readEmail((await readJson(req)).email);
      if(!canMail)refuse(503,'A recuperação por e-mail ainda não está disponível.');
      const user=db.get('SELECT * FROM users WHERE email=?',email);
      // A resposta é a mesma quando o e-mail não tem conta ou passou do limite.
      if(user && limits.allow('forgot-email:'+email,3,60*MINUTE))
        send(user,messages.reset(link('senha',auth.createCode(db,user.id,'reset'))));
      return {};
    },
    async 'POST /api/reset'({req,res,ip}) {
      limit('code:'+ip,20,15);
      const {token,password}=await readJson(req);
      const expired=()=>refuse(400,'Este link venceu ou já foi usado. Peça outro.','expired');
      const code=db.get("SELECT u.email FROM tokens t JOIN users u ON u.id=t.user WHERE t.hash=? AND t.kind='reset' AND t.expires>?",
        auth.digest(token),Date.now());
      if(!code)expired();
      const hash=await auth.hashPassword(readNewPassword(password,code.email));
      const id=auth.useCode(db,token,'reset') || expired();
      db.transaction(()=>{
        db.run('UPDATE users SET password=?,verified=1 WHERE id=?',hash,id);
        db.run('DELETE FROM sessions WHERE user=?',id);
      });
      live.verify(id);
      const user=userById(id);
      if(canMail)send(user,messages.changed());
      return enter(req,res,user);
    },
    async 'POST /api/verify'({req,ip}) {
      limit('code:'+ip,20,15);
      const id=auth.useCode(db,(await readJson(req)).token,'verify');
      if(!id)refuse(400,'Este link venceu ou já foi usado. Peça outro em Conta.','expired');
      db.run('UPDATE users SET verified=1 WHERE id=?',id);
      return {};
    }
  };
  // Sem o aceite da versão atual, a pessoa ainda pode sair, exportar e excluir.
  const BEFORE_CONSENT=new Set(['logout','consent','password','devices','devices/revoke','verify/send','account/export','account/delete'].map(n=>'/api/'+n));
  const personal={
    ...push.routes,
    async 'POST /api/consent'({req,session}) {
      if(!policy.complete((await readJson(req)).accept))refuse(400,'Confirme os três itens para continuar.','consent');
      policy.record(db,session.user);
      return {user:profile(userById(session.user))};
    },
    async 'POST /api/logout'({session,res}) {
      db.run('DELETE FROM sessions WHERE hash=?',session.hash);
      live.verify(session.user);
      res.setHeader('Set-Cookie',cookie('',0));
      return {};
    },
    async 'POST /api/verify/send'({session}) {
      if(!canMail)refuse(503,'O envio de e-mails ainda não está disponível.');
      if(session.verified)return {};
      limit('verify:'+session.user,3,60);
      sendVerification(userById(session.user));
      return {};
    },
    async 'POST /api/password'({req,session}) {
      const {current,next}=await readJson(req);
      await confirmPassword(session,current);
      const hash=await auth.hashPassword(readNewPassword(next,session.email));
      db.transaction(()=>{
        db.run('UPDATE users SET password=? WHERE id=?',hash,session.user);
        db.run('DELETE FROM sessions WHERE user=? AND hash<>?',session.user,session.hash);
        db.run('DELETE FROM tokens WHERE user=? AND kind=?',session.user,'reset');
      });
      live.verify(session.user);
      if(canMail)send(session,messages.changed());
      return {};
    },
    'GET /api/devices':({session})=>({devices:db.all('SELECT id,agent,created,seen FROM sessions WHERE user=? AND expires>? ORDER BY seen DESC',
      session.user,Date.now()).map(d=>({...d,current:d.id===session.id}))}),
    async 'POST /api/devices/revoke'({req,session}) {
      const {id}=await readJson(req);
      db.run('DELETE FROM sessions WHERE user=? AND id=? AND id<>?',session.user,String(id),session.id);
      live.verify(session.user);
      return {};
    },
    'GET /api/sync'({url,session}) {
      const since=Number(url.searchParams.get('since') ?? 0);
      if(!Number.isSafeInteger(since) || since<0)refuse(400,'Pedido inválido.');
      return sync.pull(db,session.user,since);
    },
    async 'POST /api/sync'({req,session}) {
      limit('sync:'+session.user,600,10);
      const {changes}=await readJson(req);
      if(!Array.isArray(changes) || changes.length>200)refuse(400,'Pedido inválido.');
      const {released,...answer}=sync.push(db,session.user,changes);
      await photos.release(session.user,released);
      return answer;
    },
    async 'GET /api/account/export'({session,res}) {
      limit('export:'+session.user,10,60);
      const user=userById(session.user);
      res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',
        'Content-Disposition':'attachment; filename="neofit-conta.json"'});
      const write=text=>res.write(text) || new Promise((done,stop)=>{res.once('drain',done);res.once('close',()=>stop(Error('Conexão encerrada.')));});
      const items=async function*() {
        const devices=db.all('SELECT agent,created,seen FROM sessions WHERE user=?',user.id);
        yield `{"app":"neofit","format":1,"exportedAt":${Date.now()},"account":${JSON.stringify(
          {email:user.email,verified:!!user.verified,created:user.created,devices,consents:policy.history(db,user.id)})},"records":[`;
        let first=true;
        for(const {key,value,at} of db.all('SELECT key,value,at FROM records WHERE user=? AND value IS NOT NULL ORDER BY rev',user.id)) {
          yield `${first?'':','}{"key":${JSON.stringify(key)},"at":${at},"value":${value}}`;
          first=false;
        }
        yield '],"photos":[';
        first=true;
        for(const {id} of photos.list(user.id)) {
          const data=await photos.read(user.id,id).catch(()=>null);
          if(!data)continue;
          yield `${first?'':','}{"id":${JSON.stringify(id)},"data":"${data.toString('base64')}"}`;
          first=false;
        }
        yield `],"community":${JSON.stringify(social.exportData(user.id))},"communityPhotos":[`;
        first=true;
        for(const {id} of shared.list(user.id)) {
          const data=await shared.readOwn(user.id,id);
          if(!data)continue;
          yield `${first?'':','}{"id":"${id}","data":"${data.toString('base64')}"}`;
          first=false;
        }
        yield ']}';
      };
      for await(const text of items())await write(text);
      res.end();
    },
    async 'POST /api/account/delete'({req,res,session}) {
      await confirmPassword(session,(await readJson(req)).password);
      // A lista de exclusões impede que um backup antigo traga a conta de volta.
      await recordDeletion(backupDir,session.user);
      db.run('DELETE FROM users WHERE id=?',session.user);
      live.verify(session.user);
      social.repair();
      await photos.removeAll(session.user);
      res.setHeader('Set-Cookie',cookie('',0));
      return {};
    }
  };
  async function photo({req,res,session,id}) {
    if(!photos.PHOTO_ID.test(id))refuse(404,'Foto não encontrada.');
    if(req.method==='GET') {
      const data=photos.find(session.user,id) && await photos.read(session.user,id).catch(()=>null);
      if(!data)refuse(404,'Foto não encontrada.');
      res.writeHead(200,{'Content-Type':'image/jpeg','Content-Length':data.length,'Cache-Control':'private, no-store'});
      return void res.end(data);
    }
    if(req.method!=='PUT')refuse(405,'Pedido inválido.');
    limit('photo:'+session.user,600,10);
    const problem=await photos.save(session.user,id,await readBody(req,photos.MAX));
    if(problem==='type')refuse(415,'Use uma foto JPEG.','type');
    if(problem==='quota')refuse(507,'O espaço para fotos da conta acabou.','quota');
    return {};
  }

  async function asset(url,req,res) {
    const name=url.pathname==='/'?'/index.html':url.pathname;
    const file=PUBLIC.test(name) && await assets(path.join(ROOT,name));
    if(!file)refuse(404,'Página não encontrada.');
    if(!['GET','HEAD'].includes(req.method))refuse(405,'Pedido inválido.');
    const headers={'Cache-Control':'no-cache',ETag:file.tag,Vary:'Accept-Encoding'};
    if(req.headers['if-none-match']===file.tag) {res.writeHead(304,headers);return void res.end();}
    const accepted=req.headers['accept-encoding'] || '';
    const encoding=file.br && /\bbr\b/.test(accepted)?'br':file.gzip && /\bgzip\b/.test(accepted)?'gzip':null;
    const data=file[encoding || 'data'];
    res.writeHead(200,{...headers,'Content-Type':TYPES[name.split('.').at(-1)],'Content-Length':data.length,...(encoding?{'Content-Encoding':encoding}:{})});
    res.end(req.method==='HEAD'?undefined:data);
  }
  async function handle(req,res) {
    // Um endereço como //outro/app.js não pode trocar o host lido aqui.
    if(!req.url.startsWith('/') || !URL.canParse(origin+req.url))refuse(400,'Pedido inválido.');
    const url=new URL(origin+req.url);
    if(!url.pathname.startsWith('/api/'))return asset(url,req,res);
    // Outro site não consegue mandar este cabeçalho sem autorização do navegador.
    if(req.method!=='GET' && (req.headers['x-neofit']!=='1' || (req.headers.origin && req.headers.origin!==origin)))
      refuse(403,'Abra o NeoFit pelo endereço oficial.','origin');
    const session=auth.findSession(db,readCookie(req));
    const context={req,res,url,session,ip:address(req)};
    const name=`${req.method} ${url.pathname}`;
    const picture=/^\/api\/photos\/([^/]+)$/.exec(url.pathname);
    let action=Object.hasOwn(open,name)?open[name]:url.pathname.startsWith('/api/social/')?social.handle:null;
    if(action===social.handle && !session)refuse(401,'Entre na sua conta para continuar.','session');
    if(!action) {
      action=picture?context=>photo({...context,id:picture[1]}):Object.hasOwn(personal,name)?personal[name]:refuse(404,'Pedido desconhecido.');
      if(!session)refuse(401,'Entre na sua conta para continuar.','session');
    }
    if(session && !Object.hasOwn(open,name) && !BEFORE_CONSENT.has(url.pathname) && !policy.accepted(db,session.user))
      refuse(403,'Leia e aceite os termos atuais para continuar.','consent');
    const answer=await action(context);
    if(answer===undefined)return;
    const text=JSON.stringify(answer);
    res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
    res.end(text);
  }
  const server=http.createServer((req,res)=>{
    for(const [name,value] of Object.entries(HEADERS))res.setHeader(name,value);
    if(stage==='homologacao')res.setHeader('X-Robots-Tag','noindex, nofollow');
    if(secure)res.setHeader('Strict-Transport-Security','max-age=31536000');
    handle(req,res).catch(error=>{
      if(!(error instanceof Refusal))console.error(`${req.method} ${req.url.split('?')[0]}:`,error);
      if(res.headersSent)return res.destroy();
      const {status=500,code}=error instanceof Refusal?error:{};
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...(status===413?{Connection:'close'}:{})});
      res.end(JSON.stringify({error:status===500?'O servidor encontrou um erro. Tente de novo.':error.message,code}));
    });
  });
  server.requestTimeout=120000;
  server.headersTimeout=20000;
  async function clean(now=Date.now()) {
    limits.clean(now);
    push.clean(now);
    db.run('DELETE FROM sessions WHERE expires<?',now);
    db.run('DELETE FROM tokens WHERE expires<?',now);
    await photos.sweep(now);
    await social.clean(now);
  }
  return {server,db,photos,social,shared,push,clean,close:()=>new Promise(done=>{live.stop();push.stop();server.close(()=>{db.close();done();});server.closeAllConnections();})};
}
module.exports={createApp};
