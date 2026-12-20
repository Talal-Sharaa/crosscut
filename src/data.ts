import {type Title} from './domain/model.ts'
import {type Sources} from './domain/catalog.ts'
const files=import.meta.glob<Title[]>(['../catalog/*.json','!../catalog/*.sources.json'],{eager:true,import:'default'})
export const base=Object.values(files).flat()
export const sources:Sources=Object.assign({},...Object.values(import.meta.glob('../catalog/*.sources.json',{eager:true,import:'default'})))
