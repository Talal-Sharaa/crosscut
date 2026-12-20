import {empty,journalSchema,type Journal} from '../domain/journal.ts'
export type RecordState={revision:number,journal:Journal,lastExport?:string}
export function connect(factory:IDBFactory,name='crosscut'){
 return new Promise<IDBDatabase>((resolve,reject)=>{
  const open=factory.open(name,1)
  open.onupgradeneeded=()=>open.result.createObjectStore('desk')
  open.onsuccess=()=>resolve(open.result)
  open.onerror=()=>reject(open.error)
  open.onblocked=()=>reject(Error('Close other CROSSCUT tabs and retry.'))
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
