import {test} from 'node:test'
import assert from 'node:assert/strict'
import {IDBFactory} from 'fake-indexeddb'
import {connect,transact} from '../src/ports/database.ts'
import {empty} from '../src/domain/journal.ts'
// An earlier CROSSCUT build left a "crosscut" database at version 1 with a 'journal' store and no 'desk'.
function legacy(factory){
 return new Promise((resolve,reject)=>{
  const open=factory.open('crosscut',1)
  open.onupgradeneeded=()=>open.result.createObjectStore('journal').put({events:[{id:'a',unit:'f-iron-man-2008',on:'2026-12-19'}]},'history')
  open.onsuccess=()=>{open.result.close();resolve()}
  open.onerror=()=>reject(open.error)
 })
}
const read=(db,store,key)=>new Promise((resolve,reject)=>{const r=db.transaction(store).objectStore(store).get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
test('opening over an older v1 database without the desk store saves, reloads and keeps the old data',async()=>{
 const factory=new IDBFactory()
 await legacy(factory)
 let db=await connect(factory)
 assert.ok(db.objectStoreNames.contains('desk'))
 assert.equal(db.version,2)
 const state=await transact(db)
 const journal={...empty(),resume:'f001'}
 await transact(db,{...state,journal})
 assert.deepEqual(await read(db,'journal','history'),{events:[{id:'a',unit:'f-iron-man-2008',on:'2026-12-19'}]})
 db.close()
 db=await connect(factory)
 assert.equal(db.version,2,'a healthy database is opened as it is, without another upgrade')
 const again=await transact(db)
 assert.equal(again.journal.resume,'f001')
 assert.equal(again.revision,1)
 db.close()
})
test('a fresh browser gets the desk store at the first version',async()=>{
 const db=await connect(new IDBFactory())
 assert.ok(db.objectStoreNames.contains('desk'))
 assert.equal(db.version,1)
 db.close()
})
