// Servidor temporário com banco, fotos e e-mails em uma pasta descartável.
const fs=require('node:fs/promises');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {createApp}=require('../server/app.js');

const freePort=()=>new Promise(resolve=>{
  const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port));});
});
async function startServer({dir,port}={}) {
  dir??=await fs.mkdtemp(path.join(os.tmpdir(),'neofit-'));
  port??=await freePort();
  const mails=[];
  const url=`http://localhost:${port}`;
  const app=createApp({dir,publicUrl:url,mailer:{real:true,send:async mail=>{mails.push(mail);}}});
  await new Promise(resolve=>app.server.listen(port,'127.0.0.1',resolve));
  return {...app,app,dir,port,url,mails,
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
module.exports={startServer,client};
