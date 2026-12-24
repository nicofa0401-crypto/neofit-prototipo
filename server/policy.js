// Versão dos textos legais. Mudar a data pede um novo aceite de todas as contas.
const VERSION='2026-12-24';
const KINDS=['terms','adult','health'];
const accepted=(db,user)=>db.get(`SELECT COUNT(*) total FROM consents WHERE user=? AND version=? AND kind IN ('terms','adult','health')`,user,VERSION).total===KINDS.length;
const complete=accept=>!!accept && KINDS.every(kind=>accept[kind]===true);
function record(db,user,now=Date.now()) {
  for(const kind of KINDS)db.run('INSERT OR IGNORE INTO consents VALUES (?,?,?,?)',user,kind,VERSION,now);
}
const history=(db,user)=>db.all('SELECT kind,version,at FROM consents WHERE user=? ORDER BY at',user);

const escape=text=>text.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
// As páginas trazem lacunas visíveis. Os dados reais vêm da configuração do servidor.
function fill(html,{owner,contact,stage}) {
  let text=html;
  for(const [name,value] of [['responsavel',owner],['contato',contact]])
    if(value)text=text.replace(new RegExp(`<mark data-lacuna="${name}">[^<]*</mark>`,'g'),()=>escape(value));
  if(stage==='homologacao')text=text.replace('</head>','<meta name="robots" content="noindex">\n</head>').replace('<body>','<body class="stage-test">');
  return text;
}
module.exports={VERSION,accepted,complete,record,history,fill};
