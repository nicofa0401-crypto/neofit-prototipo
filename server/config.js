// Configuração por variáveis de ambiente. Os valores padrão servem para usar neste computador.
const path=require('node:path');
const env=process.env;
const port=Number(env.PORT || 8787);
const dir=path.resolve(env.NEOFIT_DATA || path.join(__dirname,'data'));
module.exports={
  port,dir,
  host:env.HOST || '127.0.0.1',
  publicUrl:env.PUBLIC_URL || `http://localhost:${port}`,
  backupDir:path.resolve(env.NEOFIT_BACKUPS || path.join(dir,'backups')),
  smtpUrl:env.SMTP_URL || '',
  from:env.MAIL_FROM || 'NeoFit <nao-responda@localhost>',
  trustProxy:env.TRUST_PROXY==='1'
};
