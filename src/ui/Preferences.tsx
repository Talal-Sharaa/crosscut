import {useState} from 'react'
import {Download,Upload} from 'lucide-react'
import {keys,scopes,formats,released} from '../domain/model.ts'
import {progress,included} from '../domain/journal.ts'
import {decode,revision} from '../application/backup.ts'
import {readFile} from '../ports/browser.ts'
import {base} from '../data'
import {useDesk} from './desk'
import {runtime,dateText} from './common'
import {UnitList} from './Browse'
export function Goal(){
 const {j,save,play,cat,day}=useDesk()
 const {preferences:p}=j
 const stat=progress(play.eligible,j)
 return <section className="padded">
 <h2>My goal</h2>
 <h3>{stat.percent===null?'No eligible releases':stat.percent+'% watched'} · {stat.watched} / {stat.total}</h3>
 <span className="progress"><i style={{width:(stat.percent??0)+'%'}}/></span>
 <p>{stat.minutes?runtime(stat.minutes):'0m'} left in known runtimes · {stat.unknown} unknown</p>
 <div className="facts">{keys(formats).map(k=>{
  const a=progress(play.eligible.filter(u=>u.title.format===k),j)
  return <div className="line" key={k}><span>{k==='series'?'Episodes':formats[k]+'s'}</span><b>{a.watched} / {a.total}</b></div>
 })}</div>
 <h3>What counts</h3><p>Each released film, episode, special or short counts once. Changes keep your history. Connected worlds have separate continuities.</p>
 {keys(scopes).map(k=><label className="check" key={k}><input type="checkbox" checked={p.scopes.includes(k)}
 onChange={e=>save({...j,preferences:{...p,scopes:e.target.checked?[...p.scopes,k]:p.scopes.filter(x=>x!==k)}})}/>
 {scopes[k]}<small>{cat.units.filter(u=>u.title.scope===k&&released(u,day)).length} released</small></label>)}
 {!!Object.keys(p.exceptions).length&&<details><summary>Individual exceptions ({Object.keys(p.exceptions).length})</summary>
 {cat.titles.filter(t=>t.id in p.exceptions).map(t=><p key={t.id}>{t.name} · {included(t,j)?'Included':'Excluded'}</p>)}
 <button className="outline" onClick={()=>save({...j,preferences:{...p,exceptions:{}}})}>Reset exceptions</button></details>}
 <h3>Included entries</h3><UnitList units={play.eligible} searchable/>
 </section>
}
export function Preferences(){
 const {j,save,exportNow,lastExport,open,cat,offline}=useDesk()
 const [proposal,review]=useState<ReturnType<typeof decode>>()
 const [error,fail]=useState('')
 async function parse(file:File){
  fail('');review(undefined)
  try{review(decode(await readFile(file),base))}
  catch(err){fail(String(err).slice(0,210))}
 }
 if(proposal){
  const {journal:next,unknown,exportedAt,catalogRevision}=proposal
  const edits=next.edits
  return <section className="padded">
   <h2>Replace this journal?</h2><p>Backup from {dateText(exportedAt)} · Catalog {catalogRevision}</p>
   <p>This replaces {Object.keys(j.history).length} tracked entries, your preferences and local edits. This action cannot be undone.</p>
   <div className="note">{Object.keys(next.history).length} tracked entries · {Object.values(next.history).flat().length} viewings · {edits.custom.length} custom titles · {edits.seasons.length} added seasons · {edits.episodes.length} added episodes · {Object.keys(edits.overrides).length} corrections · {unknown.length} unmatched IDs retained</div>
   <p>{next.preferences.order==='release'?'Release':'Story'} order · {next.preferences.scopes.map(x=>scopes[x]).join(', ')||'No groups'}</p>
   <button className="outline" onClick={exportNow}><Download size={18}/>Back up current journal</button>
   <div className="actions"><button className="primary" onClick={async()=>{if(await save(next,'Backup restored'))open(null)}}>Replace journal</button>
   <button className="outline" onClick={()=>review(undefined)}>Cancel</button></div>
  </section>
 }
 return <section className="padded">
 <h2>Settings</h2><h3>Back up & transfer</h3>
 <p>Last export · {lastExport?dateText(lastExport):'Never'}</p>
 <div className="actions"><button className="primary" onClick={exportNow}><Download size={18}/>Export JSON</button>
 <label className="outline file"><Upload size={18}/>Restore JSON<input aria-label="Restore JSON" type="file" accept=".json,application/json" onChange={e=>{const f=e.target.files?.[0];if(f)parse(f);e.target.value=''}}/></label></div>
 {error&&<p className="alert" role="alert">{error} Your journal is unchanged.</p>}
 <p>Keep a recent backup. Transfer manually by exporting here and restoring on the other device. There is no cloud sync.</p>
 <p>Clearing site data or changing browser, profile, device or site address can make your progress unavailable.</p>
 <h3>Viewing</h3>
 <label className="check"><input type="checkbox" checked={!j.preferences.spoilers} onChange={e=>save({...j,preferences:{...j.preferences,spoilers:!e.target.checked}})}/>Hide unseen episode titles</label>
 <button className="textButton" onClick={()=>open({view:'goal'})}>Edit my goal</button>
 <h3>Local catalog</h3><div className="actions"><button className="outline" onClick={()=>open({view:'edit',target:{kind:'title'}})}>Add title</button></div>
 <details><summary>Manage titles, seasons & archives</summary>
 {cat.titles.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(t=><button className="entry" key={t.id} onClick={()=>open({view:'edit',target:{kind:'title',id:t.id}})}>{t.name} · {t.date?.slice(0,4)??t.continuity}{cat.archived.has(t.id)?' · Archived':''}</button>)}</details>
 <h3>Offline access</h3><p>{offline}</p><p>With the static build on localhost or HTTPS, use your browser’s Install app or Add to Home Screen option. Wait for “Ready offline” before disconnecting.</p>
 <small>Catalog {revision} · Episode data adapted from <a href="https://www.tvmaze.com/api" target="_blank" rel="noreferrer">TVmaze</a> under <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>. Film covers from <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">TMDB</a>; this product uses the TMDB API but is not endorsed or certified by TMDB. See each title for sources. {!window.portableArt&&<a href="./credits.txt" target="_blank" rel="noreferrer">Credits and licenses</a>}</small>
 </section>
}
