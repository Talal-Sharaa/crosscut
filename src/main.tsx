import {createRoot} from 'react-dom/client'
import {useEffect,useMemo,useRef,useState} from 'react'
import {Settings,Search,Check,X,Undo2} from 'lucide-react'
import {connect,transact,type RecordState} from './ports/database.ts'
import {today,instant,download} from './ports/browser.ts'
import {snapshot} from './application/backup.ts'
import {catalog} from './domain/catalog.ts'
import {empty,progress,queue,undo,type Journal} from './domain/journal.ts'
import {base} from './data'
import {Context,type Page,type Panel} from './ui/desk'
import {Watch} from './ui/Watch'
import {CatalogPage,Start,Diary} from './ui/Browse'
import {Detail} from './ui/Detail'
import {Preferences,Goal} from './ui/Preferences'
import {Edit} from './ui/Edit'
import {Modal} from './ui/common'
import './style.css'
const root=createRoot(document.querySelector('#root')!)
const offlineWarning='Offline cache unavailable. Serve the installed build over HTTPS or localhost.'
function App({db,initial,error}:{db?:IDBDatabase,initial:RecordState,error?:string}){
 const [record,setRecord]=useState(initial)
 const [day,setDay]=useState(today)
 const [page,setPage]=useState<Page>('Watch')
 const [panel,open]=useState<Panel|null>(null)
 const [notice,notify]=useState('')
 const [failure,fail]=useState(error)
 const [offline,status]=useState(window.portableArt?'Portable preview · all assets embedded':offlineWarning)
 const [query,search]=useState('')
 const locked=useRef(false)
 const j=record.journal
 const cat=useMemo(()=>catalog(base,j.edits),[j.edits])
 const play=useMemo(()=>queue(cat.units,j,day),[cat,j,day])
 const stats=progress(play.eligible,j)
 useEffect(()=>{
  if(!window.portableArt&&'serviceWorker' in navigator&&import.meta.env.PROD){
   status('Preparing offline copy…')
   navigator.serviceWorker.register('./sw.js').then(reg=>{
    navigator.serviceWorker.ready.then(()=>status('Ready offline'))
    const watch=()=>reg.installing?.addEventListener('statechange',()=>{
     if(reg.waiting&&navigator.serviceWorker.controller)status('Update ready. Close all CROSSCUT tabs to apply it.')
    })
    watch();reg.onupdatefound=watch
   }).catch(()=>status(offlineWarning))
  }
  const refresh=()=>setDay(today())
  const tick=setInterval(refresh,60000)
  window.addEventListener('focus',refresh)
  return ()=>{clearInterval(tick);window.removeEventListener('focus',refresh)}
 },[])
 useEffect(()=>{if(notice){const id=setTimeout(()=>notify(''),6500);return()=>clearTimeout(id)}},[notice])
 async function save(next:Journal,message='',lastExport=record.lastExport){
  if(locked.current)return false
  locked.current=true
  try{
   if(!db){setRecord({...record,journal:next,lastExport});return true}
   const updated=await transact(db,{...record,journal:next,lastExport})
   setRecord(updated);fail(undefined);notify(message);return true
  }catch(err){fail(String(err));open(null);return false}
  finally{locked.current=false}
 }
 async function exportNow(){
  const now=instant()
  try{download(snapshot(j,now));return await save(j,'Backup downloaded',now)}
  catch(err){fail('Download failed. '+String(err));open(null);return false}
 }
 function go(to:Page){open(null);setPage(to);search('');window.scrollTo(0,0)}
 function show(unit:{id:string}){open({view:'detail',key:unit.id})}
 const current=panel?.view==='detail'?cat.units.find(u=>u.id===panel.key):undefined
 useEffect(()=>{
  function hotkey(e:KeyboardEvent){
   if(!panel&&e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)){
    e.preventDefault();open({view:'start'})
   }
  }
  window.addEventListener('keydown',hotkey);return()=>window.removeEventListener('keydown',hotkey)
 },[panel])
 return <Context.Provider value={{j,day,cat,play,save,open,go,show,exportNow,lastExport:record.lastExport,offline}}>
 <header className="top"><div className="wrap bar">
 <button onClick={()=>go('Watch')} aria-label="Crosscut home" className="brand"><svg viewBox="0 0 48 40" aria-hidden><path fill="currentColor" d="M0 22 15 0h14L15 22l14 18H15zm20 0L35 0h13L34 22l14 18H35z"/></svg>CROSSCUT</button>
 <nav>{(['Watch','Catalog','Journal'] as const).map(tab=><button key={tab} onClick={()=>go(tab)} aria-current={page===tab?'page':undefined}>{tab}</button>)}</nav>
 <div className="topTools"><button className="goal" aria-label="My goal and progress" onClick={()=>open({view:'goal'})}>
 <span><b>{stats.watched}</b> / {stats.total} watched</span><span className="progress"><i style={{width:(stats.percent??0)+'%'}}/></span></button>
 <button className="icon" aria-label="Search titles" title="Search titles (/)" onClick={()=>open({view:'start'})}><Search size={21}/></button>
 <button className="icon" aria-label="Settings and backups" onClick={()=>open({view:'settings'})}><Settings size={21}/></button></div>
 </div></header>
 <main className="wrap">
 {failure&&<div role="alert" className="alert">{db?'Change not saved. Export your saved progress, then reload or free space.':'Temporary session. Export before leaving. Enable storage and restore the file to keep changes.'} <small>{failure}</small> <button onClick={exportNow}>Export JSON</button> <button onClick={()=>location.reload()}>Reload</button></div>}
 {page==='Watch'?<Watch/>:page==='Catalog'?<CatalogPage query={query} search={search}/>:<Diary/>}
 </main>
 {notice&&!panel&&<div className="toast" role="status"><Check size={18}/><span>{notice}</span>
 {j.undo?.label===notice&&<button onClick={()=>save(undo(j),'Undone')}><Undo2 size={17}/>Undo</button>}
 <button className="icon" aria-label="Dismiss" onClick={()=>notify('')}><X size={17}/></button></div>}
 {panel&&<Modal key={panel.view+(current?.id??(panel.view==='edit'?JSON.stringify(panel.target):''))} label={current?.title.name??panel.view} close={()=>open(null)}>
 {current?<Detail u={current}/>:panel.view==='settings'?<Preferences/>:panel.view==='goal'?<Goal/>:panel.view==='edit'?<Edit target={panel.target}/>:<Start/>}
 </Modal>}
 </Context.Provider>
}
async function launch(){
 try{
  const db=await connect(indexedDB)
  const state=await transact(db)
  catalog(base,state.journal.edits)
  root.render(<App db={db} initial={state}/>)
 }catch(err){
  root.render(<App initial={{revision:0,journal:empty()}} error={String(err).slice(0,240)}/>)
 }
}
launch()
