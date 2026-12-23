// Envio de e-mail. Sem SMTP_URL, as mensagens viram arquivos na pasta outbox para testar neste computador.
const fs=require('node:fs/promises');
const path=require('node:path');

function createMailer({smtpUrl,from,dir}) {
  if(smtpUrl) {
    const transport=require('nodemailer').createTransport(smtpUrl);
    return {real:true,send:({to,subject,text})=>transport.sendMail({from,to,subject,text})};
  }
  let count=0;
  return {real:false,async send({to,subject,text}) {
    const outbox=path.join(dir,'outbox');
    await fs.mkdir(outbox,{recursive:true});
    const file=path.join(outbox,`${Date.now()}-${++count}.txt`);
    await fs.writeFile(file,`Para: ${to}\nAssunto: ${subject}\n\n${text}\n`,{mode:0o600});
    console.log(`E-mail de teste gravado em ${file}`);
  }};
}
const messages={
  verify:link=>({subject:'Confirme seu e-mail no NeoFit',
    text:`Olá!\n\nAbra o link para confirmar este e-mail na sua conta NeoFit:\n${link}\n\nO link vale por 3 dias. Se você não criou uma conta, ignore esta mensagem.`}),
  reset:link=>({subject:'Crie uma nova senha no NeoFit',
    text:`Olá!\n\nAbra o link para criar uma nova senha:\n${link}\n\nO link vale por 30 minutos e funciona uma vez. Se você não pediu, ignore esta mensagem. Sua senha continua a mesma.`}),
  changed:()=>({subject:'Sua senha do NeoFit foi alterada',
    text:'Olá!\n\nA senha da sua conta NeoFit foi alterada e os outros aparelhos foram desconectados.\n\nSe não foi você, use "Esqueci minha senha" na tela de entrada para recuperar a conta.'})
};
module.exports={createMailer,messages};
