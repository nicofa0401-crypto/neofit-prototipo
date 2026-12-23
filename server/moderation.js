// Papéis e suspensões. Uso: node moderation.js moderador|comum|suspender|reativar <e-mail>
const {openDatabase}=require('./db.js');
const {dir}=require('./config.js');

const CHANGES={moderador:"role='moderator'",comum:"role='user'",suspender:'suspended=1',reativar:'suspended=0'};
const [action,email]=process.argv.slice(2);
if(!Object.hasOwn(CHANGES,action || '') || !email) {
  console.log('Uso: node moderation.js moderador|comum|suspender|reativar <e-mail>');
  process.exitCode=1;
} else {
  const db=openDatabase(dir);
  const {changes}=db.run(`UPDATE users SET ${CHANGES[action]} WHERE email=?`,email.trim().toLowerCase());
  db.close();
  console.log(changes?'Conta atualizada.':'Nenhuma conta com esse e-mail.');
}
