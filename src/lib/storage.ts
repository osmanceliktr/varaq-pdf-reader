import { openDB } from 'idb';
export type Doc = {id:string; name:string; blob:Blob; pages:number; page:number; zoom:number; updated:number; lastOpenedAt?:number; favorite?:boolean; scrollPosition?:number; scrollFraction?:number; viewMode?:'single'|'continuous'; cover?:Blob; bookmarks?:number[]};
const db = () => openDB('pdf-studio',2,{upgrade(d){if(!d.objectStoreNames.contains('documents'))d.createObjectStore('documents',{keyPath:'id'});if(!d.objectStoreNames.contains('workspace'))d.createObjectStore('workspace');},blocking(){void database?.then(connection=>connection.close());database=undefined}});
let database:ReturnType<typeof db>|undefined;
const getDB=()=>database ??= db().catch(error=>{database=undefined;throw error});
export async function list(){return (await (await getDB()).getAll('documents')) as Doc[]}
export async function save(doc:Doc){await (await getDB()).put('documents',doc)}
export async function remove(id:string){await (await getDB()).delete('documents',id)}
export async function fingerprint(bytes:ArrayBuffer){const hash=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')}

// Update an existing record atomically so a delayed progress write cannot restore a deleted document.
export async function saveProgress(id:string, progress:Pick<Doc, 'page'|'zoom'|'updated'|'scrollPosition'|'viewMode'|'scrollFraction'|'lastOpenedAt'>){
 const connection=await getDB();
 const tx=connection.transaction('documents','readwrite');
 const current=await tx.store.get(id) as Doc | undefined;
 if(current) await tx.store.put({...current,...progress});
 await tx.done;
}

export async function saveBookmarks(id:string, bookmarks:number[]){
 const connection=await getDB();
 const tx=connection.transaction('documents','readwrite');
 const current=await tx.store.get(id) as Doc | undefined;
 if(current) await tx.store.put({...current,bookmarks});
 await tx.done;
}

export async function clearReadingHistory(){const connection=await getDB();const tx=connection.transaction('documents','readwrite');for(const doc of await tx.store.getAll() as Doc[])await tx.store.put({...doc,page:1,zoom:1,scrollPosition:0,viewMode:'single',updated:0,lastOpenedAt:0});await tx.done}

export type Workspace={bytes:Uint8Array;name:string;updated:number};
export async function saveWorkspace(value:Workspace){await(await getDB()).put('workspace',value,'editor')}
export async function loadWorkspace(){return await(await getDB()).get('workspace','editor') as Workspace|undefined}
export async function deleteWorkspace(){await(await getDB()).delete('workspace','editor')}

export async function saveCover(id:string,cover:Blob){const tx=(await getDB()).transaction('documents','readwrite');const doc=await tx.store.get(id);if(doc)await tx.store.put({...doc,cover});await tx.done}

export async function toggleFavorite(id:string){
 const connection=await getDB();
 const tx=connection.transaction('documents','readwrite');
 const current=await tx.store.get(id) as Doc | undefined;
 if(current) await tx.store.put({...current,favorite:!current.favorite});
 await tx.done;
}
