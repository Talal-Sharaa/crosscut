import {useState} from 'react'
import {Bookmark,Check,Eye,Plus,Repeat2,Trash2,Pencil} from 'lucide-react'
import {groups,scopes,released,type Unit} from '../domain/model.ts'
import {included,log,revise,seriesStatus,type Journal} from '../domain/journal.ts'
import {sources,artwork} from '../data'
import {Cover,Select,code,dateText,dot,runtime} from './common'
import {useDesk} from './desk'

export function Detail({u}:{u:Unit}){
 const {j,cat,open,day,save,show,go}=useDesk()
 const t=u.title,source=sources[t.source]
 const watches=j.history[u.id]??[],visible=watches.length>0||j.preferences.spoilers
 const active=included(t,j),out=released(u,day)
 const all=cat.units.filter(x=>x.title===t)
 const [season,setSeason]=useState(u.season?.id??'')
 const [revealed,reveal]=useState(false)
 const [bulk,preview]=useState<Unit[]>()
 const seasonUnits=all.filter(x=>x.season?.id===season).sort((a,b)=>a.episode!.number-b.episode!.number)
 const pending=(us:Unit[])=>us.filter(x=>released(x,day)&&!j.history[x.id])
 const finish=async(next:Journal)=>{if(await save(next,next.undo?.label))open(null)}
 const setIncluded=(add:boolean)=>({...j.preferences,exceptions:{...j.preferences.exceptions,[t.id]:add}})
 const pin=async()=>{
  const next={...j,resume:j.resume===u.id?null:u.id,preferences:active?j.preferences:setIncluded(true)}
  if(await save(next,next.resume?'Pinned for next watch':'Pin removed'))go('Watch')
 }
 if(bulk)return <div className="padded">
  <h2>Mark {bulk.length} episodes watched?</h2><p>{t.name} · {dateText(day)}</p>
  <p>Existing dates and upcoming episodes stay unchanged. Undo is available in Journal.</p>
  <div className="note">{bulk.map(code).join(' · ')}</div>
  <div className="actions"><button className="primary" onClick={()=>finish(log(j,bulk,day))}>Confirm {bulk.length} episodes</button>
  <button className="outline" onClick={()=>preview(undefined)}>Cancel</button></div>
 </div>
 return <>
 <div className="detailHero"><Cover t={t} large/><div><span className="eyebrow">{code(u)}{u.phase?' · Phase '+u.phase:''}</span>
 <h2>{t.name}</h2><span>{dot(dateText(u.date,true),runtime(u.minutes))}</span></div></div>
 <div className="padded detail">
 {u.episode?.name&&(visible||revealed?<h3>{u.episode.name}</h3>:<button className="subtle" onClick={()=>reveal(true)}><Eye size={16}/>Reveal episode title</button>)}
 {out?<div className="actions">
 <button className="primary" onClick={()=>finish(log(j,[u],day,!!watches.length))}>{watches.length?<><Repeat2 size={18}/>Log rewatch</>:<><Check size={18}/>Mark watched</>}</button>
 {!watches.length&&<button className="outline" onClick={pin}><Bookmark size={17}/>{j.resume===u.id?'Unpin':active?'Watch next':'Include & watch next'}</button>}
 </div>:<p>Upcoming · Excluded until release</p>}
 {!!watches.length&&<details><summary>Watched {watches.length}× · Edit dates</summary>
 {watches.map((d,i)=><form className="line entry" key={i+d} onSubmit={e=>{e.preventDefault();finish(revise(j,u.id,i,String(new FormData(e.currentTarget).get('date'))))}}>
 <input aria-label="Watch date" type="date" name="date" max={day} required defaultValue={d}/><button>Save</button>
 <button type="button" className="icon" aria-label="Remove viewing" onClick={()=>finish(revise(j,u.id,i,null))}><Trash2 size={17}/></button></form>)}</details>}
 {u.season&&<>
 <div className="line section"><h3>Episodes</h3><small>{seriesStatus(t,all,j,day)} · {all.filter(x=>j.history[x.id]&&released(x,day)).length}/{all.filter(x=>released(x,day)).length}</small></div>
 <div className="actions small"><Select label="Season" value={season} onChange={setSeason}>{t.seasons?.filter(s=>!cat.archived.has(s.id)).map(s=><option value={s.id} key={s.id}>Season {s.number}</option>)}</Select>
 <button disabled={!pending(seasonUnits).length} onClick={()=>preview(pending(seasonUnits))}>Mark season</button>
 <button disabled={!pending(all).length} onClick={()=>preview(pending(all))}>Mark series</button></div>
 <div className="episodes">{seasonUnits.map(x=><button className="line entry" key={x.id} aria-current={x.id===u.id?'true':undefined} onClick={()=>show(x)}>
 <span>{code(x)}{(j.preferences.spoilers||j.history[x.id])&&x.episode?.name?' · '+x.episode.name:''}</span>
 <small>{j.history[x.id]?'Watched':!released(x,day)?dateText(x.date,true):runtime(x.minutes)}</small></button>)}</div>
 <div className="actions small"><button onClick={()=>open({view:'edit',target:{kind:'episode',parent:season}})}><Plus size={15}/>Episode</button>
 <button onClick={()=>open({view:'edit',target:{kind:'season',id:season,parent:t.id}})}>Edit season</button>
 <button onClick={()=>open({view:'edit',target:{kind:'season',parent:t.id}})}><Plus size={15}/>Season</button></div>
 </>}
 <div className="line section"><h3>{scopes[t.scope]}</h3><button className="textButton" onClick={()=>save({...j,preferences:setIncluded(!active)})}>{active?'Remove from goal':'Include in goal'}</button></div>
 <p>{t.reason}</p><div className="facts"><span>Continuity</span><b>{t.continuity}</b><span>Collections</span><b>{t.collections.map(c=>groups[c]).join(' · ')}</b></div>
 {t.connection&&<details><summary>Reveal story connection · spoilers</summary><p>{t.connection}</p></details>}
 {source&&<details><summary>Sources & classification · possible spoilers</summary><p>{source.label} · {source.date}</p><p>{source.basis}</p>
 {source.urls.map((link,i)=><a className="source" key={i} href={link} target="_blank" rel="noreferrer">{i+1}. {new URL(link).hostname}</a>)}
 {artwork[t.id]?.page&&<p>Artwork: <a href={artwork[t.id].page} target="_blank" rel="noreferrer">{artwork[t.id].credit}</a></p>}</details>}
 <div className="actions small"><button onClick={()=>open({view:'edit',target:{kind:'title',id:t.id}})}><Pencil size={15}/>Edit title</button>
 {u.episode&&<button onClick={()=>open({view:'edit',target:{kind:'episode',id:u.id,parent:u.season?.id}})}>Edit episode</button>}</div>
 </div></>
}
