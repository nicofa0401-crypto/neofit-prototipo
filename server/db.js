// Banco relacional em um único arquivo. Cada passo roda uma vez e fica registrado em user_version.
const {DatabaseSync}=require('node:sqlite');
const {randomUUID}=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');

const STEPS=[`
  CREATE TABLE info (name TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
  CREATE TABLE users (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password TEXT NOT NULL,
    verified INTEGER NOT NULL DEFAULT 0, rev INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE sessions (
    hash TEXT PRIMARY KEY, id TEXT NOT NULL UNIQUE, user TEXT NOT NULL REFERENCES users ON DELETE CASCADE,
    agent TEXT NOT NULL, created INTEGER NOT NULL, seen INTEGER NOT NULL, expires INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX sessions_user ON sessions(user);
  CREATE TABLE tokens (
    hash TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES users ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('reset','verify')), expires INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX tokens_user ON tokens(user,kind);
  CREATE TABLE records (
    user TEXT NOT NULL REFERENCES users ON DELETE CASCADE, key TEXT NOT NULL,
    value TEXT, rev INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (user,key)
  ) STRICT;
  CREATE UNIQUE INDEX records_rev ON records(user,rev);
  CREATE TABLE photos (
    user TEXT NOT NULL REFERENCES users ON DELETE CASCADE, id TEXT NOT NULL,
    size INTEGER NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (user,id)
  ) STRICT;`];

function openDatabase(dir) {
  fs.mkdirSync(dir,{recursive:true});
  const db=new DatabaseSync(path.join(dir,'neofit.db'));
  db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA secure_delete=ON;');
  const {user_version:version}=db.prepare('PRAGMA user_version').get();
  if(version>STEPS.length)throw Error('O banco foi criado por uma versão mais nova do servidor.');
  const statements=new Map();
  const query=sql=>{
    if(!statements.has(sql))statements.set(sql,db.prepare(sql));
    return statements.get(sql);
  };
  const store={
    get:(sql,...args)=>query(sql).get(...args),
    all:(sql,...args)=>query(sql).all(...args),
    run:(sql,...args)=>query(sql).run(...args),
    raw:db,
    close:()=>db.close(),
    transaction(work) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const result=work();
        db.exec('COMMIT');
        return result;
      } catch(error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }
  };
  for(let i=version;i<STEPS.length;i++)store.transaction(()=>{
    db.exec(STEPS[i]);
    db.exec(`PRAGMA user_version=${i+1}`);
  });
  // A época muda quando um backup é restaurado. Os aparelhos percebem e conferem tudo de novo.
  store.run('INSERT OR IGNORE INTO info VALUES (?,?)','epoch',randomUUID());
  store.epoch=store.get("SELECT value FROM info WHERE name='epoch'").value;
  return store;
}
module.exports={openDatabase};
