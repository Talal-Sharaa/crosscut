import {useEffect,useRef,type ReactNode} from 'react'
import {Check,ChevronRight,X,Bookmark,ChevronDown} from 'lucide-react'
import {formats,type Unit,type Title} from '../domain/model.ts'
import {useDesk} from './desk'
import {artwork} from '../data'
export const pad=(n:number)=>String(n).padStart(2,'0')
export function runtime(n?:number){
 if(n===undefined)return 'Runtime unknown'
 if(n<1)return Math.round(n*60)+'s'
 const total=Math.round(n)
 return [total>=60?Math.floor(total/60)+'h':'',total%60?total%60+'m':''].filter(Boolean).join(' ')||'0m'
}
export const dateText=(d?:string,short=false)=>d?new Date(d.slice(0,10)+'T12:00:00').toLocaleDateString('en-US',{year:'numeric',month:short?'short':'long',day:'numeric'}):'Date pending'
export const code=(u:Unit)=> u.episode?'S'+pad(u.season!.number)+' E'+pad(u.episode.number):formats[u.title.format]
export const unitName=(u:Unit)=>u.title.name+(u.episode?' · '+code(u):'')
export const dot=(...words:(string|number|undefined|false)[])=>words.filter(Boolean).join('  ·  ')
const early=['l010','l002','l030','l040','l011','l031','l003','l041','l042']
declare global {interface Window {portableArt?:Record<string,string>}}
function image(t:Title){
 const n=Number(t.id.slice(1))-1
 if(t.id==='l001')return ['night',0,1] as const
 if(early.includes(t.id))return ['early',early.indexOf(t.id),3] as const
 if(/^f\d{3}$/.test(t.id)&&n>=0&&n<32)return [n<16?'first':'second',n%16,4] as const
}
export function Cover({t,large=false}:{t:Title,large?:boolean}){
 const photo=artwork[t.id]?.file
 const art=photo?undefined:image(t)
 const hash=Array.from(t.id+t.name).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7)
 const hue=[4,24,197,213,222,343,160,282,45,320,174][hash%11]
 const initials=t.name.split(/[\s:-]+/).filter(w=>w.length>2).map(w=>w[0]).join('').slice(0,3)||t.name[0]
 let url=''
 if(art||photo){const f='art/'+(photo??art![0]+'.webp');url=window.portableArt?.[f]??'./'+f}
 return <span aria-hidden className={'cover '+(large?'large ':'')+(art||photo?'art':'print')} style={{backgroundColor:'hsl('+hue+' 52% 23%)'}}>
 <span className={'plate p'+hash%5} style={{color:'hsl('+hue+' 68% 65%)',transform:'rotate('+(hash%40-20)+'deg)'}}>{initials}</span>
 {art&&<span className={'crop crop'+art[2]}><img alt="" src={url} decoding="async" loading={large?'eager':'lazy'} style={{width:art[2]*100+'%',left:-(art[1]%art[2])*100+'%',top:-Math.floor(art[1]/art[2])*100+'%'}} onError={e=>e.currentTarget.hidden=true}/></span>}
 {photo&&<img className="photo" alt="" src={url} decoding="async" loading={large?'eager':'lazy'} onError={e=>e.currentTarget.hidden=true}/>}
 </span>
}
export function Row({u,compact=false,note,onPick}:{u:Unit,compact?:boolean,note?:string,onPick?:()=>void}){
 const {j,show}=useDesk()
 const watched=!!j.history[u.id]
 return <button className={'row '+(compact?'compact':'')} onClick={onPick??(()=>show(u))}>
 <span className="thumb"><Cover t={u.title}/></span>
 <span className="rowTitle"><strong>{u.title.name}</strong><small>{dot(u.episode&&code(u),u.date?.slice(0,4)??'TBA',!compact&&!u.episode&&code(u),u.minutes&&runtime(u.minutes),note)}</small></span>
 {watched?<Check aria-label="Watched" className="done" size={19}/>:j.resume===u.id?<Bookmark aria-label="In progress" size={18}/>:<ChevronRight size={17} aria-hidden/>}
 </button>
}
export function Modal({children,label,close}:{children:ReactNode,label:string,close:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const d=dialog.current!;d.showModal()
 const previous=document.body.style.overflow;document.body.style.overflow='hidden'
 return ()=>{d.close();document.body.style.overflow=previous}},[])
 return <dialog aria-label={label} ref={dialog} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}}>
 <div className="modal"><button className="circle close" aria-label="Close" onClick={close}><X size={20}/></button>{children}</div>
 </dialog>
}
export function Select({label,value,onChange,children}:{label:string,value:string,onChange:(v:string)=>void,children:ReactNode}){
 return <label className="select"><select aria-label={label} value={value} onChange={e=>onChange(e.target.value)}>{children}</select><ChevronDown size={15} aria-hidden/></label>
}
