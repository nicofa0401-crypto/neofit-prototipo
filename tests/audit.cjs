// Conferência de acessibilidade usada pelas jornadas de navegador.
const assert=require('node:assert/strict');

// Roda na página. Devolve os problemas encontrados no que está visível.
function audit() {
  const problems=[], root=document.querySelector('.sheet') || document.getElementById('phone');
  const shown=e=>e.checkVisibility({opacityProperty:true,visibilityProperty:true}) && e.getClientRects().length;
  const name=e=>(e.getAttribute('aria-label') || e.labels?.[0]?.innerText || e.innerText || e.getAttribute('title') || e.querySelector('img')?.alt || '').trim();
  const tell=(what,e)=>problems.push(`${what}: <${e.tagName.toLowerCase()} class="${e.className}" act="${e.dataset?.act||''}"> ${name(e).slice(0,40).replace(/\s+/g,' ')}`);
  const parse=c=>{const [r,g,b,a=1]=c.match(/[\d.]+/g).map(Number);return [r,g,b,a];};
  const over=(top,under)=>[0,1,2].map(i=>top[i]*top[3]+under[i]*(1-top[3]));
  const light=c=>{const [r,g,b]=c.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return .2126*r+.7152*g+.0722*b;};
  // null quando há foto ou gradiente atrás, que precisa de conferência visual.
  function behind(e) {
    // Um rótulo posicionado fora do botão não tem a cor do botão atrás dele.
    const layers=[], {x,y,width,height}=e.getBoundingClientRect(), cx=x+width/2, cy=y+height/2;
    for(let n=e;n;n=n.parentElement) {
      const s=getComputedStyle(n), box=n.getBoundingClientRect();
      if(n!==e && (cx<box.left || cx>box.right || cy<box.top || cy>box.bottom))continue;
      if(s.backgroundImage!=='none' && n.id!=='phone')return null;
      const color=n.id==='phone'?[16,16,21,1]:parse(s.backgroundColor);
      if(color[3])layers.push(color);
      if(color[3]===1)break;
    }
    return layers.reverse().reduce((under,top)=>over(top,under),[25,25,31]);
  }
  if(!root.querySelector('h1,h2'))problems.push('sem título');
  for(const e of root.querySelectorAll('button,a[href],input,select,textarea,summary,[role=switch]')) {
    if(!shown(e))continue;
    if(e.type==='file' && getComputedStyle(e).opacity==='0')continue;
    if(!name(e))tell('sem nome',e);
    const target=(['checkbox','radio','file'].includes(e.type) && e.closest('label')) || e;
    const {width,height}=target.getBoundingClientRect();
    if((width<24 || height<24) && getComputedStyle(e).display!=='inline')tell(`alvo ${Math.round(width)}×${Math.round(height)}`,e);
  }
  for(const e of root.querySelectorAll('img:not([alt])'))tell('imagem sem alt',e);
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT), seen=new Set();
  while(walker.nextNode()) {
    const e=walker.currentNode.parentElement;
    if(!walker.currentNode.data.trim() || seen.has(e) || !shown(e) || e.closest(':disabled,[aria-hidden=true],script,style,option,.toast,[inert]'))continue;
    seen.add(e);
    const s=getComputedStyle(e), back=behind(e);
    if(!back)continue;
    let color=parse(s.color), alpha=1;
    for(let n=e;n && n!==root;n=n.parentElement)alpha*=Number(getComputedStyle(n).opacity);
    color=over([...color.slice(0,3),color[3]*alpha],back);
    const [a,b]=[light(color),light(back)].sort((x,y)=>y-x), ratio=(a+.05)/(b+.05);
    const size=parseFloat(s.fontSize), large=size>=24 || (size>=18.66 && s.fontWeight>=700);
    if(ratio<(large?3:4.5))tell(`contraste ${ratio.toFixed(2)} (${e.textContent.trim().slice(0,24)})`,e);
    if(size<11)tell('letra de '+size,e);
  }
  for(const box of document.querySelectorAll('.body,.sheet'))if(box.scrollWidth>box.clientWidth+1)tell(`largura ${box.scrollWidth}/${box.clientWidth}`,box);
  return problems;
}
async function accessible(page,name) {
  const problems=await page.evaluate(audit);
  if(process.env.NEOFIT_AUDIT==='listar')problems.forEach(p=>console.log('A11Y',name,p));
  else assert.deepEqual(problems,[],name);
}
module.exports={audit,accessible};
