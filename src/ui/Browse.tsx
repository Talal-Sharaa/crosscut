import {useState} from 'react'
import {BookOpen,Plus,Search,Undo2,X} from 'lucide-react'
import {groups,formats,keys,released,storyOrder,type Unit} from '../domain/model.ts'
import {included,undo} from '../domain/journal.ts'
import {matches} from '../domain/catalog.ts'
import {Row,Select,dateText} from './common'
import {useDesk} from './desk'
function Find({value,change,focus=false}:{value:string,change:(v:string)=>void,focus?:boolean}){
 return <label className="find"><Search size={19}/><input aria-label="Search titles and aliases" placeholder="Search titles and aliases" autoFocus={focus} value={value} onChange={e=>change(e.target.value)}/>{value&&<button aria-label="Clear search" onClick={()=>change('')}><X size={16}/></button>}</label>
}
export function UnitList({units,searchable=false,story=false}:{units:Unit[],searchable?:boolean,story?:boolean}){
 const [count,limit]=useState(35)
 const [q,filter]=useState('')
 const {j}=useDesk()
 const results=units.filter(u=>!q||matches(u,q))
 return <div>{searchable&&<Find value={q} change={filter}/>}
 {results.slice(0,count).map((u,i)=><div key={u.id}>
 {story&&u.story===undefined&&(i===0||results[i-1].story!==undefined)&&<h3>Unplaced · release order</h3>}
 <Row u={u} note={['f038','f039'].includes(u.id)&&story?'Editorial':!included(u.title,j)?'Outside goal':undefined}/>
 </div>)}
 {!results.length&&<div className="blank">No matching entries</div>}
 {results.length>count&&<button className="outline more" onClick={()=>limit(count+50)}>Show more · {results.length-count} left</button>}
 </div>
}
export function Start(){
 const {j,play,cat,open,save,day}=useDesk()
 const [q,change]=useState('')
 const seen=new Set<string>()
 const choices=(q?cat.units:play.remaining).filter(u=>{
  if(!released(u,day)||!matches(u,q)||seen.has(u.title.id))return false
  seen.add(u.title.id)
  return true
 })
 return <section className="padded">
 <h2>Choose a starting point</h2>
 <p>Open a title and select <b>Watch next</b> to pin it. Earlier gaps stay open. For a series, choose the episode first.</p>
 {j.resume&&<button className="outline" onClick={async()=>{if(await save({...j,resume:null},'Back to your watch order'))open(null)}}>Remove pinned entry</button>}
 <Find value={q} change={change} focus/>
 <UnitList key={q} units={choices}/>
 <button className="textButton" onClick={()=>open({view:'goal'})}>Change which titles count</button>
 </section>
}
export function CatalogPage({query,search}:{query:string,search:(q:string)=>void}){
 const {cat,j,open,day}=useDesk()
 const [collection,group]=useState(''),[kind,format]=useState(''),[phase,setPhase]=useState(''),[state,setState]=useState('')
 const [mode,switchTo]=useState('Released')
 const possible=cat.units.filter(u=>matches(u,query)&&(!collection||u.title.collections.some(c=>c===collection))
 &&(!kind||u.title.format===kind)&&(!phase||u.phase===Number(phase)))
 const last=cat.units.findLastIndex(u=>!!j.history[u.id])
 const gap=new Set(cat.units.slice(0,last<0?0:last).filter(u=>!j.history[u.id]&&included(u.title,j)).map(u=>u.id))
 const list=possible.filter(u=>released(u,day)===(mode!=='Upcoming')&&
 (!state||state==='Watched'&&j.history[u.id]||state==='Unwatched'&&!j.history[u.id]||state==='In progress'&&j.resume===u.id||state==='In goal'&&included(u.title,j)||state==='Gaps'&&gap.has(u.id)))
 if(mode==='Story order')list.sort(storyOrder)
 const clear=()=>{group('');format('');setPhase('');setState('');search('')}
 return <section className="page">
 <div className="line"><h1>Catalog</h1><button className="outline" onClick={()=>open({view:'edit',target:{kind:'title'}})}><Plus size={17}/>Add title</button></div>
 <div className="tabs">{['Released','Story order','Upcoming'].map(m=><button key={m} aria-pressed={m===mode} onClick={()=>switchTo(m)}>{m}</button>)}</div>
 {mode==='Story order'&&<p>Disney+ timeline by season. Brand New Day and Doomsday have editorial placements. Other continuities and unplaced works follow separately in release order.</p>}
 <Find value={query} change={search}/>
 <div className="filters">
 <Select label="Collection" value={collection} onChange={group}><option value="">All collections</option>{keys(groups).filter(k=>cat.available.some(t=>t.collections.includes(k))).map(k=><option key={k} value={k}>{groups[k]}</option>)}</Select>
 <Select label="Format" value={kind} onChange={format}><option value="">All formats</option>{keys(formats).map(k=><option key={k} value={k}>{formats[k]}</option>)}</Select>
 <Select label="Phase" value={phase} onChange={setPhase}><option value="">All phases</option>{[...new Set(cat.units.map(u=>u.phase).filter(Boolean))].sort().map(n=><option key={n} value={n}>Phase {n}</option>)}</Select>
 <Select label="Watch status" value={state} onChange={setState}><option value="">Any status</option>{['Watched','Unwatched','In progress','Gaps','In goal'].map(n=><option key={n}>{n}</option>)}</Select>
 <button onClick={clear}>Reset</button></div>
 <div className="line"><p>{list.length} entries · Filters leave your goal unchanged</p><button className="textButton" onClick={()=>open({view:'goal'})}>My goal</button></div>
 <UnitList key={[query,mode,collection,kind,phase,state].join('/')} units={list} story={mode==='Story order'}/>
 {mode==='Upcoming'&&!state&&cat.available.filter(t=>t.seasons&&!cat.units.some(u=>u.title===t)&&t.name.toLowerCase().includes(query.toLowerCase())&&(!collection||t.collections.some(c=>c===collection))&&(!kind||kind==='series')&&(!phase||t.phase===Number(phase))).map(t=><button className="row" key={t.id} onClick={()=>open({view:'edit',target:{kind:'title',id:t.id}})}>{t.name} · Manage seasons</button>)}
 </section>
}
export function Diary(){
 const {cat,j,open,save}=useDesk()
 const [count,limit]=useState(40)
 const entries=cat.units.flatMap(u=>(j.history[u.id]??[]).map((d,i)=>({u,d,i}))).sort((a,b)=>b.d.localeCompare(a.d))
 const hidden=Object.keys(j.history).filter(id=>!cat.units.some(u=>u.id===id))
 return <section className="page"><div className="line"><h1>Journal</h1><button className="outline" onClick={()=>open({view:'settings'})}>Backups</button></div>
 <p>{entries.length} viewings · Select an entry to edit its watch dates.</p>
 {j.undo&&<div className="line note"><span>{j.undo.label}</span><button onClick={()=>save(undo(j),'Undone')}><Undo2 size={16}/>Undo</button></div>}
 {!entries.length&&<div className="blank"><BookOpen size={38}/>Your first watch will appear here.</div>}
 {entries.slice(0,count).map(({u,d,i})=><Row key={u.id+'-'+i} u={u} note={(i?'Rewatch · ':'')+dateText(d,true)}/>)}
 {entries.length>count&&<button className="outline more" onClick={()=>limit(count+40)}>Show more</button>}
 {hidden.length>0&&<details><summary>{hidden.length} archived or unmatched IDs</summary>{hidden.map(id=><p key={id}>{id} · {j.history[id].join(', ')}</p>)}</details>}
 </section>
}
