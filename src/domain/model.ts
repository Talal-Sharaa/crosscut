import {z} from 'zod'
export const groups = {mcu:'MCU',mutants:'X-Men',spider:'Spider-Man',defenders:'The Defenders',sony:'Sony',spiderverse:'Spider-Verse',blade:'Blade',fantastic:'Fantastic Four',daredevil:'Daredevil',animation:'Animation',television:'Marvel Television',web:'Web series',oneshots:'One-Shots',specials:'Specials',extras:'Extras',legacy:'Legacy',shorts:'Shorts',marvelknights:'Marvel Knights',other:'Other'}
export const scopes = {core:'MCU',linked:'Connected worlds',optional:'Optional stories',extras:'Extras'}
export const formats = {film:'Film',series:'Series',short:'Short',special:'Special'}
export const keys = <T extends object>(obj:T) => Object.keys(obj) as Array<keyof T & string>
export const idSchema = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,99}$/).refine(x => !(x in Object.prototype))
const label = z.string().trim().min(1).max(300)
const position={phase:z.int().positive().optional(),story:z.number().positive().optional()}
const identifying={id:idSchema,number:z.int().positive()}
const timing={date:z.iso.date().optional(),minutes:z.number().positive().max(10000).optional()}
export const episodeSchema=z.strictObject({...identifying,...timing,name:label.optional()})
export const seasonSchema=z.strictObject({...identifying,...position,episodes:z.array(episodeSchema)})
export const titleSchema=z.strictObject({
 id:idSchema,name:label,format:z.enum(keys(formats)),continuity:label,collections:z.array(z.enum(keys(groups))).min(1),
 scope:z.enum(keys(scopes)),source:idSchema,reason:z.string().min(1).max(2000),
 connection:z.string().max(4000).optional(),aliases:z.array(label).optional(),...position,...timing,
 seasons:z.array(seasonSchema).optional(),ongoing:z.boolean().optional()
})
export type Title=z.infer<typeof titleSchema>
export type Season=z.infer<typeof seasonSchema>
export type Episode=z.infer<typeof episodeSchema>
export type Unit={id:string,title:Title,season?:Season,episode?:Episode,date?:string,minutes?:number,story?:number,phase?:number}
export function flatten(titles:Title[]):Unit[] {
 return titles.flatMap<Unit>(title=>{
  if(title.format!=='series')return [{title,id:title.id,date:title.date,minutes:title.minutes,story:title.story,phase:title.phase}]
  return (title.seasons??[]).flatMap(season=>season.episodes.map(episode=>({
   title,season,episode,id:episode.id,date:episode.date,minutes:episode.minutes,
   phase:season.phase??title.phase,story:season.story??title.story
  })))
 })
}
export function release(a:Unit,b:Unit){
 return (a.date??'~').localeCompare(b.date??'~') || a.title.id.localeCompare(b.title.id)
 || (a.season?.number??0)-(b.season?.number??0) || (a.episode?.number??0)-(b.episode?.number??0)
}
export function storyOrder(a:Unit,b:Unit){return (a.story??Infinity)-(b.story??Infinity)||release(a,b)}
export const released=(u:Unit,day:string)=>!!u.date && u.date<=day
