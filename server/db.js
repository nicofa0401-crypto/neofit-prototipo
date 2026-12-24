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
  ) STRICT;`,
  // Comunidade. Nada aqui aponta para os registros privados: tudo que é compartilhado é uma cópia.
  `ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user';
  ALTER TABLE users ADD COLUMN suspended INTEGER NOT NULL DEFAULT 0;
  CREATE TABLE people (
    user TEXT PRIMARY KEY REFERENCES users ON DELETE CASCADE, handle TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
    search TEXT NOT NULL, bio TEXT NOT NULL, photo TEXT, visibility TEXT NOT NULL CHECK (visibility IN ('public','friends','private')),
    created INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE follows (
    follower TEXT NOT NULL REFERENCES people ON DELETE CASCADE, followed TEXT NOT NULL REFERENCES people ON DELETE CASCADE,
    created INTEGER NOT NULL, PRIMARY KEY (follower,followed)
  ) STRICT;
  CREATE INDEX follows_followed ON follows(followed);
  CREATE TABLE blocks (
    blocker TEXT NOT NULL REFERENCES people ON DELETE CASCADE, blocked TEXT NOT NULL REFERENCES people ON DELETE CASCADE,
    created INTEGER NOT NULL, PRIMARY KEY (blocker,blocked)
  ) STRICT;
  CREATE INDEX blocks_blocked ON blocks(blocked);
  CREATE TABLE communities (id TEXT PRIMARY KEY, name TEXT NOT NULL, about TEXT NOT NULL, notice TEXT, place INTEGER NOT NULL) STRICT;
  INSERT INTO communities (id,name,about,place) VALUES
    ('crossfit','CrossFit','Treinos do dia, técnica e evolução.',1),
    ('musculacao','Musculação','Fichas, cargas e dúvidas de execução.',2),
    ('corrida','Corrida','Ritmo, distância e companhia para correr.',3),
    ('yoga','Yoga e Funcional','Mobilidade, força e respiração.',4),
    ('calistenia','Calistenia','Barra, paralela e peso do corpo.',5);
  CREATE TABLE community_members (
    community TEXT NOT NULL REFERENCES communities ON DELETE CASCADE, user TEXT NOT NULL REFERENCES people ON DELETE CASCADE,
    created INTEGER NOT NULL, PRIMARY KEY (community,user)
  ) STRICT;
  CREATE INDEX community_members_user ON community_members(user);
  CREATE TABLE posts (
    seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, user TEXT NOT NULL REFERENCES people ON DELETE CASCADE,
    audience TEXT NOT NULL CHECK (audience IN ('public','friends','community')), community TEXT REFERENCES communities ON DELETE CASCADE,
    text TEXT NOT NULL, photo TEXT, workout TEXT, removed INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX posts_user ON posts(user,seq);
  CREATE INDEX posts_community ON posts(community,seq);
  CREATE TABLE likes (post TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE, user TEXT NOT NULL REFERENCES people ON DELETE CASCADE,
    PRIMARY KEY (post,user)) STRICT;
  CREATE TABLE saves (post TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE, user TEXT NOT NULL REFERENCES people ON DELETE CASCADE,
    PRIMARY KEY (user,post)) STRICT;
  CREATE TABLE hides (post TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE, user TEXT NOT NULL REFERENCES people ON DELETE CASCADE,
    PRIMARY KEY (user,post)) STRICT;
  CREATE TABLE comments (
    seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, post TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user TEXT NOT NULL REFERENCES people ON DELETE CASCADE, text TEXT NOT NULL, removed INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX comments_post ON comments(post,seq);
  CREATE TABLE comment_likes (comment TEXT NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
    user TEXT NOT NULL REFERENCES people ON DELETE CASCADE, PRIMARY KEY (comment,user)) STRICT;
  CREATE TABLE stories (
    seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, user TEXT NOT NULL REFERENCES people ON DELETE CASCADE,
    audience TEXT NOT NULL CHECK (audience IN ('public','friends')), text TEXT NOT NULL, photo TEXT NOT NULL,
    removed INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, expires INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX stories_user ON stories(user,expires);
  CREATE TABLE story_views (story TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE, user TEXT NOT NULL REFERENCES people ON DELETE CASCADE,
    liked INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (story,user)) STRICT;
  CREATE TABLE chats (
    id TEXT PRIMARY KEY, pair TEXT UNIQUE, name TEXT, owner TEXT REFERENCES people ON DELETE SET NULL, created INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE chat_members (
    chat TEXT NOT NULL REFERENCES chats ON DELETE CASCADE, user TEXT NOT NULL REFERENCES people ON DELETE CASCADE,
    since INTEGER NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY (chat,user)
  ) STRICT;
  CREATE INDEX chat_members_user ON chat_members(user);
  CREATE TABLE messages (
    seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, chat TEXT NOT NULL REFERENCES chats ON DELETE CASCADE,
    user TEXT REFERENCES people ON DELETE CASCADE, text TEXT NOT NULL, photo TEXT, plan TEXT,
    post TEXT REFERENCES posts(id) ON DELETE SET NULL, story TEXT REFERENCES stories(id) ON DELETE SET NULL,
    removed INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX messages_chat ON messages(chat,seq);
  CREATE TABLE shared_photos (
    id TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES users ON DELETE CASCADE, size INTEGER NOT NULL, created INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX shared_photos_user ON shared_photos(user);
  CREATE TABLE notices (
    seq INTEGER PRIMARY KEY AUTOINCREMENT, user TEXT NOT NULL REFERENCES people ON DELETE CASCADE,
    kind TEXT NOT NULL, actor TEXT REFERENCES people ON DELETE CASCADE, post TEXT REFERENCES posts(id) ON DELETE CASCADE,
    chat TEXT REFERENCES chats ON DELETE CASCADE, read INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX notices_user ON notices(user,seq);
  CREATE TABLE reports (
    id TEXT PRIMARY KEY, reporter TEXT REFERENCES people ON DELETE SET NULL, author TEXT NOT NULL REFERENCES people ON DELETE CASCADE,
    kind TEXT NOT NULL, target TEXT NOT NULL, reason TEXT NOT NULL, note TEXT NOT NULL, copy TEXT NOT NULL,
    state TEXT NOT NULL DEFAULT 'open', moderator TEXT, created INTEGER NOT NULL, closed INTEGER, UNIQUE (reporter,kind,target)
  ) STRICT;`,
  // Cada aceite guarda a versão do texto que a pessoa leu.
  `CREATE TABLE consents (
    user TEXT NOT NULL REFERENCES users ON DELETE CASCADE, kind TEXT NOT NULL CHECK (kind IN ('terms','adult','health')),
    version TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (user,kind,version)
  ) STRICT;`,
  // O endereço de aviso pertence à sessão. Sair ou desconectar o aparelho também o apaga.
  `CREATE TABLE push (
    endpoint TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES users ON DELETE CASCADE, session TEXT NOT NULL REFERENCES sessions ON DELETE CASCADE,
    p256dh TEXT NOT NULL, auth TEXT NOT NULL, zone TEXT NOT NULL, minute INTEGER, messages INTEGER NOT NULL, sent TEXT, created INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX push_user ON push(user);
  CREATE INDEX push_session ON push(session);`];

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
