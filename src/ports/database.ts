import {empty,journalSchema,type Journal} from '../domain/journal.ts'
export type RecordState={revision:number,journal:Journal,lastExport?:string}
// Stores this build needs. A database left by an earlier build can exist at any version without them,
// so opening adds whatever is missing in a version upgrade and never deletes or rewrites other stores.
const stores=['desk']
export function connect(factory:IDBFactory,name='crosscut'){
 return new Promise<IDBDatabase>((resolve,reject)=>{
  const attempt=(version?:number)=>{
   const open=version?factory.open(name,version):factory.open(name)
   open.onupgradeneeded=()=>{for(const s of stores)if(!open.result.objectStoreNames.contains(s))open.result.createObjectStore(s)}
   open.onsuccess=()=>{
    const db=open.result
    if(stores.every(s=>db.objectStoreNames.contains(s))){db.onversionchange=()=>db.close();resolve(db);return}
    const next=db.version+1
    db.close()
    attempt(next)
   }
   open.onerror=()=>reject(open.error)
   open.onblocked=()=>reject(Error('Close other CROSSCUT tabs and retry.'))
  }
  attempt()
 })
}
export function transact(db:IDBDatabase,write?:RecordState):Promise<RecordState>{
 return new Promise((resolve,reject)=>{
  const transaction=db.transaction('desk',write?'readwrite':'readonly')
  const store=transaction.objectStore('desk')
  const read=store.get('journal')
  let value:RecordState
  read.onsuccess=()=>{
   value=read.result??{revision:0,journal:empty()}
   if(write){
    if(value.revision!==write.revision){reject(Error('A newer copy exists in another tab. Reload to use it.'));transaction.abort();return}
    value={...write,revision:write.revision+1}
    store.put(value,'journal')
   }
  }
  transaction.oncomplete=()=>{
   try{if(!write)journalSchema.parse(value.journal)
    resolve(value)}catch(error){reject(error)}
  }
  transaction.onabort=()=>reject(transaction.error??Error('Save canceled.'))
 })
}
