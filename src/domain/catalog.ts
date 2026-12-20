import {z} from 'zod'
import {idSchema,titleSchema,seasonSchema,episodeSchema,flatten,release,type Title,type Unit} from './model.ts'

export const sourceSchema=z.record(idSchema,z.strictObject({
 label:z.string().min(1),basis:z.string().min(1),date:z.iso.date(),urls:z.array(z.url({protocol:/^https?$/})).min(1)
}))
export type Sources=z.infer<typeof sourceSchema>
const attributes=titleSchema.pick({name:true,date:true,minutes:true,phase:true,story:true,scope:true,
  continuity:true,collections:true,ongoing:true,reason:true,aliases:true}).partial().extend({
 number:z.int().positive().optional(),archived:z.boolean().optional()
})
export const editsSchema=z.strictObject({
 custom:z.array(titleSchema),
 seasons:z.array(seasonSchema.extend({parent:idSchema})),
 episodes:z.array(episodeSchema.extend({parent:idSchema})),
 overrides:z.record(idSchema,attributes)
})
export type Edits=z.infer<typeof editsSchema>
export type Patch=z.infer<typeof attributes>
export const blankEdits=():Edits=>({custom:[],seasons:[],episodes:[],overrides:{}})
export function verify(titles:Title[],sources?:Sources){
 const ids=new Set<string>()
 function register(id:string){
  if(ids.has(id))throw Error('Duplicate ID '+id)
  ids.add(id)
 }
 for(const t of titles){
  register(t.id)
  if(sources&&!sources[t.source])throw Error('Unknown source '+t.source+' for '+t.name)
  if(t.format==='series'?!t.seasons:!!t.seasons)throw Error('Invalid seasons on '+t.name)
  if(new Set(t.collections).size!==t.collections.length)throw Error('Repeated collection for '+t.name)
  const seasons=new Set<number>()
  for(const s of t.seasons??[]){
   register(s.id)
   if(seasons.has(s.number))throw Error(t.name+' already has season '+s.number)
   seasons.add(s.number)
   const episodes=new Set<number>()
   for(const e of s.episodes){
    register(e.id)
    if(episodes.has(e.number))throw Error(t.name+' S'+s.number+' already has episode '+e.number)
    episodes.add(e.number)
   }
  }
 }
 return ids
}
export function catalog(base:Title[],raw:Edits){
 const edits=editsSchema.parse(raw)
 const titles=structuredClone(base).concat(edits.custom)
 for(const {parent,...season} of edits.seasons){
  const t=titles.find(t=>t.id===parent)
  if(!t?.seasons)throw Error('Unknown series '+parent)
  t.seasons.push(season)
 }
 const seasons=titles.flatMap(t=>t.seasons??[])
 for(const {parent,...episode} of edits.episodes){
  const season=seasons.find(s=>s.id===parent)
  if(!season)throw Error('Unknown season '+parent)
  season.episodes.push(episode)
 }
 const archived=new Set<string>()
 function apply(item:{id:string},fields:string[]){
  const patch=edits.overrides[item.id]
  if(!patch)return
  const {archived:hide,...changes}=patch
  if(hide)archived.add(item.id)
  if(Object.keys(changes).some(k=>!fields.includes(k)))throw Error('Invalid correction for '+item.id)
  Object.assign(item,changes)
 }
 for(const t of titles){
  apply(t,['name','phase','scope','collections','continuity','story','aliases','reason',
    ...(t.seasons?['ongoing']:['date','minutes'])])
  for(const s of t.seasons??[]){
   apply(s,['number','phase','story'])
   for(const e of s.episodes)apply(e,['number','name','date','minutes'])
   s.episodes.sort((a,b)=>a.number-b.number)
  }
  t.seasons?.sort((a,b)=>a.number-b.number)
 }
 const ids=verify(titles)
 const available=titles.filter(t=>!archived.has(t.id))
 const units=flatten(available).filter(u=>!archived.has(u.id)&&!archived.has(u.season?.id??'')).sort(release)
 return {titles,available,units,ids,archived}
}
export type Catalog=ReturnType<typeof catalog>
export function matches(u:Unit,text:string){
 const norm=(s:string)=>s.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
 return [u.title.name,...(u.title.aliases??[])].some(n=>norm(n).includes(norm(text)))
}
