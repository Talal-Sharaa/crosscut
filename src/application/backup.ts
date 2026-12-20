import {z} from 'zod'
import {journalSchema,type Journal} from '../domain/journal.ts'
import {catalog} from '../domain/catalog.ts'
import {type Title,idSchema} from '../domain/model.ts'
export const revision='2026.12.20'
const envelope=z.strictObject({schemaVersion:z.literal(2),catalogRevision:z.string().min(1).max(100),
 exportedAt:z.iso.datetime(),...journalSchema.omit({undo:true,edits:true}).shape,...journalSchema.shape.edits.shape})
const older=envelope.extend({schemaVersion:z.literal(1),history:z.record(idSchema,z.iso.date())})
export function snapshot(j:Journal,now:string){
 return {schemaVersion:2,catalogRevision:revision,exportedAt:now,
 history:j.history,resume:j.resume,preferences:j.preferences,...j.edits}
}
export function decode(raw:string,base:Title[]){
 let data:unknown
 try{data=JSON.parse(raw)}catch{throw Error('This file is not valid JSON.')}
 const v1=older.safeParse(data)
 if(v1.success)data={...v1.data,schemaVersion:2,
  history:Object.fromEntries(Object.entries(v1.data.history).map(([id,d])=>[id,[d]]))}
 const parsed=envelope.safeParse(data)
 if(!parsed.success)throw Error('Incompatible or damaged backup. Check '+parsed.error.issues[0].path.join('.')+'.')
 const {history,preferences,resume,custom,seasons,episodes,overrides,exportedAt,catalogRevision}=parsed.data
 const journal:Journal={history,preferences,resume,undo:null,edits:{custom,seasons,episodes,overrides}}
 const {ids}=catalog(base,journal.edits)
 const unknown=Object.keys(history).filter(id=>!ids.has(id))
 return {journal,unknown,exportedAt,catalogRevision}
}
