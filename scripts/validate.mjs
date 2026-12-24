import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {titleSchema,flatten,keys,groups,formats,scopes,released} from '../src/domain/model.ts'
import {sourceSchema,verify} from '../src/domain/catalog.ts'
import {revision} from '../src/application/backup.ts'
import assert from 'node:assert/strict'
const read=path=>JSON.parse(readFileSync(path,'utf8'))
const all=[],sources={},day=revision.replaceAll('.','-')
for(const k of ['films','links','shows','shorts','legacy']){
 const titles=titleSchema.array().parse(read('catalog/'+k+'.json'))
 const refs=sourceSchema.parse(read('catalog/'+k+'.sources.json'))
 verify(titles,refs)
 for(const id of Object.keys(refs))assert(!sources[id],'Duplicate source '+id)
 Object.assign(sources,refs)
 const expected=read('tests/'+k+'.expected.json')
 assert.deepEqual(Object.fromEntries(titles.map(t=>[t.id,t.seasons?.map(s=>s.episodes.length)??[]])),expected,k+' inventory mismatch')
 all.push(...titles)
}
verify(all,sources)
const units=flatten(all),out=units.filter(u=>released(u,day))
const goal=u=>['core','linked'].includes(u.title.scope)
console.log(day,'Titles / all units / released / goal / unknown released runtimes')
function row(name,test){
 const items=out.filter(u=>test(u.title))
 console.log([name,all.filter(test).length,units.filter(u=>test(u.title)).length,items.length,items.filter(goal).length,items.filter(u=>!u.minutes).length].join(' | '))
}
row('All',()=>true)
for(const f of keys(formats))row(f,t=>t.format===f)
for(const s of keys(scopes))row(s,t=>t.scope===s)
for(const c of keys(groups))row(groups[c],t=>t.collections.includes(c))
console.log('Dated future',units.filter(u=>u.date&&u.date>day).length,'Undated',units.filter(u=>!u.date).length)
console.log('Source groups',Object.keys(sources).length)
const ids=new Set(all.map(t=>t.id)),covered=new Set()
for(const [name,pattern] of [['tvmaze',/^(shows|episodes)\/\d+$/],['tmdb',/^(movie|tv)(\/\d+)?$/]]){
 const art=read('catalog/artwork/'+name+'.json')
 for(const [id,a] of Object.entries(art)){
  assert(ids.has(id),'Artwork for unknown title '+id)
  assert(!covered.has(id),'Artwork listed twice for '+id)
  covered.add(id)
  assert(pattern.test(a[name]),'Bad '+name+' reference for '+id)
  if(a.file)assert(existsSync('public/art/'+a.file)&&a.page&&a.credit,'Artwork file or credit missing for '+id)
 }
 console.log(name,'artwork',Object.values(art).filter(a=>a.file).length,'of',Object.keys(art).length,'listed')
}
assert.equal(readdirSync('catalog').filter(n=>n.endsWith('.json')).length,10,'Add new data file to independent checks')
