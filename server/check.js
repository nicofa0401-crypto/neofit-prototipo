// Confere a configuração sem abrir o servidor. Uso: node check.js
const {findProblems,...config}=require('./config.js');
const problems=findProblems(config);
console.log(`Ambiente: ${config.stage}\nEndereço: ${config.publicUrl}\nDados: ${config.dir}\nBackups: ${config.backupDir}`);
for(const problem of problems)console.log('Falta: '+problem);
if(!config.owner || !config.contact)console.log('Aviso: os textos legais ainda mostram lacunas no lugar do responsável e do contato.');
if(config.backupDir.startsWith(config.dir))console.log('Aviso: os backups estão no mesmo disco dos dados.');
if(problems.length)process.exitCode=1;else console.log('Configuração aceita.');
