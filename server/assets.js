// Arquivos do aplicativo em memória, já comprimidos. A data do arquivo diz quando ler de novo.
const fs=require('node:fs/promises');
const zlib=require('node:zlib');
const {promisify}=require('node:util');
const {createHash}=require('node:crypto');
const gzip=promisify(zlib.gzip), brotli=promisify(zlib.brotliCompress);

function createAssets(change=data=>data) {
  const files=new Map();
  async function read(name) {
    const raw=await fs.readFile(name), text=/\.(?:js|css|html|svg|webmanifest)$/.test(name);
    const data=/\.html$/.test(name)?Buffer.from(change(raw.toString('utf8'))):raw;
    const file={data,tag:`"${createHash('sha256').update(data).digest('base64url').slice(0,22)}"`};
    if(text && data.length>1000) {
      file.gzip=await gzip(data);
      file.br=await brotli(data,{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:9}});
    }
    return file;
  }
  return async function get(name) {
    const info=await fs.stat(name).catch(()=>null);
    if(!info?.isFile())return null;
    const known=files.get(name);
    if(known?.stamp===info.mtimeMs)return known.file;
    const file=read(name);
    files.set(name,{stamp:info.mtimeMs,file});
    file.catch(()=>files.delete(name));
    return file;
  };
}
module.exports={createAssets};
