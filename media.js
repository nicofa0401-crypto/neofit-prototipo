// Fotos em IndexedDB. O estado principal guarda apenas o identificador de cada foto.
const Media = (() => {
  const STORE='photos', SIDE=1280, DAY=864e5;
  const urls=new Map();
  let opening=null;
  function open() {
    opening??=new Promise((resolve,reject)=>{
      const request=indexedDB.open('neofit-media',1);
      request.onupgradeneeded=()=>request.result.createObjectStore(STORE,{keyPath:'id'});
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const db=request.result;
        db.onversionchange=()=>{db.close();opening=null;};
        db.onclose=()=>{opening=null;};
        resolve(db);
      };
    }).catch(error=>{opening=null;throw error;});
    return opening;
  }
  async function run(mode,work) {
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(STORE,mode);
      const request=work(tx.objectStore(STORE));
      tx.oncomplete=()=>resolve(request?.result);
      tx.onabort=()=>reject(tx.error || Error('Gravação interrompida.'));
    });
  }
  // Redesenhar reduz o arquivo e descarta metadados, inclusive a localização da câmera.
  async function prepare(file) {
    let bitmap;
    try {
      bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});
    } catch {
      throw Error('Não foi possível abrir a imagem. Use uma foto JPG, PNG ou WebP.');
    }
    const scale=Math.min(1,SIDE/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));
    canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const context=canvas.getContext('2d');
    context.fillStyle='#fff';
    context.fillRect(0,0,canvas.width,canvas.height);
    context.drawImage(bitmap,0,0,canvas.width,canvas.height);
    bitmap.close();
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.82));
    if(!blob)throw Error('Não foi possível preparar a foto. Tente outra imagem.');
    return blob;
  }
  async function save(id,blob) {
    await run('readwrite',store=>store.put({id,blob,createdAt:Date.now()}));
    // Pede ao navegador para não descartar os dados quando faltar espaço. A recusa não impede o uso.
    navigator.storage?.persist?.().catch(()=>{});
  }
  const get=async id=>(await run('readonly',store=>store.get(id)))?.blob ?? null;
  async function url(id) {
    if(!urls.has(id)) {
      let blob=await get(id);
      if(!blob) {
        // Uma foto feita em outro aparelho vem da conta na primeira vez que aparece.
        blob=await api.remote?.(id);
        if(!blob)return null;
        await save(id,blob).catch(()=>{});
      }
      if(!urls.has(id))urls.set(id,URL.createObjectURL(blob));
    }
    return urls.get(id);
  }
  function forget(id) {
    if(urls.has(id))URL.revokeObjectURL(urls.get(id));
    urls.delete(id);
  }
  async function remove(id) {
    forget(id);
    await run('readwrite',store=>store.delete(id));
  }
  async function clear() {
    [...urls.keys()].forEach(forget);
    await run('readwrite',store=>store.clear());
  }
  // Fotos sem refeição sobram se a página fechar no meio de uma gravação.
  // A espera de um dia protege uma foto que outra aba acabou de salvar.
  const sweep=used=>run('readwrite',store=>{
    store.openCursor().onsuccess=event=>{
      const cursor=event.target.result;
      if(!cursor)return;
      const {id,createdAt}=cursor.value;
      if(!used.has(id) && Date.now()-createdAt>DAY)cursor.delete();
      cursor.continue();
    };
  });
  const api={prepare,save,get,url,remove,clear,sweep,remote:null};
  return api;
})();
