import {useEffect,useState} from 'react'
import {Bookmark,Check,ChevronLeft,ChevronRight,ChevronDown,CircleCheck,Clock3,Film,Info,List,LocateFixed,MapPin,Settings2} from 'lucide-react'
import {groups,release,type Unit} from '../domain/model.ts'
import {log} from '../domain/journal.ts'
import {Cover,Row,Select,code,runtime,unitName} from './common'
import {useDesk} from './desk'
import {UnitList} from './Browse'

function Hero(){
 const {j,play:{next:u,eligible},save,day,open,show}=useDesk()
 if(!u)return <article className="hero empty">
 <CircleCheck size={42}/><h1>{eligible.length?'Caught up':'No releases in scope'}</h1>
 <p>{eligible.length?'Every released entry in your goal is watched.':'Choose titles to start tracking.'}</p>
 <button className="primary" onClick={()=>open({view:'goal'})}>Review goal</button></article>
 const mark=()=>{const updated=log(j,[u],day);save(updated,updated.undo?.label)}
 const length=u.title.name.length
 const longest=Math.max(...u.title.name.split(/[\s-]+/).map(word=>word.length))
 const WatchButton=<button className="primary" onClick={mark}><Check size={21} strokeWidth={2.6}/>Mark watched</button>
 return <>
 <article className="hero">
 <Cover large t={u.title}/>
 <div className="heroTop"><span className="eyebrow"><i/>{j.resume===u.id?'In progress':'Up next'}</span></div>
 <div className="heroCopy">
 <h1 style={{'--longest':longest} as React.CSSProperties} className={length>45?'long':length>24?'medium':length>12?'short':''}>{u.title.name}</h1>
 <div className="meta"><span>{u.date?.slice(0,4)}</span><em/>{code(u)}<em/><Clock3 size={15}/>{runtime(u.minutes)}</div>
 {u.episode&&(j.preferences.spoilers||j.history[u.id])&&<div>{u.episode.name}</div>}
 <div className="actions">{WatchButton}<button className="outline" onClick={()=>show(u)}><Info size={18}/>Details</button></div>
 </div>
 </article>
 <div className="mobileAction"><button onClick={()=>show(u)}><small>Up next · {code(u)}</small><strong>{u.title.name}</strong></button>{WatchButton}</div>
 </>
}
function Coming(){
 const {j,play:{remaining},save,open}=useDesk()
 return <aside className="following">
 <div className="line"><h2>Coming up</h2>
 <Select label="Watch order" value={j.preferences.order} onChange={v=>save({...j,preferences:{...j.preferences,order:v==='story'?'story':'release'}})}>
 <option value="release">Release order</option><option value="story">Story order</option>
 </Select></div>
 <div className="followingRows">
 {remaining.slice(1,5).map(u=><Row compact u={u} key={u.id}/>)}
 {remaining.length<2&&<p>{remaining.length?'One last entry in your queue.':'No more released entries.'}</p>}
 </div>
 <button className="switchStart" onClick={()=>open({view:'start'})}><MapPin size={16}/>Choose a starting point<ChevronRight size={16}/></button>
 </aside>
}
const viewSize=()=>window.innerWidth<700?5:window.innerWidth<980?5:window.innerWidth<1260?6:8
function Strips({units,next}:{units:Unit[],next?:Unit}){
 const {j,show,open}=useDesk()
 const [anchor,jump]=useState<string>()
 const [size,resize]=useState(viewSize)
 const [compact,toggle]=useState(false)
 useEffect(()=>{const handler=()=>resize(viewSize());window.addEventListener('resize',handler);return()=>window.removeEventListener('resize',handler)},[])
 const head=units.findIndex(u=>u.id===next?.id)
 const selected=units.findIndex(u=>u.id===anchor)
 const pos=selected<0?Math.max(0,head-1):selected
 const frames=units.slice(pos,pos+size)
 const onScreen=head>=pos&&head<pos+size
 const years=[...new Set(units.map(u=>u.date!.slice(0,4)))]
 const lanes=[...new Set(frames.map(u=>u.title.collections[0]))]
 const lastWatched=units.findLastIndex(u=>j.history[u.id])
 const status=(u:Unit,index:number)=>j.history[u.id]?'Watched':index<lastWatched?'Gap':u.id===next?.id?'Up next':'Unwatched'
 const step=(n:number)=>jump(units[Math.max(0,pos+n)]?.id)
 if(!units.length)return null
 return <section className="history">
 <div className="historyHead">
 <h2>Release history</h2>
 <div className="stripTools">
 {!onScreen&&next&&<button className="outline locate" onClick={()=>jump(undefined)}><LocateFixed size={16}/>Up next</button>}
 <Select label="Jump to year" value={frames[0]?.date?.slice(0,4)??''} onChange={year=>jump(units.find(u=>u.date?.startsWith(year))?.id)}>
 {years.map(year=><option key={year}>{year}</option>)}</Select>
 <div className="seg view"><button aria-label="Film strips" aria-pressed={!compact} onClick={()=>toggle(false)}><Film size={18}/></button>
 <button aria-label="Compact list" aria-pressed={compact} onClick={()=>toggle(true)}><List size={19}/></button></div>
 {!compact&&<div className="seg"><button aria-label="Previous frames" disabled={!pos} onClick={()=>step(-size)}><ChevronLeft size={18}/></button>
 <button aria-label="Next frames" disabled={pos+size>=units.length} onClick={()=>step(size)}><ChevronRight size={18}/></button></div>}
 </div></div>
 {compact?<UnitList key={pos} units={units.slice(pos)} searchable/>:<>
 <div className="strips" style={{'--count':size} as React.CSSProperties}>
 {onScreen&&<i aria-label="Up next playhead" className="playhead" style={{left:'calc(var(--label) + (100% - var(--label)) * '+(head-pos)+' / var(--count))'}}/>}
 <div className="lane ticks"><div className="laneLabel">Timeline</div>
 {frames.map(u=><div key={u.id} className="year">{u.date?.slice(0,4)}</div>)}</div>
 <div className="lane all"><div className="laneLabel"><Film size={17}/>All releases</div>
 {frames.map((u,i)=><button key={u.id} className={'frame '+(next?.id===u.id?'now':'')} aria-label={unitName(u)+', '+status(u,pos+i)} onClick={()=>show(u)}>
 <span><Cover t={u.title}/>{j.history[u.id]?<Check size={20} className="flag"/>:i+pos<lastWatched?<b className="flag">Gap</b>:null}</span>
 <strong>{u.episode?code(u)+' · ':''}{u.title.name}</strong></button>)}</div>
 {lanes.map(l=><div className={'lane laneSmall '+l} key={l}>
 <div className="laneLabel"><i/>{groups[l]}</div>
 {frames.map(u=>u.title.collections.includes(l)?<button aria-label={groups[l]+' · '+unitName(u)} onClick={()=>show(u)} key={u.id}><span>{u.episode?code(u):u.title.name}</span></button>:<span key={u.id}/>)}
 </div>)}
 </div>
 <div className="vertical">{frames.map((u,i)=><div key={u.id} className={next?.id===u.id?'current':''}><Row u={u} note={status(u,pos+i)}/></div>)}</div>
 <div className="line stripFooter"><small>{pos+1}–{pos+frames.length} of {units.length} · Sorted by release date</small>
 <button onClick={()=>open({view:'goal'})}><Settings2 size={16}/>My goal</button></div>
 </>}
 </section>
}
export function Watch(){
 const {play,j,open}=useDesk()
 const sorted=play.eligible.slice().sort(release)
 return <div className="watch">
 <div className="spotlight"><Hero/><Coming/></div>
 {j.preferences.order==='story'&&<p className="note">Using the Disney+ timeline with editorial placements for Brand New Day and Doomsday. Unplaced titles follow in release order.</p>}
 {j.resume&&play.next?.id===j.resume&&<button className="inline" onClick={()=>open({view:'start'})}><Bookmark size={16}/>Resuming {unitName(play.next)}<ChevronDown size={16}/></button>}
 <Strips units={sorted} next={play.next}/>
 </div>
}
