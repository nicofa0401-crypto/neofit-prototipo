// Senhas, sessões e códigos de uso único. O banco guarda só resumos dos segredos.
const {randomBytes,randomUUID,scrypt,timingSafeEqual,createHash}=require('node:crypto');
const {promisify}=require('node:util');
const derive=promisify(scrypt);

const COST={N:32768,r:8,p:3}, SIZE=32;
const DAY=864e5, SESSION=60*DAY;
const LIFE={reset:30*6e4,verify:3*DAY};
const digest=token=>createHash('sha256').update(String(token)).digest('hex');
const sameText=(a,b)=>typeof a==='string' && timingSafeEqual(Buffer.from(digest(a.trim())),Buffer.from(digest(b)));
const newToken=()=>randomBytes(32).toString('base64url');

async function hashPassword(password) {
  const salt=randomBytes(16);
  const key=await derive(password.normalize('NFKC'),salt,SIZE,{...COST,maxmem:128*COST.N*COST.r*2});
  return ['scrypt',COST.N,COST.r,COST.p,salt.toString('base64'),key.toString('base64')].join('$');
}
async function checkPassword(password,stored) {
  const [,N,r,p,salt,key]=stored.split('$');
  const expected=Buffer.from(key,'base64');
  const actual=await derive(password.normalize('NFKC'),Buffer.from(salt,'base64'),expected.length,{N:+N,r:+r,p:+p,maxmem:128*N*r*2});
  return timingSafeEqual(actual,expected);
}
// Um e-mail desconhecido gasta o mesmo tempo que uma senha errada.
const decoy=hashPassword(newToken());

function openSession(db,user,agent,now=Date.now()) {
  const token=newToken();
  db.run('INSERT INTO sessions VALUES (?,?,?,?,?,?,?)',digest(token),randomUUID(),user,String(agent||'').slice(0,300),now,now,now+SESSION);
  return {token,maxAge:SESSION/1000};
}
function findSession(db,token,now=Date.now()) {
  if(!token)return null;
  const session=db.get(`SELECT s.id,s.hash,s.seen,u.id user,u.email,u.verified,u.rev,u.role,u.suspended FROM sessions s
    JOIN users u ON u.id=s.user WHERE s.hash=? AND s.expires>?`,digest(token),now);
  if(!session)return null;
  if(now-session.seen>36e5)db.run('UPDATE sessions SET seen=? WHERE hash=?',now,session.hash);
  return session;
}
function createCode(db,user,kind,now=Date.now()) {
  const token=newToken();
  db.transaction(()=>{
    db.run('DELETE FROM tokens WHERE user=? AND kind=?',user,kind);
    db.run('INSERT INTO tokens VALUES (?,?,?,?)',digest(token),user,kind,now+LIFE[kind]);
  });
  return token;
}
// Apagar e conferir no mesmo comando impede dois usos simultâneos.
function useCode(db,token,kind,now=Date.now()) {
  const row=db.get('DELETE FROM tokens WHERE hash=? AND kind=? RETURNING user,expires',digest(token),kind);
  return row && row.expires>now?row.user:null;
}

// Limite de tentativas em memória. Reiniciar o servidor zera a contagem.
function limiter() {
  const hits=new Map();
  return {
    allow(key,max,windowMs,now=Date.now()) {
      const recent=(hits.get(key)?.times||[]).filter(t=>now-t<windowMs);
      if(recent.length>=max)return false;
      hits.set(key,{times:[...recent,now],until:now+windowMs});
      return true;
    },
    reset:key=>hits.delete(key),
    clean(now=Date.now()) {for(const [key,{until}] of hits)if(until<now)hits.delete(key);}
  };
}
module.exports={hashPassword,checkPassword,decoy,openSession,findSession,createCode,useCode,limiter,digest,sameText};
