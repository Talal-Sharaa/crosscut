import {useState,type FormEvent} from 'react'
import {Archive,Plus} from 'lucide-react'
import {z} from 'zod'
import {titleSchema,formats,groups,scopes,keys,type Title} from '../domain/model.ts'
import {catalog,type Edits,type Patch} from '../domain/catalog.ts'
import {uid} from '../ports/browser.ts'
import {base} from '../data'
import {useDesk,type FormTarget} from './desk'

export function Edit({target:{kind,parent,id}}:{target:FormTarget}){
 const {cat,j,save,open}=useDesk()
 const episode=kind==='episode',title=kind==='title',season=kind==='season'
 const t=cat.titles.find(t=>episode?t.seasons?.some(s=>s.id===parent):t.id===(title?id:parent))
 const s=t?.seasons?.find(s=>s.id===(episode?parent:id))
 const e=s?.episodes.find(e=>e.id===id)
 const current=title?t:season?s:e
 const [format,pick]=useState<Title['format']>(t?.format??'film')
 const [error,fail]=useState('')
 const [collections,choose]=useState<Title['collections']>(t?.collections??['mcu'])
 const series=title&&format==='series'
 const archived=id&&cat.archived.has(id)
 const edit=(target:FormTarget)=>open({view:'edit',target})
 async function commit(edits:Edits,next?:FormTarget){
  try{
   catalog(base,edits)
   if(await save({...j,edits},'Catalog saved'))next?edit(next):open(null)
  }catch(err){fail(err instanceof z.ZodError?err.issues[0].path.join('.')+' · '+err.issues[0].message:String(err))}
 }
 function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault()
  const form=new FormData(event.currentTarget)
  const field=(key:string)=>String(form.get(key)??'').trim()
  const changes:Patch={}
  if(!season&&field('name'))changes.name=field('name')
  if(!title)changes.number=Number(field('number'))
  if(title){
   if(!collections.length)return fail('Choose at least one collection.')
   changes.continuity=field('continuity')
   changes.scope=field('scope') as Title['scope']
   changes.collections=collections
   if(series)changes.ongoing=form.has('ongoing')
  }
  if(field('date'))changes.date=field('date')
  for(const k of ['minutes','phase','story'] as const)if(field(k))changes[k]=Number(field(k))
  const savedId=id??uid()
  const edits=structuredClone(j.edits)
  if(id&&current){
   const diff=Object.fromEntries(Object.entries(changes).filter(([k,v])=>JSON.stringify(v)!==JSON.stringify(Reflect.get(current,k))))
   edits.overrides[id]={...edits.overrides[id],...diff}
  }else if(title){
   const parsed=titleSchema.safeParse({...changes,id:savedId,format,source:'personal',reason:'Personal catalog entry.',...(series?{seasons:[]}:{})})
   if(!parsed.success)return fail(parsed.error.issues[0].message)
   edits.custom.push(parsed.data)
  }else if(season)edits.seasons.push({id:savedId,parent:parent!,number:changes.number!,phase:changes.phase,story:changes.story,episodes:[]})
  else edits.episodes.push({id:savedId,parent:parent!,number:changes.number!,name:changes.name,date:changes.date,minutes:changes.minutes})
  commit(edits,series&&!id?{kind:'season',parent:savedId}:season&&!id?{kind:'episode',parent:savedId}:episode?{kind:'season',id:parent,parent:t?.id}:undefined)
 }
 return <div className="padded">
 <h2>{id?'Edit':'Add'} {kind}</h2>
 {!title&&<p>{t?.name}{episode?' · Season '+s?.number:''}</p>}
 <form className="editor" onSubmit={submit}>
 {title&&!id&&<label>Format<select value={format} onChange={e=>pick(e.target.value as Title['format'])}>{keys(formats).map(k=><option value={k} key={k}>{formats[k]}</option>)}</select></label>}
 {!season&&<label>{title?'Title':'Episode title (optional)'}<input required={title||!!e?.name} name="name" maxLength={300} defaultValue={title?t?.name:e?.name}/></label>}
 {!title&&<label>{season?'Season':'Episode'} number<input name="number" type="number" min={1} required defaultValue={season?s?.number??(t?.seasons?.at(-1)?.number??0)+1:e?.number??(s?.episodes.at(-1)?.number??0)+1}/></label>}
 {!series&&!season&&<>
 <label>Release date<input name="date" type="date" required={!!(episode?e?.date:t?.date)} defaultValue={episode?e?.date:t?.date}/></label>
 <label>Minutes<input name="minutes" type="number" min="0.001" step="any" max="10000" required={!!(episode?e?.minutes:t?.minutes)} defaultValue={episode?e?.minutes:t?.minutes}/></label>
 <small>Leave unknown dates or runtimes blank. Undated entries stay in Upcoming.</small></>}
 {title&&<>
 <label>Continuity<input required name="continuity" maxLength={300} defaultValue={t?.continuity??'MCU'}/></label>
 <label>Goal group<select name="scope" defaultValue={t?.scope??'core'}>{keys(scopes).map(k=><option value={k} key={k}>{scopes[k]}</option>)}</select></label>
 <details><summary>Collections · {collections.map(k=>groups[k]).join(', ')}</summary>{keys(groups).map(k=><label key={k} className="check"><input type="checkbox" checked={collections.includes(k)} onChange={e=>choose(e.target.checked?[...collections,k]:collections.filter(c=>c!==k))}/>{groups[k]}</label>)}</details>
 {series&&<label className="check"><input type="checkbox" name="ongoing" defaultChecked={t?.ongoing}/>More episodes expected</label>}</>}
 {!episode&&<details><summary>Phase & story order</summary>
 <label>Phase<input type="number" min={1} name="phase" defaultValue={season?s?.phase:t?.phase}/></label>
 <label>Story rank<input type="number" step="any" min="0.01" name="story" defaultValue={season?s?.story:t?.story}/></label>
 <small>Use a lower rank for an earlier placement. Iron Man is 500.</small></details>}
 {error&&<p role="alert" className="alert">{error}</p>}
 <button className="primary">{series&&!id?'Save & add season':season&&!id?'Save & add episode':'Save '+kind}</button>
 </form>
 {series&&id&&<><h3>Seasons</h3>
 {t?.seasons?.map(item=><button key={item.id} className="entry" onClick={()=>edit({kind:'season',id:item.id,parent:id})}>Season {item.number} · {item.episodes.length} episodes{cat.archived.has(item.id)?' · Archived':''}</button>)}
 <button className="outline" onClick={()=>edit({kind:'season',parent:id})}><Plus size={16}/>Add season</button></>}
 {season&&id&&<><div className="actions small"><button onClick={()=>edit({kind:'title',id:parent})}>All seasons</button><button onClick={()=>edit({kind:'episode',parent:id})}><Plus size={16}/>Add episode</button></div>
 {s?.episodes.map(item=><button className="entry" key={item.id} onClick={()=>edit({kind:'episode',id:item.id,parent:id})}>Episode {item.number} · {item.date??'Date pending'}{cat.archived.has(item.id)?' · Archived':''}</button>)}</>}
 {id&&<div className="section"><button className="textButton" onClick={()=>commit({...j.edits,overrides:{...j.edits.overrides,[id]:{...j.edits.overrides[id],archived:!archived}}})}><Archive size={16}/>{archived?'Restore':'Archive'} {kind}</button>
 <small>Archiving keeps your history. Restore from Settings.</small></div>}
 </div>
}
