// Fotos em disco, em uma pasta por conta. O navegador nunca recebe o caminho.
const fs=require('node:fs/promises');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {cleanJpeg}=require('./jpeg.js');

const MAX=3*1024*1024, QUOTA=300*1024*1024, DAY=864e5;
const PHOTO_ID=/^[\w-]{1,80}$/;

function createPhotos(db,dir) {
  const root=path.join(dir,'media');
  const folder=user=>path.join(root,user);
  const file=(user,id)=>path.join(folder(user),id+'.jpg');
  const used=(user,id)=>!!db.get(`SELECT 1 FROM records WHERE user=? AND key>='meal:' AND key<'meal;'
    AND value IS NOT NULL AND json_extract(value,'$.photo')=? LIMIT 1`,user,id);
  const find=(user,id)=>db.get('SELECT * FROM photos WHERE user=? AND id=?',user,id);
  async function save(user,id,raw) {
    // O aplicativo já redesenha a foto. O servidor confere, porque outro programa pode enviar o original.
    const data=cleanJpeg(raw);
    if(!data)return 'type';
    const total=db.get('SELECT COALESCE(SUM(size),0) total FROM photos WHERE user=? AND id<>?',user,id).total;
    if(total+data.length>QUOTA)return 'quota';
    await fs.mkdir(folder(user),{recursive:true});
    const draft=path.join(folder(user),randomUUID()+'.tmp');
    await fs.writeFile(draft,data,{mode:0o600});
    await fs.rename(draft,file(user,id));
    try {
      db.run('INSERT INTO photos VALUES (?,?,?,?) ON CONFLICT DO UPDATE SET size=excluded.size,created=excluded.created',
        user,id,data.length,Date.now());
    } catch(error) {
      // A conta pode ter sido excluída durante o envio.
      await fs.rm(file(user,id),{force:true});
      throw error;
    }
    return null;
  }
  async function remove(user,id) {
    db.run('DELETE FROM photos WHERE user=? AND id=?',user,id);
    await fs.rm(file(user,id),{force:true});
  }
  return {
    MAX,PHOTO_ID,find,save,used,
    read:(user,id)=>fs.readFile(file(user,id)),
    list:user=>db.all('SELECT id,size,created FROM photos WHERE user=? ORDER BY created',user),
    async release(user,ids) {for(const id of ids)if(!used(user,id))await remove(user,id);},
    removeAll:user=>fs.rm(folder(user),{recursive:true,force:true}),
    // O envio da foto vem antes do registro. A espera de um dia protege um envio em andamento.
    async sweep(now=Date.now()) {
      for(const {user,id} of db.all('SELECT user,id FROM photos WHERE created<?',now-DAY))
        if(!used(user,id))await remove(user,id);
    }
  };
}
module.exports={createPhotos};
