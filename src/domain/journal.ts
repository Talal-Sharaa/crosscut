import {editsSchema,blankEdits} from './catalog.ts'
import {z} from 'zod'
import {idSchema,keys,scopes,release,released,storyOrder,type Title,type Unit} from './model.ts'
const watches=z.record(idSchema,z.array(z.iso.date()).min(1))
export const journalSchema=z.strictObject({
 edits:editsSchema,history:watches,
 preferences:z.strictObject({
   scopes:z.array(z.enum(keys(scopes))), exceptions:z.record(idSchema,z.boolean()),
   order:z.enum(['release','story']),spoilers:z.boolean()
 }),
 resume:idSchema.nullable(),
 undo:z.strictObject({before:z.record(idSchema,z.array(z.iso.date())),resume:idSchema.nullable(),label:z.string().max(400)}).nullable()
})
export type Journal=z.infer<typeof journalSchema>
export const empty=():Journal=>({
 edits:blankEdits(),history:{},preferences:{scopes:['core','linked'],exceptions:{},order:'release',spoilers:false},resume:null,undo:null
})
export const included=(t:Title,j:Journal)=>j.preferences.exceptions[t.id]??j.preferences.scopes.includes(t.scope)
export function queue(units:Unit[],j:Journal,day:string){
 const eligible=units.filter(u=>included(u.title,j)&&released(u,day))
  .sort(j.preferences.order==='release'?release:storyOrder)
 const remaining=eligible.filter(u=>!j.history[u.id])
 const pinned=remaining.findIndex(u=>u.id===j.resume)
 if(pinned>0)remaining.unshift(...remaining.splice(pinned,1))
 return {eligible,remaining,next:remaining[0] as Unit|undefined}
}
export function log(j:Journal,units:Unit[],day:string,again=false){
 const changes=units.filter(u=>released(u,day)&&(again||!j.history[u.id]))
 if(!changes.length)return j
 const history={...j.history}
 for(const u of changes)history[u.id]=[...(history[u.id]??[]),day]
 const label=changes.length===1?(again?'Rewatched ':'Watched ')+changes[0].title.name:'Watched '+changes.length+' episodes'
 const before=Object.fromEntries(changes.map(u=>[u.id,j.history[u.id]??[]]))
 return {...j,history,resume:j.resume&&history[j.resume]?null:j.resume,undo:{before,resume:j.resume,label}}
}
export function undo(j:Journal){
 if(!j.undo)return j
 const history={...j.history}
 for(const [id,dates] of Object.entries(j.undo.before)){
  if(dates.length)history[id]=dates
  else delete history[id]
 }
 return {...j,history,resume:j.undo.resume,undo:null}
}
export function progress(units:Unit[],j:Journal){
 const total=units.length
 const rest=units.filter(u=>!j.history[u.id])
 const watched=total-rest.length
 return {total,watched,percent:total?Math.floor(100*watched/total):null,
 minutes:Math.round(rest.reduce((n,u)=>n+(u.minutes??0),0)),
 unknown:rest.filter(u=>u.minutes===undefined).length}
}
export function revise(j:Journal,id:string,index:number,date:string|null){
 const previous=j.history[id]
 if(!previous?.[index])throw Error('Missing watch date')
 const dates=previous.slice()
 if(date)dates[index]=z.iso.date().parse(date)
 else dates.splice(index,1)
 const history={...j.history}
 if(dates.length)history[id]=dates
 else delete history[id]
 return {...j,history,undo:{before:{[id]:previous},resume:j.resume,label:date?'Watch date updated':'Watch removed'}}
}
export function seriesStatus(t:Title,units:Unit[],j:Journal,day:string){
 const out=units.filter(u=>released(u,day))
 if(!out.length)return 'Upcoming'
 if(out.some(u=>!j.history[u.id]))return out.some(u=>j.history[u.id])?'In progress':'Unwatched'
 return t.ongoing||units.length>out.length?'Caught up':'Finished'
}
