// Fotos da comunidade. São cópias separadas das fotos do diário e cada leitura confere quem está pedindo.
const fs=require('node:fs/promises');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {cleanJpeg}=require('./jpeg.js');
const {VISIBLE_POST,VISIBLE_STORY,BLOCKED}=require('./social-rules.js');

const MAX=3*1024*1024, QUOTA=300*1024*1024, DAY=864e5;
function createSharedPhotos(db,dir) {
  const file=(user,id)=>path.join(dir,'media',user,`c-${id}.jpg`);
  const used=id=>!!db.get(`SELECT 1 FROM posts WHERE photo=$id UNION ALL SELECT 1 FROM stories WHERE photo=$id
    UNION ALL SELECT 1 FROM people WHERE photo=$id UNION ALL SELECT 1 FROM messages WHERE photo=$id
    UNION ALL SELECT 1 FROM reports WHERE state='open' AND json_extract(copy,'$.photo')=$id LIMIT 1`,{id});
  async function remove(id) {
    const row=db.get('DELETE FROM shared_photos WHERE id=? RETURNING user',id);
    if(row)await fs.rm(file(row.user,id),{force:true});
  }
  return {
    MAX,used,
    owns:(user,id)=>!!db.get('SELECT 1 FROM shared_photos WHERE id=? AND user=?',id,user),
    async save(user,raw) {
      const data=cleanJpeg(raw);
      if(!data)return {problem:'type'};
      if(db.get('SELECT COALESCE(SUM(size),0) total FROM shared_photos WHERE user=?',user).total+data.length>QUOTA)return {problem:'quota'};
      const id=randomUUID();
      await fs.mkdir(path.dirname(file(user,id)),{recursive:true});
      await fs.writeFile(file(user,id),data,{mode:0o600});
      try {db.run('INSERT INTO shared_photos VALUES (?,?,?,?)',id,user,data.length,Date.now());} catch(error) {
        await fs.rm(file(user,id),{force:true});
        throw error;
      }
      return {id};
    },
    async read(me,id,moderator) {
      const row=db.get('SELECT user FROM shared_photos WHERE id=?',id);
      if(!row)return null;
      const allowed=row.user===me || db.get(`SELECT 1 FROM people WHERE photo=$id AND NOT ${BLOCKED('people.user')}
        UNION ALL SELECT 1 FROM posts p WHERE p.photo=$id AND ${VISIBLE_POST}
        UNION ALL SELECT 1 FROM stories s WHERE s.photo=$id AND ${VISIBLE_STORY}
        UNION ALL SELECT 1 FROM messages m JOIN chat_members c ON c.chat=m.chat AND c.user=$me AND m.seq>c.since
          WHERE m.photo=$id AND m.removed=0 AND NOT ${BLOCKED('m.user')} LIMIT 1`,{id,me,now:Date.now()}) ||
        (moderator && db.get("SELECT 1 FROM reports WHERE state='open' AND json_extract(copy,'$.photo')=? LIMIT 1",id));
      return allowed?fs.readFile(file(row.user,id)).catch(()=>null):null;
    },
    list:user=>db.all('SELECT id FROM shared_photos WHERE user=? ORDER BY created',user),
    readOwn:(user,id)=>fs.readFile(file(user,id)).catch(()=>null),
    async release(...ids) {for(const id of ids)if(id && !used(id))await remove(id);},
    async sweep(now=Date.now()) {
      for(const {id} of db.all('SELECT id FROM shared_photos WHERE created<?',now-DAY))if(!used(id))await remove(id);
    }
  };
}
module.exports={createSharedPhotos};
