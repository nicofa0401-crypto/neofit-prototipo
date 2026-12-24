// Rotas da comunidade. Toda leitura e toda ação conferem no banco se a pessoa pode ver o item.
const {randomUUID}=require('node:crypto');
const Records=require('../records.js');
const Agenda=require('../agenda.js');
const {BLOCKED,FOLLOWING,FOLLOWED_BY,FRIEND,ACTIVE,VISIBLE_POST,VISIBLE_STORY}=require('./social-rules.js');

const PAGE=20, HOUR=36e5, DAY=864e5, MAX_GROUP=50;
const RESERVED=new Set(['neofit','admin','administrador','suporte','ajuda','moderador','moderacao','moderação','equipe','oficial','sistema']);
const REASONS=['spam','ofensa','nudez','risco','falso','outro'];

function createSocial({db,live,push,photos,refuse,limit,readJson,readBody,mustVerify}) {
  const normalize=Agenda.normalize;

  /* ---------- entrada ---------- */
  function text(value,max,{min=0,name='O texto'}={}) {
    if(typeof value!=='string')refuse(400,'Pedido inválido.');
    const clean=value.replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim();
    if(clean.length>max)refuse(400,`${name} pode ter até ${max} caracteres.`);
    if(clean.length<min)refuse(400,`${name} está em branco.`);
    return clean;
  }
  const uuid=value=>typeof value==='string' && /^[0-9a-f-]{36}$/.test(value)?value:refuse(400,'Pedido inválido.');
  const cursor=url=>{
    const before=Number(url.searchParams.get('before') || Number.MAX_SAFE_INTEGER);
    return Number.isSafeInteger(before) && before>0?before:refuse(400,'Pedido inválido.');
  };
  const missing=()=>refuse(404,'Este item não está mais disponível.','missing');
  function ownPhoto(me,id) {
    if(id==null)return null;
    return photos.owns(me,uuid(id))?id:refuse(400,'Envie a foto de novo.');
  }
  // O resumo não leva cargas nem a lista de séries. O histórico detalhado continua privado.
  function workout(value) {
    if(value==null)return null;
    const whole=(n,max)=>Number.isSafeInteger(n) && n>=0 && n<=max?n:refuse(400,'Treino inválido.');
    if(!Agenda.valid(String(value.day)))refuse(400,'Treino inválido.');
    return JSON.stringify({title:text(value.title,200,{min:1}),day:value.day,minutes:whole(value.minutes,6000),
      exercises:whole(value.exercises,500),sets:whole(value.sets,5000)});
  }
  function plan(value) {
    if(value==null)return null;
    const clean=Records.clean('template:x',{...value,id:'x',at:0});
    if(!clean?.ex.length || !clean.t.trim())refuse(400,'Treino inválido.');
    return JSON.stringify({t:clean.t,ex:clean.ex.map(({n,eq,sets,reps,rest,unit})=>({n,eq,sets,reps,kg:0,rest,unit}))});
  }

  /* ---------- pessoas ---------- */
  const CARD=`a.user id,a.handle,a.name,a.photo,${FOLLOWING('a.user')} following,${FOLLOWED_BY('a.user')} followsMe`;
  const card=row=>{
    const {id,handle,name,photo,following,followsMe}=row;
    const friend=!!(following && followsMe);
    return {id,handle,name,photo,following:!!following,followsMe:!!followsMe,friend,online:friend && live.online(id)};
  };
  const cardOf=(me,id)=>{
    const row=db.get(`SELECT ${CARD} FROM people a WHERE a.user=$id`,{me,id});
    return row && {...card(row),me:id===me};
  };
  const blocked=(me,id)=>!!db.get(`SELECT ${BLOCKED('$id')} yes`,{me,id}).yes;
  const friends=(me,id)=>!!db.get(`SELECT ${FRIEND('$id')} yes`,{me,id}).yes;
  function reachable(me,id) {
    const person=db.get(`SELECT a.*,${FRIEND('a.user')} friend,${FOLLOWED_BY('a.user')} followsMe FROM people a
      WHERE a.user=$id AND NOT ${BLOCKED('a.user')} AND ${ACTIVE('a.user')}`,{me,id:uuid(id)});
    return person || refuse(404,'Este perfil não está disponível.','missing');
  }
  const mine=me=>{
    const {user,handle,name,bio,photo,visibility}=db.get('SELECT * FROM people WHERE user=?',me);
    return {id:user,handle,name,bio,photo,visibility,...counts(me,me)};
  };
  const counts=(me,id)=>db.get(`SELECT (SELECT COUNT(*) FROM follows WHERE followed=$id) followers,
    (SELECT COUNT(*) FROM follows WHERE follower=$id) followingCount,
    (SELECT COUNT(*) FROM posts p WHERE p.user=$id AND ${VISIBLE_POST}) posts`,{me,id});

  /* ---------- avisos ---------- */
  function notify(user,kind,actor,{post=null,chat=null}={}) {
    if(user===actor || (actor && blocked(user,actor)))return;
    db.run('DELETE FROM notices WHERE user=? AND kind=? AND actor IS ? AND post IS ? AND chat IS ?',user,kind,actor,post,chat);
    db.run('INSERT INTO notices (user,kind,actor,post,chat,created) VALUES (?,?,?,?,?,?)',user,kind,actor,post,chat,Date.now());
    live.send(user,'notice');
  }
  const forget=(user,kind,actor,post=null)=>db.run('DELETE FROM notices WHERE user=? AND kind=? AND actor=? AND post IS ?',user,kind,actor,post);
  const unreadChats=me=>db.all(`SELECT c.chat,COUNT(m.seq) count FROM chat_members c JOIN messages m ON m.chat=c.chat AND m.seq>c.seen AND m.seq>c.since
    WHERE c.user=$me AND m.user IS NOT $me AND m.removed=0 AND NOT ${BLOCKED('m.user')} GROUP BY c.chat`,{me});
  const badges=me=>({chats:unreadChats(me).length,notices:db.get('SELECT COUNT(*) n FROM notices WHERE user=? AND read=0',me).n});

  /* ---------- publicações ---------- */
  const POST=`p.seq,p.id,p.user,p.audience,p.community,p.text,p.photo,p.workout,p.created,
    (SELECT COUNT(*) FROM likes l WHERE l.post=p.id) likes,
    (SELECT COUNT(*) FROM comments k WHERE k.post=p.id AND k.removed=0 AND ${ACTIVE('k.user')} AND NOT ${BLOCKED('k.user')}) comments,
    EXISTS(SELECT 1 FROM likes l WHERE l.post=p.id AND l.user=$me) liked,
    EXISTS(SELECT 1 FROM saves v WHERE v.post=p.id AND v.user=$me) saved,
    (SELECT name FROM communities WHERE id=p.community) communityName`;
  const post=(me,row)=>({...row,user:undefined,author:cardOf(me,row.user),liked:!!row.liked,saved:!!row.saved,
    workout:row.workout && JSON.parse(row.workout)});
  function posts(me,where,params,before=Number.MAX_SAFE_INTEGER,join='') {
    const rows=db.all(`SELECT ${POST} FROM posts p ${join} WHERE ${VISIBLE_POST} AND p.seq<$before AND ${where}
      ORDER BY p.seq DESC LIMIT ${PAGE+1}`,{me,before,...params});
    return {posts:rows.slice(0,PAGE).map(row=>post(me,row)),next:rows.length>PAGE?rows[PAGE-1].seq:null};
  }
  const visiblePost=(me,id)=>db.get(`SELECT p.* FROM posts p WHERE p.id=$id AND ${VISIBLE_POST}`,{me,id:uuid(id)}) || missing();
  // Repetir um envio com o mesmo identificador devolve o item que já existe.
  function repeated(table,id,me) {
    const old=db.get(`SELECT user FROM ${table} WHERE id=?`,uuid(id));
    if(old && old.user!==me)refuse(400,'Pedido inválido.');
    return !!old;
  }

  /* ---------- conversas ---------- */
  const member=(me,id)=>db.get(`SELECT c.*,h.pair,h.name,h.owner FROM chat_members c JOIN chats h ON h.id=c.chat
    WHERE c.chat=? AND c.user=?`,uuid(id),me) || refuse(404,'Esta conversa não está disponível.','missing');
  const memberIds=id=>db.all('SELECT user FROM chat_members WHERE chat=? ORDER BY rowid',id).map(r=>r.user);
  const lastSeq=()=>db.get('SELECT COALESCE(MAX(seq),0) seq FROM messages').seq;
  const tell=(id,type='chat')=>memberIds(id).forEach(user=>live.send(user,type,{chat:id}));
  function message(me,row) {
    const {seq,id,user,photo,created,removed}=row;
    if(removed)return {seq,id,author:user && cardOf(me,user),text:'',removed:true,created};
    let shared=null;
    if(row.shared) {
      const found=db.get(`SELECT ${POST} FROM posts p WHERE p.id=$id AND ${VISIBLE_POST}`,{me,id:row.shared});
      shared=found?post(me,found):{missing:true};
    }
    return {seq,id,author:user && cardOf(me,user),text:row.text,photo,plan:row.plan && JSON.parse(row.plan),post:shared,
      story:!!row.reply,created};
  }
  const MESSAGE='m.seq,m.id,m.user,m.text,m.photo,m.plan,m.post shared,m.story reply,m.removed,m.created';
  function chatInfo(me,id) {
    const chat=member(me,id), people=memberIds(id).map(user=>cardOf(me,user));
    const other=chat.pair?people.find(p=>!p.me) ?? null:null;
    return {id,direct:!!chat.pair,name:chat.pair?other?.name ?? 'Conta excluída':chat.name,other,people,mine:chat.owner===me,
      canSend:!chat.pair || !!(other && other.friend && !blocked(me,other.id))};
  }
  function direct(me,id) {
    const pair=[me,id].sort().join(':');
    let chat=db.get('SELECT id FROM chats WHERE pair=?',pair)?.id;
    if(!chat)db.transaction(()=>{
      chat=randomUUID();
      db.run('INSERT INTO chats VALUES (?,?,NULL,NULL,?)',chat,pair,Date.now());
      for(const user of [me,id])db.run('INSERT INTO chat_members VALUES (?,?,0,0)',chat,user);
    });
    return chat;
  }
  function join(chat,user) {
    const seq=lastSeq();
    return db.run('INSERT INTO chat_members VALUES (?,?,?,?) ON CONFLICT DO NOTHING',chat,user,seq,seq).changes;
  }
  function leave(chat,user) {
    db.transaction(()=>{
      db.run('DELETE FROM chat_members WHERE chat=? AND user=?',chat,user);
      const [next]=memberIds(chat);
      if(!next)db.run('DELETE FROM chats WHERE id=?',chat);
      else db.run('UPDATE chats SET owner=? WHERE id=? AND owner=?',next,chat,user);
    });
  }
  function pickFriends(me,list) {
    if(!Array.isArray(list) || !list.length || list.length>MAX_GROUP-1)refuse(400,'Escolha de 1 a 49 amigos.');
    const ids=[...new Set(list.map(uuid))];
    if(!ids.every(id=>friends(me,id) && !blocked(me,id)))refuse(403,'Só é possível convidar amigos.');
    return ids;
  }
  function send(me,chat,data) {
    const info=chatInfo(me,chat);
    if(!info.canSend)refuse(403,'Só amigos podem trocar mensagens diretas.','friends');
    if(repeated('messages',data.id,me))return;
    const photo=ownPhoto(me,data.photo), sheet=plan(data.plan);
    const shared=data.post==null?null:visiblePost(me,data.post).id;
    const body=text(data.text ?? '',2000,{min:photo || sheet || shared?0:1,name:'A mensagem'});
    const {lastInsertRowid}=db.run('INSERT INTO messages (id,chat,user,text,photo,plan,post,story,created) VALUES (?,?,?,?,?,?,?,?,?)',
      data.id,chat,me,body,photo,sheet,shared,data.story ?? null,Date.now());
    db.run('UPDATE chat_members SET seen=? WHERE chat=? AND user=?',lastInsertRowid,chat,me);
    tell(chat);
    const {name}=db.get('SELECT name FROM people WHERE user=?',me);
    for(const user of memberIds(chat))if(user!==me && !blocked(me,user))push.message(user,name,chat);
  }

  /* ---------- denúncias ---------- */
  // O nome do treino também é escrito pela pessoa e pode ser o motivo da denúncia.
  const withTitle=(body,json,key)=>[body,json && 'Treino: '+JSON.parse(json)[key]].filter(Boolean).join('\n');
  const TARGETS={
    post:(me,id)=>{const p=visiblePost(me,id);return {author:p.user,copy:{text:withTitle(p.text,p.workout,'title'),photo:p.photo}};},
    comment(me,id) {
      const k=db.get('SELECT * FROM comments WHERE id=? AND removed=0',uuid(id)) || missing();
      visiblePost(me,k.post);
      return {author:k.user,copy:{text:k.text}};
    },
    story(me,id) {
      const s=db.get(`SELECT s.* FROM stories s WHERE s.id=$id AND ${VISIBLE_STORY}`,{me,id:uuid(id),now:Date.now()}) || missing();
      return {author:s.user,copy:{text:s.text,photo:s.photo}};
    },
    message(me,id) {
      const m=db.get(`SELECT m.* FROM messages m JOIN chat_members c ON c.chat=m.chat AND c.user=? AND m.seq>c.since
        WHERE m.id=? AND m.removed=0`,me,uuid(id)) || missing();
      return {author:m.user,copy:{text:withTitle(m.text,m.plan,'t'),photo:m.photo}};
    },
    person(me,id) {const p=reachable(me,id);return {author:p.user,copy:{text:`${p.name}\n${p.bio}`.trim(),photo:p.photo}};}
  };
  const REMOVE={
    post:id=>db.run('UPDATE posts SET removed=1,photo=NULL WHERE id=?',id),
    comment:id=>db.run('UPDATE comments SET removed=1 WHERE id=?',id),
    story:id=>db.run('DELETE FROM stories WHERE id=?',id),
    message:id=>db.run("UPDATE messages SET removed=1,text='',photo=NULL,plan=NULL WHERE id=?",id),
    person:id=>db.run("UPDATE people SET bio='',photo=NULL WHERE user=?",id)
  };
  const onlyModerator=session=>session.role==='moderator' || refuse(403,'Área restrita à moderação.');

  /* ---------- rotas ---------- */
  // free: aceita quem ainda não tem perfil. write: exige conta ativa e, com e-mail real, confirmada.
  const free={
    'GET me':({me,session})=>{
      const person=db.get('SELECT 1 FROM people WHERE user=?',me);
      return {me:person?mine(me):null,moderator:session.role==='moderator',suspended:!!session.suspended,
        verify:mustVerify && !session.verified,badges:person?badges(me):{chats:0,notices:0}};
    },
    async 'POST me'({me,data}) {
      const handle=String(data.handle ?? '').trim().replace(/^@/,'').toLowerCase();
      if(!/^[a-z0-9](?:[a-z0-9._]{1,18})[a-z0-9]$/.test(handle) || /\.\./.test(handle) || RESERVED.has(handle))
        refuse(400,'Use de 3 a 20 letras sem acento, números, ponto ou sublinhado no nome de usuário.','handle');
      const name=text(data.name,40,{min:1,name:'O nome'}), bio=text(data.bio ?? '',160,{name:'A descrição'});
      if(!['public','friends','private'].includes(data.visibility))refuse(400,'Escolha quem pode ver seu perfil.');
      const photo=ownPhoto(me,data.photo);
      if(db.get('SELECT 1 FROM people WHERE handle=? AND user<>?',handle,me))refuse(409,'Esse nome de usuário já está em uso.','handle');
      const old=db.get('SELECT photo FROM people WHERE user=?',me);
      db.run(`INSERT INTO people VALUES (?,?,?,?,?,?,?,?) ON CONFLICT (user) DO UPDATE SET handle=excluded.handle,name=excluded.name,
        search=excluded.search,bio=excluded.bio,photo=excluded.photo,visibility=excluded.visibility`,
        me,handle,name,normalize(name),bio,photo,data.visibility,Date.now());
      if(old?.photo!==photo)await photos.release(old?.photo);
      return {me:mine(me)};
    }
  };
  const read={
    'GET people'({me,url}) {
      limit('search:'+me,120,5);
      const q=normalize(url.searchParams.get('q') || '').replace(/^@/,'').slice(0,40);
      const base=`SELECT ${CARD} FROM people a WHERE a.user<>$me AND ${ACTIVE('a.user')} AND NOT ${BLOCKED('a.user')}`;
      // Perfil privado só aparece para amigos.
      const findable=`(a.visibility<>'private' OR ${FRIEND('a.user')})`;
      if(q) {
        const like=q.replace(/[\\%_]/g,'\\$&');
        return {found:db.all(`${base} AND ${findable} AND (a.handle LIKE $start ESCAPE '\\' OR a.search LIKE $start ESCAPE '\\' OR a.search LIKE $word ESCAPE '\\')
          ORDER BY a.handle=$q DESC,following DESC,a.name LIMIT 30`,{me,q,start:like+'%',word:'% '+like+'%'}).map(card)};
      }
      return {following:db.all(`${base} AND ${FOLLOWING('a.user')} ORDER BY a.name LIMIT 100`,{me}).map(card),
        suggestions:db.all(`${base} AND ${findable} AND NOT ${FOLLOWING('a.user')} AND (${FOLLOWED_BY('a.user')} OR EXISTS(
          SELECT 1 FROM community_members x JOIN community_members y ON y.community=x.community WHERE x.user=$me AND y.user=a.user))
          ORDER BY followsMe DESC,a.created DESC LIMIT 10`,{me}).map(card)};
    },
    'GET relations'({me,url}) {
      const kind=url.searchParams.get('kind');
      const rule={followers:FOLLOWED_BY('a.user'),following:FOLLOWING('a.user'),friends:FRIEND('a.user')}[kind] || refuse(400,'Pedido inválido.');
      return {people:db.all(`SELECT ${CARD} FROM people a WHERE ${rule} AND ${ACTIVE('a.user')} AND NOT ${BLOCKED('a.user')} ORDER BY a.name LIMIT 1000`,{me}).map(card)};
    },
    'GET person'({me,url}) {
      const id=url.searchParams.get('id');
      if(id===me)return {person:{...mine(me),me:true}};
      const person=reachable(me,id);
      const closed=person.visibility!=='public' && !person.friend;
      const base={...cardOf(me,id),closed,canFollow:person.visibility!=='private' || !!person.followsMe || !!person.friend};
      return {person:closed?base:{...base,bio:person.bio,...counts(me,id)}};
    },
    'GET blocks':({me})=>({people:db.all('SELECT a.user id,a.handle,a.name,a.photo FROM blocks b JOIN people a ON a.user=b.blocked WHERE b.blocker=? ORDER BY a.name',me)}),
    'GET feed'({me,url}) {
      const get=name=>url.searchParams.get(name), before=cursor(url);
      if(get('post'))return posts(me,'p.id=$id',{id:uuid(get('post'))});
      if(get('community'))return posts(me,"p.community=$community",{community:get('community')},before);
      if(get('saved'))return posts(me,'EXISTS(SELECT 1 FROM saves v WHERE v.post=p.id AND v.user=$me)',{},before);
      if(get('person')) {
        const id=get('person');
        if(id!==me) {
          const person=reachable(me,id);
          if(person.visibility!=='public' && !person.friend)return {posts:[],next:null};
        }
        return posts(me,'p.user=$id',{id},before);
      }
      return posts(me,`NOT EXISTS(SELECT 1 FROM hides h WHERE h.post=p.id AND h.user=$me)
        AND (p.user=$me OR p.audience='community' OR ${FOLLOWING('p.user')})`,{},before);
    },
    'GET comments'({me,url}) {
      const {id}=visiblePost(me,url.searchParams.get('post'));
      const rows=db.all(`SELECT k.seq,k.id,k.user,k.text,k.created,(SELECT COUNT(*) FROM comment_likes WHERE comment=k.id) likes,
        EXISTS(SELECT 1 FROM comment_likes WHERE comment=k.id AND user=$me) liked FROM comments k
        WHERE k.post=$id AND k.removed=0 AND k.seq<$before AND ${ACTIVE('k.user')} AND NOT ${BLOCKED('k.user')}
        ORDER BY k.seq DESC LIMIT ${PAGE+1}`,{me,id,before:cursor(url)});
      return {next:rows.length>PAGE?rows[PAGE-1].seq:null,
        comments:rows.slice(0,PAGE).reverse().map(({user,liked,...k})=>({...k,liked:!!liked,author:cardOf(me,user)}))};
    },
    'GET stories'({me}) {
      const groups=new Map();
      for(const s of db.all(`SELECT s.*,COALESCE(w.liked,0) liked,w.story IS NOT NULL seen,
        (SELECT COUNT(*) FROM story_views x WHERE x.story=s.id AND x.user<>s.user) views,
        (SELECT COUNT(*) FROM story_views x WHERE x.story=s.id AND x.liked=1) likes
        FROM stories s LEFT JOIN story_views w ON w.story=s.id AND w.user=$me WHERE ${VISIBLE_STORY} ORDER BY s.seq`,{me,now:Date.now()})) {
        if(!groups.has(s.user))groups.set(s.user,{author:cardOf(me,s.user),stories:[]});
        // Quem viu e quem curtiu aparece só para quem publicou.
        groups.get(s.user).stories.push({id:s.id,text:s.text,photo:s.photo,audience:s.audience,created:s.created,seen:!!s.seen,liked:!!s.liked,
          ...(s.user===me?{views:s.views,likes:s.likes}:{})});
      }
      const list=[...groups.values()], rank=g=>g.author.me?0:g.stories.some(s=>!s.seen)?1:2;
      return {people:list.sort((a,b)=>rank(a)-rank(b))};
    },
    'GET communities'({me}) {
      const online=live.users();
      return {communities:db.all(`SELECT c.*,(SELECT COUNT(*) FROM community_members m WHERE m.community=c.id) members,
        EXISTS(SELECT 1 FROM community_members m WHERE m.community=c.id AND m.user=$me) joined FROM communities c ORDER BY c.place`,{me})
        .map(c=>({...c,joined:!!c.joined,notice:c.notice && JSON.parse(c.notice),
          online:online.filter(user=>db.get(`SELECT 1 FROM community_members m JOIN people a ON a.user=m.user
            WHERE m.community=? AND m.user=? AND a.visibility<>'private'`,c.id,user)).length}))};
    },
    'GET chats'({me}) {
      const unread=new Map(unreadChats(me).map(r=>[r.chat,r.count]));
      const chats=db.all('SELECT c.chat,c.since,h.created FROM chat_members c JOIN chats h ON h.id=c.chat WHERE c.user=?',me).map(({chat,since,created})=>{
        const last=db.get(`SELECT ${MESSAGE} FROM messages m WHERE m.chat=$chat AND m.seq>$since AND (m.user IS NULL OR NOT ${BLOCKED('m.user')})
          ORDER BY m.seq DESC LIMIT 1`,{me,chat,since});
        const info=chatInfo(me,chat);
        return {id:chat,direct:info.direct,name:info.name,other:info.other,unread:unread.get(chat) || 0,created,last:last?message(me,last):null};
      });
      // Uma conversa direta sem mensagens ou com alguém bloqueado não aparece na lista.
      return {chats:chats.filter(c=>c.direct?c.last && !(c.other && blocked(me,c.other.id)):true)
        .sort((a,b)=>(b.last?.created ?? b.created)-(a.last?.created ?? a.created))};
    },
    'GET chat'({me,url}) {
      const id=url.searchParams.get('id'), {since}=member(me,id);
      const rows=db.all(`SELECT ${MESSAGE} FROM messages m WHERE m.chat=$id AND m.seq>$since AND m.seq<$before
        AND (m.user IS NULL OR NOT ${BLOCKED('m.user')}) ORDER BY m.seq DESC LIMIT ${PAGE*2+1}`,{me,id,since,before:cursor(url)});
      return {chat:chatInfo(me,id),next:rows.length>PAGE*2?rows[PAGE*2-1].seq:null,messages:rows.slice(0,PAGE*2).reverse().map(m=>message(me,m))};
    },
    'GET notices':({me})=>({notices:db.all(`SELECT n.seq,n.kind,n.actor,n.post,n.chat,n.read,n.created,c.name chatName FROM notices n
      LEFT JOIN chats c ON c.id=n.chat WHERE n.user=$me AND (n.actor IS NULL OR (NOT ${BLOCKED('n.actor')} AND ${ACTIVE('n.actor')}))
      ORDER BY n.seq DESC LIMIT 50`,{me}).map(({actor,...n})=>({...n,read:!!n.read,actor:actor && cardOf(me,actor)}))}),
    'GET reports'({me,session}) {
      onlyModerator(session);
      return {reports:db.all(`SELECT kind,target,author,copy,MIN(created) created,COUNT(*) count,json_group_array(reason) reasons,
        group_concat(NULLIF(note,''),char(10)) notes FROM reports WHERE state='open' GROUP BY kind,target ORDER BY count DESC,created LIMIT 50`)
        .map(r=>({...r,copy:JSON.parse(r.copy),reasons:[...new Set(JSON.parse(r.reasons))],mine:r.author===me,
          author:db.get('SELECT user id,handle,name FROM people WHERE user=?',r.author)}))};
    }
  };
  const write={
    'POST follow'({me,data}) {
      limit('follow:'+me,200,60);
      const id=uuid(data.user);
      if(id===me)refuse(400,'Pedido inválido.');
      if(!data.on) {
        db.run('DELETE FROM follows WHERE follower=? AND followed=?',me,id);
        forget(id,'follow',me);forget(id,'friend',me);
        return {person:cardOf(me,id)};
      }
      const person=reachable(me,id);
      if(person.visibility==='private' && !person.followsMe && !person.friend)refuse(403,'Este perfil é privado.');
      const {changes}=db.run('INSERT INTO follows VALUES (?,?,?) ON CONFLICT DO NOTHING',me,id,Date.now());
      if(changes)notify(id,person.followsMe?'friend':'follow',me);
      return {person:cardOf(me,id)};
    },
    'POST post'({me,data}) {
      limit('post:'+me,30,60);
      if(repeated('posts',data.id,me))return posts(me,'p.id=$id',{id:data.id});
      const photo=ownPhoto(me,data.photo), training=workout(data.workout);
      const body=text(data.text ?? '',1000,{min:photo || training?0:1,name:'A publicação'});
      const {audience}=data, community=audience==='community'?String(data.community):null;
      if(!['public','friends','community'].includes(audience))refuse(400,'Escolha quem pode ver.');
      if(community && !db.get('SELECT 1 FROM community_members WHERE community=? AND user=?',community,me))refuse(403,'Entre no grupo para publicar.');
      db.run('INSERT INTO posts (id,user,audience,community,text,photo,workout,created) VALUES (?,?,?,?,?,?,?,?)',
        data.id,me,audience,community,body,photo,training,Date.now());
      return posts(me,'p.id=$id',{id:data.id});
    },
    'POST like'({me,data}) {
      limit('like:'+me,600,60);
      const p=visiblePost(me,data.post);
      if(data.on) {
        if(db.run('INSERT INTO likes VALUES (?,?) ON CONFLICT DO NOTHING',p.id,me).changes)notify(p.user,'like',me,{post:p.id});
      } else {
        db.run('DELETE FROM likes WHERE post=? AND user=?',p.id,me);
        forget(p.user,'like',me,p.id);
      }
      return posts(me,'p.id=$id',{id:p.id});
    },
    'POST comment'({me,data}) {
      limit('comment:'+me,120,60);
      const p=visiblePost(me,data.post);
      if(repeated('comments',data.id,me))return {};
      db.run('INSERT INTO comments (id,post,user,text,created) VALUES (?,?,?,?,?)',data.id,p.id,me,text(data.text,500,{min:1,name:'O comentário'}),Date.now());
      notify(p.user,'comment',me,{post:p.id});
      return {};
    },
    'POST comment/like'({me,data}) {
      limit('like:'+me,600,60);
      const k=db.get('SELECT * FROM comments WHERE id=? AND removed=0',uuid(data.comment)) || missing();
      visiblePost(me,k.post);
      if(blocked(me,k.user))missing();
      if(data.on)db.run('INSERT INTO comment_likes VALUES (?,?) ON CONFLICT DO NOTHING',k.id,me);
      else db.run('DELETE FROM comment_likes WHERE comment=? AND user=?',k.id,me);
      return {};
    },
    'POST story'({me,data}) {
      limit('story:'+me,30,60);
      if(repeated('stories',data.id,me))return {};
      const photo=ownPhoto(me,data.photo) || refuse(400,'Escolha uma foto para o story.');
      if(!['public','friends'].includes(data.audience))refuse(400,'Escolha quem pode ver.');
      const now=Date.now();
      db.run('INSERT INTO stories (id,user,audience,text,photo,created,expires) VALUES (?,?,?,?,?,?,?)',
        data.id,me,data.audience,text(data.text ?? '',150,{name:'A legenda'}),photo,now,now+DAY);
      return {};
    },
    'POST story/reply'({me,data}) {
      limit('message:'+me,60,1);
      const s=db.get(`SELECT s.* FROM stories s WHERE s.id=$id AND ${VISIBLE_STORY}`,{me,id:uuid(data.story),now:Date.now()}) || missing();
      if(s.user===me || !friends(me,s.user))refuse(403,'Só amigos podem responder a um story.','friends');
      const chat=direct(me,s.user);
      send(me,chat,{id:data.id,text:data.text,story:s.id});
      return {chat};
    },
    'POST community/join'({me,data}) {
      const id=String(data.community);
      if(!db.get('SELECT 1 FROM communities WHERE id=?',id))missing();
      if(data.on)db.run('INSERT INTO community_members VALUES (?,?,?) ON CONFLICT DO NOTHING',id,me,Date.now());
      else db.run('DELETE FROM community_members WHERE community=? AND user=?',id,me);
      return {};
    },
    'POST community/notice'({session,data}) {
      onlyModerator(session);
      const title=text(data.title ?? '',80,{name:'O título'}), detail=text(data.detail ?? '',200,{name:'O detalhe'});
      const {changes}=db.run('UPDATE communities SET notice=? WHERE id=?',title?JSON.stringify({title,detail}):null,String(data.community));
      return changes?{}:missing();
    },
    'POST chat/direct'({me,data}) {
      const id=uuid(data.user);
      if(!friends(me,id) || blocked(me,id))refuse(403,'Só amigos podem trocar mensagens diretas.','friends');
      return {chat:direct(me,id)};
    },
    'POST chat/group'({me,data}) {
      limit('group:'+me,20,60);
      const name=text(data.name,60,{min:1,name:'O nome do grupo'}), ids=pickFriends(me,data.users), chat=randomUUID();
      db.transaction(()=>{
        db.run('INSERT INTO chats VALUES (?,NULL,?,?,?)',chat,name,me,Date.now());
        [me,...ids].forEach(user=>join(chat,user));
      });
      ids.forEach(user=>{notify(user,'group',me,{chat});live.send(user,'chat',{chat});});
      return {chat};
    },
    'POST chat/invite'({me,data}) {
      const chat=member(me,data.chat);
      if(chat.pair || chat.owner!==me)refuse(403,'Só quem criou o grupo pode convidar.');
      const ids=pickFriends(me,data.users);
      if(memberIds(chat.chat).length+ids.length>MAX_GROUP)refuse(400,`O grupo pode ter até ${MAX_GROUP} pessoas.`);
      for(const user of ids)if(join(chat.chat,user))notify(user,'group',me,{chat:chat.chat});
      tell(chat.chat);
      return {};
    },
    'POST chat/send'({me,data}) {
      limit('message:'+me,60,1);
      member(me,data.chat);
      send(me,data.chat,{...data,story:null});
      return {};
    }
  };
  // Continuam disponíveis para uma conta suspensa: apagar o que é seu, sair, bloquear e denunciar.
  const always={
    async 'POST post/delete'({me,data}) {
      const row=db.get('DELETE FROM posts WHERE id=? AND user=? RETURNING photo',uuid(data.post),me) || missing();
      await photos.release(row.photo);
      return {};
    },
    'POST comment/delete'({me,data}) {
      // Quem publicou também pode apagar comentários na própria publicação.
      const {changes}=db.run('DELETE FROM comments WHERE id=$id AND (user=$me OR post IN (SELECT id FROM posts WHERE user=$me))',{id:uuid(data.comment),me});
      return changes?{}:missing();
    },
    async 'POST story/delete'({me,data}) {
      const row=db.get('DELETE FROM stories WHERE id=? AND user=? RETURNING photo',uuid(data.story),me) || missing();
      await photos.release(row.photo);
      return {};
    },
    async 'POST message/delete'({me,data}) {
      const row=db.get('SELECT * FROM messages WHERE id=? AND user=?',uuid(data.message),me) || missing();
      db.run("UPDATE messages SET removed=1,text='',photo=NULL,plan=NULL,post=NULL,story=NULL WHERE id=?",row.id);
      await photos.release(row.photo);
      tell(row.chat);
      return {};
    },
    'POST save'({me,data}) {
      const {id}=visiblePost(me,data.post);
      if(data.on)db.run('INSERT INTO saves VALUES (?,?) ON CONFLICT DO NOTHING',id,me);
      else db.run('DELETE FROM saves WHERE post=? AND user=?',id,me);
      return {};
    },
    'POST hide'({me,data}) {
      const {id}=visiblePost(me,data.post);
      if(data.on)db.run('INSERT INTO hides VALUES (?,?) ON CONFLICT DO NOTHING',id,me);
      else db.run('DELETE FROM hides WHERE post=? AND user=?',id,me);
      return {};
    },
    'POST story/seen'({me,data}) {
      const s=db.get(`SELECT s.id FROM stories s WHERE s.id=$id AND ${VISIBLE_STORY}`,{me,id:uuid(data.story),now:Date.now()}) || missing();
      const liked=typeof data.liked==='boolean'?Number(data.liked):null;
      db.run(`INSERT INTO story_views VALUES ($id,$me,COALESCE($liked,0)) ON CONFLICT DO UPDATE SET liked=COALESCE($liked,liked)`,{id:s.id,me,liked});
      return {};
    },
    'POST follower/remove'({me,data}) {
      db.run('DELETE FROM follows WHERE follower=? AND followed=?',uuid(data.user),me);
      return {person:cardOf(me,data.user)};
    },
    'POST block'({me,data}) {
      const id=uuid(data.user);
      if(id===me || !db.get('SELECT 1 FROM people WHERE user=?',id))missing();
      if(!data.on) {db.run('DELETE FROM blocks WHERE blocker=? AND blocked=?',me,id);return {};}
      db.transaction(()=>{
        db.run('INSERT INTO blocks VALUES (?,?,?) ON CONFLICT DO NOTHING',me,id,Date.now());
        db.run('DELETE FROM follows WHERE (follower=$me AND followed=$id) OR (follower=$id AND followed=$me)',{me,id});
        db.run('DELETE FROM notices WHERE (user=$me AND actor=$id) OR (user=$id AND actor=$me)',{me,id});
      });
      return {};
    },
    'POST chat/read'({me,data}) {
      member(me,data.chat);
      const seq=Number.isSafeInteger(data.seq)?data.seq:0;
      db.run('UPDATE chat_members SET seen=MAX(seen,MIN(?,?)) WHERE chat=? AND user=?',seq,lastSeq(),data.chat,me);
      db.run("UPDATE notices SET read=1 WHERE user=? AND chat=? AND kind='group'",me,data.chat);
      return {badges:badges(me)};
    },
    'POST chat/leave'({me,data}) {
      const chat=member(me,data.chat);
      if(chat.pair)refuse(400,'Conversas diretas não têm saída.');
      leave(chat.chat,me);
      tell(chat.chat);
      return {};
    },
    'POST chat/remove'({me,data}) {
      const chat=member(me,data.chat), id=uuid(data.user);
      if(chat.pair || chat.owner!==me || id===me)refuse(403,'Só quem criou o grupo pode remover pessoas.');
      leave(chat.chat,id);
      tell(chat.chat);
      live.send(id,'chat',{chat:chat.chat});
      return {};
    },
    'POST notices/read'({me}) {
      db.run('UPDATE notices SET read=1 WHERE user=?',me);
      return {badges:badges(me)};
    },
    'POST report'({me,data}) {
      limit('report:'+me,30,1440);
      if(!Object.hasOwn(TARGETS,data.kind) || !REASONS.includes(data.reason))refuse(400,'Escolha o motivo.');
      const {author,copy}=TARGETS[data.kind](me,data.target);
      if(author===me)refuse(400,'Esse conteúdo é seu.');
      db.run('INSERT INTO reports (id,reporter,author,kind,target,reason,note,copy,created) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING',
        randomUUID(),me,author,data.kind,data.target,data.reason,text(data.note ?? '',300,{name:'O detalhe'}),JSON.stringify(copy),Date.now());
      return {};
    },
    async 'POST reports/decide'({me,session,data}) {
      onlyModerator(session);
      const open=db.all("SELECT * FROM reports WHERE kind=? AND target=? AND state='open'",String(data.kind),String(data.target));
      if(!open.length)missing();
      const [{author,kind,target}]=open;
      if(author===me)refuse(403,'Outra pessoa da moderação precisa decidir.');
      if(!['remove','dismiss','suspend'].includes(data.action))refuse(400,'Pedido inválido.');
      const found=['post','story','message'].includes(kind)?db.get(`SELECT photo FROM ${{post:'posts',story:'stories',message:'messages'}[kind]} WHERE id=?`,target):
        kind==='person'?db.get('SELECT photo FROM people WHERE user=?',target):null;
      db.transaction(()=>{
        if(data.action!=='dismiss')REMOVE[kind](target);
        if(data.action==='suspend')db.run("UPDATE users SET suspended=1 WHERE id=? AND role='user'",author);
        db.run("UPDATE reports SET state=?,moderator=?,closed=? WHERE kind=? AND target=? AND state='open'",
          data.action==='dismiss'?'dismissed':data.action==='remove'?'removed':'suspended',me,Date.now(),kind,target);
      });
      if(data.action!=='dismiss')notify(author,'removed',null);
      for(const {reporter} of open)if(reporter)notify(reporter,'report',null);
      await photos.release(found?.photo,...open.map(r=>JSON.parse(r.copy).photo));
      if(kind==='message') {
        const row=db.get('SELECT chat FROM messages WHERE id=?',target);
        if(row)tell(row.chat);
      }
      return {};
    }
  };

  async function handle({req,res,url,session}) {
    const me=session.user, name=url.pathname.slice('/api/social/'.length), key=`${req.method} ${name}`;
    const person=!!db.get('SELECT 1 FROM people WHERE user=?',me);
    if(key==='GET live') {live.open(me,session.hash,req,res);return;}
    const image=/^photos\/([0-9a-f-]{36})$/.exec(name);
    if(image && req.method==='GET') {
      const data=await photos.read(me,image[1],session.role==='moderator') || refuse(404,'Foto não encontrada.');
      // O navegador guarda a imagem, mas pergunta de novo a cada uso. Perder o acesso vale na hora.
      const tag=`"${image[1]}"`;
      const headers={'Cache-Control':'private, no-cache',ETag:tag};
      if(req.headers['if-none-match']===tag) {res.writeHead(304,headers);res.end();return;}
      res.writeHead(200,{...headers,'Content-Type':'image/jpeg','Content-Length':data.length});
      res.end(data);
      return;
    }
    const allowed=()=>{
      if(session.suspended)refuse(403,'Sua participação na comunidade está suspensa.','suspended');
      if(mustVerify && !session.verified)refuse(403,'Confirme seu e-mail para participar da comunidade.','verify');
    };
    if(req.method==='PUT' && name==='photos') {
      allowed();
      limit('shared-photo:'+me,60,60);
      const {id,problem}=await photos.save(me,await readBody(req,photos.MAX));
      if(problem==='type')refuse(415,'Use uma foto JPEG.');
      if(problem)refuse(507,'O espaço para fotos da comunidade acabou.','quota');
      return {id};
    }
    const group=[free,read,write,always].find(routes=>Object.hasOwn(routes,key)) || refuse(404,'Pedido desconhecido.');
    if(group!==free && !person)refuse(409,'Crie seu perfil na comunidade para continuar.','profile');
    if(group===write || key==='POST me')allowed();
    const data=req.method==='POST'?await readJson(req):null;
    return group[key]({me,session,url,data});
  }
  async function clean(now=Date.now()) {
    db.run('DELETE FROM stories WHERE expires<?',now);
    db.run('DELETE FROM notices WHERE created<?',now-90*DAY);
    // A cópia do conteúdo denunciado é apagada seis meses depois da decisão.
    db.run("DELETE FROM reports WHERE state<>'open' AND closed<?",now-180*DAY);
    repair();
    await photos.sweep(now);
  }
  // Uma conta excluída pode deixar uma conversa vazia ou um grupo sem responsável.
  function repair() {
    db.run('DELETE FROM chats WHERE NOT EXISTS(SELECT 1 FROM chat_members c WHERE c.chat=chats.id)');
    db.run(`UPDATE chats SET owner=(SELECT user FROM chat_members c WHERE c.chat=chats.id ORDER BY c.rowid LIMIT 1)
      WHERE pair IS NULL AND owner IS NULL`);
  }
  // Entra na exportação da conta. Mensagens de outras pessoas não são incluídas.
  function exportData(me) {
    if(!db.get('SELECT 1 FROM people WHERE user=?',me))return null;
    const handles=sql=>db.all(sql,me).map(r=>r.handle);
    return {profile:mine(me),
      following:handles('SELECT a.handle FROM follows f JOIN people a ON a.user=f.followed WHERE f.follower=?'),
      followers:handles('SELECT a.handle FROM follows f JOIN people a ON a.user=f.follower WHERE f.followed=?'),
      blocked:handles('SELECT a.handle FROM blocks b JOIN people a ON a.user=b.blocked WHERE b.blocker=?'),
      communities:db.all('SELECT c.name FROM community_members m JOIN communities c ON c.id=m.community WHERE m.user=?',me).map(c=>c.name),
      posts:db.all('SELECT id,audience,community,text,photo,workout,removed,created FROM posts WHERE user=?',me),
      stories:db.all('SELECT id,audience,text,photo,created,expires FROM stories WHERE user=?',me),
      comments:db.all('SELECT post,text,created FROM comments WHERE user=?',me),
      likes:db.all('SELECT post FROM likes WHERE user=?',me).map(l=>l.post),
      saved:db.all('SELECT post FROM saves WHERE user=?',me).map(l=>l.post),
      messages:db.all('SELECT chat,text,photo,plan,created FROM messages WHERE user=? AND removed=0',me),
      reports:db.all('SELECT kind,reason,note,state,created FROM reports WHERE reporter=?',me)};
  }
  return {handle,clean,exportData,repair};
}
module.exports={createSocial};
