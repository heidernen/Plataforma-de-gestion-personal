// "Base de datos" local reforzada: espejo en IndexedDB del estado + solicitud de almacenamiento persistente.
// Si el navegador vacía localStorage (o bloquea su uso), los datos se recuperan del espejo.
const DB = 'astrolabio', STORE = 'kv', K = 'state';
const open = () => new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(STORE, mode), req = fn(t.objectStore(STORE)); t.oncomplete = () => { db.close(); res(req.result); }; t.onerror = () => { db.close(); rej(t.error); }; }); };

export const mirrorGet = () => tx('readonly', s => s.get(K));
export const mirrorSet = text => tx('readwrite', s => s.put(text, K));

/** Si `storage` no tiene datos pero el espejo sí, los copia de vuelta. Devuelve true si restauró. */
export async function restoreIfMissing(storage, key) {
  try { if (storage.getItem(key) != null) return false; const t = await mirrorGet(); if (typeof t === 'string' && t) { storage.setItem(key, t); return true; } } catch { /* sin IndexedDB */ }
  return false;
}
/** Copia el estado al espejo tras cada cambio (con pausa para no escribir en cada tecla). */
export function startMirror(store) {
  let t; const write = () => mirrorSet(store.exportJson()).catch(() => {});
  store.subscribe(() => { clearTimeout(t); t = setTimeout(write, 400); }); write();
}
export async function requestPersist() {
  try { return navigator.storage && navigator.storage.persist ? await navigator.storage.persist() : false; } catch { return false; }
}
export async function isPersisted() { try { return navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : false; } catch { return false; } }
