const {createApp}=require('./app.js');
const {createBackup,list}=require('./backup.js');
const {readConfig,findProblems,...config}=require('./config.js');

const problems=findProblems(config);
if(problems.length) {
  console.error(['O servidor não abriu porque a configuração está incompleta.',...problems].join('\n- '));
  process.exit(1);
}

const app=createApp(config);
app.server.listen(config.port,config.host,()=>{
  console.log(`NeoFit em ${config.publicUrl} (${config.stage})`);
  if(!config.smtpUrl)console.log(config.publicUrl.startsWith('https:')
    ?'SMTP_URL não definido. A recuperação de senha por e-mail está desligada.'
    :`Sem SMTP_URL, os e-mails de teste ficam em ${config.dir}`);
});
app.server.on('error',error=>{console.error(error.message);process.exit(1);});

async function maintain() {
  try {
    await app.clean();
    const today=new Date().toISOString().slice(0,10);
    if(!(await list(config.backupDir)).at(-1)?.startsWith(today))await createBackup(app.db.raw,config.dir,config.backupDir);
  } catch(error) {console.error('Falha na manutenção:',error);}
}
maintain();
app.push.start();
setInterval(maintain,36e5).unref();
let stopping=false;
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{
  if(stopping)return;
  stopping=true;
  app.close().then(()=>process.exit(0));
});
