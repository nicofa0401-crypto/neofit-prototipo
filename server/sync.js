// Cada registro tem uma revisão por conta. O servidor recusa quem edita uma versão antiga e devolve a atual.
// A escolha entre duas edições fica no aparelho, que conhece as duas.
const Records=require('../records.js');

const PAGE=500, MAX_RECORDS=60000, MAX_BYTES=40*1024*1024;

function pull(db,user,since) {
  const rows=db.all('SELECT key,value,rev,at FROM records WHERE user=? AND rev>? ORDER BY rev LIMIT ?',user,since,PAGE+1);
  const more=rows.length>PAGE;
  const page=rows.slice(0,PAGE);
  return {epoch:db.epoch,more,rev:page.at(-1)?.rev ?? since,
    records:page.map(r=>({...r,value:r.value===null?null:JSON.parse(r.value)}))};
}
function push(db,user,changes,now=Date.now()) {
  const photos=new Set(), missing=new Set();
  const results=db.transaction(()=>{
    let {rev}=db.get('SELECT rev FROM users WHERE id=?',user);
    const usage=db.get('SELECT COUNT(*) count,COALESCE(SUM(LENGTH(value)),0) bytes FROM records WHERE user=?',user);
    const list=changes.map(change=>{
      const {key,base}=change||{};
      const value=Records.clean(key,change?.value===undefined?NaN:change.value);
      if(value===undefined || !Number.isSafeInteger(base))return {key:String(key).slice(0,220),status:'invalid'};
      const current=db.get('SELECT value,rev,at FROM records WHERE user=? AND key=?',user,key);
      const old=current?.value==null?null:JSON.parse(current.value);
      // Repetir um envio que já chegou não cria outra revisão.
      if(current && Records.stable(old)===Records.stable(value))return {key,status:'ok',rev:current.rev};
      if(!current && value===null)return {key,status:'ok',rev:0};
      if((current?.rev ?? 0)!==base)return {key,status:'conflict',rev:current?.rev ?? 0,value:old,at:current?.at ?? 0};
      const json=value===null?null:JSON.stringify(value);
      usage.count+=current?0:1;
      usage.bytes+=(json?.length ?? 0)-(current?.value?.length ?? 0);
      if(json!==null && (usage.count>MAX_RECORDS || usage.bytes>MAX_BYTES))return {key,status:'full'};
      const at=Number.isFinite(change.at)?Math.max(0,Math.min(now,Math.round(change.at))):now;
      db.run(`INSERT INTO records VALUES (?,?,?,?,?)
        ON CONFLICT DO UPDATE SET value=excluded.value,rev=excluded.rev,at=excluded.at`,user,key,json,++rev,at);
      if(old?.photo && old.photo!==value?.photo)photos.add(old.photo);
      if(value?.photo && !db.get('SELECT 1 FROM photos WHERE user=? AND id=?',user,value.photo))missing.add(value.photo);
      return {key,status:'ok',rev};
    });
    db.run('UPDATE users SET rev=? WHERE id=?',rev,user);
    return list;
  });
  return {epoch:db.epoch,results,missing:[...missing],released:[...photos]};
}
module.exports={pull,push};
