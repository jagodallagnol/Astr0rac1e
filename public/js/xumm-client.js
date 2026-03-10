import { safeFetch } from './ui.js';

const REL = '/api/xumm/payload';

export async function createXummPayload(txjson){
  try{
    const res = await safeFetch(REL, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({txjson})
    });
    return await res.json();
  }catch(err){
    console.warn('xumm proxy failed, falling back to deeplink-only', err);
    // build a deeplink-only object
    return { deeplink: buildXamanDeeplink(txjson) };
  }
}

function buildXamanDeeplink(txjson){
  const encoded = encodeURIComponent(JSON.stringify(txjson));
  return `xaman://sign?payload=${encoded}`;
}
