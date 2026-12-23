// Avisos em tempo real por Server-Sent Events. O evento só diz o que mudou e o aplicativo busca o conteúdo,
// para que toda leitura passe pelas mesmas regras de permissão.
const BEAT=25000, MAX_TABS=8;

function createLive(stillOpen) {
  const people=new Map();
  function close(user,entry) {
    const entries=people.get(user);
    if(!entries?.delete(entry))return;
    if(!entries.size)people.delete(user);
    entry.res.end();
  }
  const check=(user,entry)=>stillOpen(entry.hash) || (close(user,entry),false);
  const timer=setInterval(()=>{
    for(const [user,entries] of people)for(const entry of [...entries])if(check(user,entry))entry.res.write(': \n\n');
  },BEAT);
  timer.unref();
  return {
    open(user,hash,req,res) {
      const entries=people.get(user) || new Set();
      if(entries.size>=MAX_TABS)close(user,[...entries][0]);
      const entry={hash,res};
      people.set(user,entries.add(entry));
      res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-store','X-Accel-Buffering':'no'});
      res.write('retry: 4000\n\n');
      res.on('close',()=>close(user,entry));
      res.on('error',()=>close(user,entry));
    },
    send(user,type,data={}) {
      for(const entry of [...people.get(user) || []])
        if(check(user,entry))entry.res.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
    },
    online:user=>people.has(user),
    users:()=>[...people.keys()],
    // Uma sessão encerrada em outro aparelho para de receber na hora.
    verify(user) {for(const entry of [...people.get(user) || []])check(user,entry);},
    stop() {clearInterval(timer);for(const [user,entries] of people)for(const entry of [...entries])close(user,entry);}
  };
}
module.exports={createLive};
