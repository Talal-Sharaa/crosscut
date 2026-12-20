import {createContext,useContext} from 'react'
import type {Unit} from '../domain/model.ts'
import type {Journal,queue} from '../domain/journal.ts'
import type {Catalog} from '../domain/catalog.ts'
export type Page='Watch'|'Catalog'|'Journal'
export type FormTarget={kind:'title'|'season'|'episode',id?:string,parent?:string}
export type Panel={view:'detail',key:string}|{view:'settings'|'goal'|'start'}|{view:'edit',target:FormTarget}
export type Desk={
 j:Journal,day:string,cat:Catalog,play:ReturnType<typeof queue>,
 save:(j:Journal,message?:string)=>Promise<boolean>,open:(panel:Panel|null)=>void,go:(page:Page)=>void,
 show:(unit:Unit)=>void,exportNow:()=>Promise<boolean>,lastExport?:string,offline:string
}
export const Context=createContext<Desk|null>(null)
export const useDesk=()=>useContext(Context)!
