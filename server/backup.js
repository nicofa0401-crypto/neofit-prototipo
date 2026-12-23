// Cópias do banco e das fotos. Uso: node backup.js criar | listar | restaurar <nome>
const fs=require('node:fs/promises');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {DatabaseSync,backup}=require('node:sqlite');

const KEEP=7;
const NAME=/^\d{4}-\d\d-\d\d-\d{6}$/;
const deletions=backupDir=>path.join(backupDir,'contas-excluidas.txt');
async function recordDeletion(backupDir,user) {
  await fs.mkdir(backupDir,{recursive:true});
  await fs.appendFile(deletions(backupDir),user+'\n');
}
const exists=file=>fs.access(file).then(()=>true,()=>false);
async function list(backupDir) {
  const names=await fs.readdir(backupDir).catch(()=>[]);
  return names.filter(n=>NAME.test(n)).sort();
}
// Uma foto nunca é alterada no lugar, então um vínculo no mesmo disco basta. Em outro disco, copia.
async function copyTree(from,to) {
  await fs.mkdir(to,{recursive:true});
  for(const item of await fs.readdir(from,{withFileTypes:true}).catch(()=>[])) {
    const source=path.join(from,item.name), target=path.join(to,item.name);
    if(item.isDirectory())await copyTree(source,target);
    else if(!item.name.endsWith('.tmp'))await fs.link(source,target).catch(()=>fs.copyFile(source,target))
      .catch(error=>{if(error.code!=='ENOENT')throw error;});
  }
}
async function createBackup(db,dir,backupDir,now=new Date()) {
  const name=now.toISOString().slice(0,19).replace('T','-').replaceAll(':','');
  const draft=path.join(backupDir,name+'.parcial');
  await fs.rm(draft,{recursive:true,force:true});
  await fs.mkdir(draft,{recursive:true});
  await backup(db,path.join(draft,'neofit.db'));
  await copyTree(path.join(dir,'media'),path.join(draft,'media'));
  await fs.rename(draft,path.join(backupDir,name));
  for(const old of (await list(backupDir)).slice(0,-KEEP))await fs.rm(path.join(backupDir,old),{recursive:true,force:true});
  return name;
}
// Rode com o servidor parado. Os dados atuais são guardados em uma pasta ao lado.
async function restoreBackup(dir,backupDir,name) {
  if(!NAME.test(name) || !await exists(path.join(backupDir,name,'neofit.db')))throw Error('Backup não encontrado.');
  const source=path.join(backupDir,name);
  const aside=path.join(dir,'antes-da-restauracao-'+Date.now());
  await fs.mkdir(aside,{recursive:true});
  for(const item of ['neofit.db','neofit.db-wal','neofit.db-shm','media'])
    if(await exists(path.join(dir,item)))await fs.rename(path.join(dir,item),path.join(aside,item));
  await fs.copyFile(path.join(source,'neofit.db'),path.join(dir,'neofit.db'));
  await copyTree(path.join(source,'media'),path.join(dir,'media'));
  const db=new DatabaseSync(path.join(dir,'neofit.db'));
  try {
    db.exec('PRAGMA foreign_keys=ON');
    db.prepare("UPDATE info SET value=? WHERE name='epoch'").run(randomUUID());
    // Sessões e códigos antigos podem ter sido encerrados depois do backup.
    db.exec('DELETE FROM sessions; DELETE FROM tokens;');
    const deleted=await fs.readFile(deletions(backupDir),'utf8').catch(()=>'');
    for(const user of deleted.split('\n').filter(u=>/^[\w-]{36}$/.test(u))) {
      db.prepare('DELETE FROM users WHERE id=?').run(user);
      await fs.rm(path.join(dir,'media',user),{recursive:true,force:true});
    }
  } finally {db.close();}
  return aside;
}
module.exports={recordDeletion,createBackup,restoreBackup,list};

if(require.main===module) {
  const {dir,backupDir}=require('./config.js');
  const [action,name]=process.argv.slice(2);
  (async()=>{
    if(action==='listar')console.log((await list(backupDir)).join('\n') || 'Nenhum backup.');
    else if(action==='criar') {
      const db=new DatabaseSync(path.join(dir,'neofit.db'));
      try {console.log('Backup criado:',await createBackup(db,dir,backupDir));} finally {db.close();}
    } else if(action==='restaurar' && name)console.log('Backup restaurado. Os dados anteriores estão em',await restoreBackup(dir,backupDir,name));
    else console.log('Uso: node backup.js criar | listar | restaurar <nome>');
  })().catch(error=>{console.error(error.message);process.exitCode=1;});
}
