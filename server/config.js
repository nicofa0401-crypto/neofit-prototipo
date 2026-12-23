// Configuração por variáveis de ambiente. Os valores padrão servem para usar neste computador.
const path=require('node:path');
const STAGES=['local','homologacao','producao'];

function readConfig(env=process.env) {
  const port=Number(env.PORT || 8787);
  const dir=path.resolve(env.NEOFIT_DATA || path.join(__dirname,'data'));
  return {
    port,dir,
    stage:env.NEOFIT_ENV || 'local',
    host:env.HOST || '127.0.0.1',
    publicUrl:env.PUBLIC_URL || `http://localhost:${port}`,
    backupDir:path.resolve(env.NEOFIT_BACKUPS || path.join(dir,'backups')),
    smtpUrl:env.SMTP_URL || '',
    from:env.MAIL_FROM || 'NeoFit <nao-responda@localhost>',
    trustProxy:env.TRUST_PROXY==='1',
    owner:(env.NEOFIT_OWNER || '').trim(),
    contact:(env.NEOFIT_CONTACT || '').trim(),
    invite:(env.NEOFIT_INVITE || '').trim()
  };
}
// Fora deste computador, uma configuração incompleta impede o servidor de abrir.
function findProblems(config) {
  if(!STAGES.includes(config.stage))return [`NEOFIT_ENV precisa ser ${STAGES.join(', ')}.`];
  if(config.stage==='local')return [];
  const problems=[], need=(ok,text)=>{if(!ok)problems.push(text);};
  need(URL.canParse(config.publicUrl) && new URL(config.publicUrl).protocol==='https:','PUBLIC_URL precisa ser o endereço https do aplicativo.');
  need(config.smtpUrl,'SMTP_URL é necessário para confirmar e-mails e recuperar senhas.');
  need(!config.from.includes('@localhost'),'MAIL_FROM precisa ser um remetente do seu domínio.');
  if(config.stage==='homologacao')need(config.invite.length>=8,'NEOFIT_INVITE precisa de um código de convite com 8 caracteres ou mais.');
  else {
    need(config.owner,'NEOFIT_OWNER precisa trazer o nome de quem responde pelo aplicativo.');
    need(config.contact,'NEOFIT_CONTACT precisa trazer o contato para pedidos sobre dados pessoais.');
  }
  return problems;
}
module.exports={...readConfig(),readConfig,findProblems};
