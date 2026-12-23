// Servidor temporário com banco, fotos e e-mails em uma pasta descartável.
const fs=require('node:fs/promises');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {createApp}=require('../server/app.js');

const freePort=()=>new Promise(resolve=>{
  const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port));});
});
async function startServer({dir,port,...options}={}) {
  dir??=await fs.mkdtemp(path.join(os.tmpdir(),'neofit-'));
  const accept={terms:true,adult:true,health:true};
  port??=await freePort();
  const mails=[];
  const url=`http://localhost:${port}`;
  const app=createApp({dir,publicUrl:url,...options,mailer:{real:true,send:async mail=>{mails.push(mail);}}});
  await new Promise(resolve=>app.server.listen(port,'127.0.0.1',resolve));
  // Conta pronta para a comunidade, com o e-mail confirmado.
  async function member(handle,{visibility='public',profile=true}={}) {
    const call=client(url), email=handle+'@exemplo.com';
    await call('signup',{body:{email,password:'uma frase bem comprida',accept}});
    app.db.run('UPDATE users SET verified=1 WHERE email=?',email);
    if(profile)await call('social/me',{body:{handle,name:handle[0].toUpperCase()+handle.slice(1),bio:'Bio de '+handle,visibility}});
    const {user}=(await call('session')).data;
    return Object.assign(call,{id:user.id,email});
  }
  return {...app,app,member,dir,port,url,mails,
    code:name=>new RegExp(`#${name}=([\\w-]+)`).exec(mails.findLast(m=>m.text.includes('#'+name)).text)[1],
    async stop(keep) {await app.close();if(!keep)await fs.rm(dir,{recursive:true,force:true});}};
}
// Cliente simples com os próprios cookies. Cada um representa um aparelho.
function client(url) {
  let cookie='';
  return async function call(path,{body,raw,method,headers={}}={}) {
    const verb=method || (body?'POST':raw?'PUT':'GET');
    const response=await fetch(url+'/api/'+path,{method:verb,
      headers:{'X-NeoFit':'1',...(body?{'Content-Type':'application/json'}:{}),cookie,...headers},body:body?JSON.stringify(body):raw});
    const set=response.headers.get('set-cookie');
    if(set)cookie=set.split(';')[0];
    const buffer=Buffer.from(await response.arrayBuffer());
    let data=null;
    try {data=JSON.parse(buffer);} catch {/* foto */}
    return {status:response.status,data,buffer,headers:response.headers};
  };
}
// Menor estrutura que o servidor reconhece como foto, com ou sem blocos extras.
const jpeg=(...extra)=>Buffer.concat([Buffer.from('ffd8','hex'),...extra,Buffer.from('ffc0000b080001000101011100ffda0008010100003f00'+'aa'+'ffd9','hex')]);
module.exports={startServer,client,jpeg};
