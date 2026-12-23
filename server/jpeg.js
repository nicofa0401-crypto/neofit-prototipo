// Copia só a imagem de um JPEG. Local, aparelho, comentários e dados depois do fim ficam de fora.
const SIDE=10000;
const isFrame=code=>code>=0xc0 && code<=0xcf && ![0xc4,0xc8,0xcc].includes(code);
function cleanJpeg(data) {
  if(data.length<4 || data.readUInt16BE(0)!==0xffd8)return null;
  const parts=[data.subarray(0,2)];
  let at=2, sized=false, scanned=false;
  while(at+1<data.length) {
    if(data[at]!==0xff)return null;
    while(data[at+1]===0xff)at++;
    const code=data[at+1];
    if(code===0xd9)return sized && scanned?Buffer.concat([...parts,data.subarray(at,at+2)]):null;
    if(at+4>data.length)return null;
    const end=at+2+data.readUInt16BE(at+2);
    if(end<at+4 || end>data.length)return null;
    if(isFrame(code)) {
      if(end<at+9)return null;
      const height=data.readUInt16BE(at+5), width=data.readUInt16BE(at+7);
      if(!height || !width || height>SIDE || width>SIDE)return null;
      sized=true;
    }
    // APP0 e APP14 dizem como ler as cores. Os outros blocos APP e os comentários são metadados.
    const metadata=(code>0xe0 && code<=0xef && code!==0xee) || code===0xfe;
    let stop=end;
    if(code===0xda) {
      scanned=true;
      while(stop+1<data.length && !(data[stop]===0xff && data[stop+1]!==0 && data[stop+1]!==0xff && !(data[stop+1]>=0xd0 && data[stop+1]<=0xd7)))stop++;
    }
    if(!metadata)parts.push(data.subarray(at,stop));
    at=stop;
  }
  return null;
}
module.exports={cleanJpeg};
