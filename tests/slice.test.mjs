import {test} from 'node:test'
import assert from 'node:assert/strict'
import {indexedDB} from 'fake-indexeddb'
import {connect,transact} from '../src/ports/database.ts'
import {flatten,titleSchema} from '../src/domain/model.ts'
import {queue,log,undo} from '../src/domain/journal.ts'
const common={continuity:'MCU',scope:'core',collections:['mcu'],source:'fixture',reason:'Marvel Studios'}
const units=flatten([
 {...common,id:'f001',name:'Iron Man',format:'film',date:'2008-05-02'},
 {...common,id:'t001',name:'WandaVision',format:'series',seasons:[{id:'t001s1',number:1,episodes:[
 {id:'ep1',number:1,date:'2021-01-15'},{id:'ep2',number:2,date:'2021-01-15'}]}]}
].map(t=>titleSchema.parse(t)))
test('Iron Man → WandaVision, durable undo after closing the database',async()=>{
 let db=await connect(indexedDB)
 const day='2021-01-15'
 const state=await transact(db)
 const next=j=>queue(units,j,day).next.id
 assert.equal(next(state.journal),'f001')
 const a=await transact(db,{...state,journal:log(state.journal,[units[0]],day)})
 assert.equal(next(a.journal),'ep1')
 await transact(db,{...a,journal:log(a.journal,[units[1]],day)})
 db.close()
 db=await connect(indexedDB)
 const b=await transact(db)
 assert.equal(next(b.journal),'ep2')
 const c=await transact(db,{...b,journal:undo(b.journal)})
 assert.equal(next(c.journal),'ep1')
 await assert.rejects(transact(db,b),/another tab/)
 db.close()
})
