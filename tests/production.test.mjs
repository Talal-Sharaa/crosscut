import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import * as journal from '../src/domain/journal.ts'
import * as catalog from '../src/domain/catalog.ts'
import * as backup from '../src/application/backup.ts'
import {titleSchema} from '../src/domain/model.ts'
const read = key => JSON.parse(readFileSync('catalog/'+key+'.json','utf8'))
const keys=['films','legacy','links','shorts','shows']
const base=keys.flatMap(read)
const sources=Object.assign({},...keys.map(k=>read(k+'.sources')))
const check=({empty,decode,snapshot,log,catalog,queue,undo,progress,revise,matches,seriesStatus,base,sources,titleSchema})=>{
 const results=[]
 const canon=v=>JSON.stringify(v,(_,o)=>o&&typeof o==="object"&&!Array.isArray(o)?Object.fromEntries(Object.entries(o).sort(([a],[b])=>a.localeCompare(b))):o)
 function eq(a,b,title){if(canon(a)!==canon(b))throw Error(title+' · actual '+JSON.stringify(a));results.push(title)}
 function rejects(fn,title){let threw=false;try{fn()}catch{threw=true}eq(threw,true,title)}
 const day='2026-12-20',tomorrow='2026-12-21',now='2026-12-20T14:35:00.000Z'
 const start=empty(),all=catalog(base,start.edits),{units}=all
 eq([base.length,units.length,units.filter(x=>x.date&&x.date<=day).length,queue(units,start,day).eligible.length],[187,1269,1240,611],'Production inventory')
 eq(base.every(t=>sources[t.source]&&titleSchema.safeParse(t).success),true,'Every title has a source and valid shape')
 eq(queue(units,start,day).next.title.name,'Blade','Empty journal starts at Blade')
 const q=queue(units,start,day)
 eq(q.eligible.filter(u=>u.title.id==='f034').length,1,'Deadpool & Wolverine counted once')
 eq(q.eligible.filter(x=>x.title.id==='f002').map(x=>[x.title.name,x.phase,x.date.slice(0,4)]),[['The Incredible Hulk',1,'2008']],'Hulk date and phase')
 eq(['X-Men','X2','X-Men: The Last Stand','Spider-Man','Spider-Man 2','Spider-Man 3','The Amazing Spider-Man','The Amazing Spider-Man 2'].every(n=>q.eligible.some(u=>u.title.format==='film'&&u.title.name===n)),true,'Early Fox and Sony films')
 eq(q.eligible.find(u=>u.title.name==='The Consultant').title.format,'short','One-Shot')
 eq(q.eligible.filter(u=>u.title.id==='t001').length,39,'Daredevil seasons')
 eq(units.filter(u=>u.title.id==='t007'&&u.date==='2021-01-15').map(u=>u.episode.number),[1,2],'Same-day sort')
 eq(q.eligible.find(u=>matches(u,'IM1')).title.name,'Iron Man','Alias search')
 const film=base.find(t=>t.id==='f034')
 const show=JSON.parse(JSON.stringify(base.find(t=>t.id==='t007')))
 show.seasons[0].episodes=show.seasons[0].episodes.slice(0,3)
 show.seasons[0].episodes[2].date=tomorrow
 const extra=base.find(t=>t.scope==='extras')
 const data=[film,show,extra]
 const list=catalog(data,start.edits).units
 const eps=list.filter(u=>u.episode)
 const movie=list.find(u=>u.id===film.id)
 const stat=(j,d=day)=>{let p=progress(queue(list,j,d).eligible,j);return [p.watched,p.total,p.percent]}
 let j=log(start,[movie,eps[0]],day)
 eq(stat(j),[2,3,66],'2/3 distinct units')
 eq(queue(list,j,day).next.id,eps[1].id,'Skipped entry remains next')
 j=log(j,[movie],day,true)
 eq(stat(j),[2,3,66],'Rewatch does not inflate')
 j=revise(j,eps[0].id,0,'2025-10-02')
 eq(j.history[eps[0].id][0],'2025-10-02','Watch date edited')
 let next=log(j,eps,day)
 eq(stat(next),[3,3,100],'3/3 after season')
 eq(next.history[eps[0].id],['2025-10-02'],'Existing watch date retained')
 eq(stat(next,tomorrow),[3,4,75],'3/4 on release day')
 eq(seriesStatus(show,eps,next,day),'Caught up','Caught up before next release')
 eq(seriesStatus(show,eps,log(next,eps,tomorrow),tomorrow),'Finished','Finished after finale')
 eq(undo(next).history,j.history,'Bulk undo only changed entries')
 eq(stat({...next,preferences:{...next.preferences,scopes:[]}}),[0,0,null],'Explicit empty scope')
 eq(stat({...next,preferences:{...next.preferences,scopes:['core','extras']}}),[3,4,75],'Optional scope adjustment')
 eq(stat(next),[3,3,100],'Prior scope preserved')
 eq(queue(list,{...start,resume:movie.id},day).next.id,movie.id,'Pinned priority')
 eq(list.filter(u=>matches(u,'WandaVision')).length,3,'Filtering independent of goal')
 eq(progress(Array.from({length:501},(_,i)=>i?movie:eps[1]),log(start,[movie],day)).percent,99,'Never round incomplete to 100')
 const x={...next,edits:{...next.edits,overrides:{[film.id]:{name:'My correction',date:'1990-01-01'}}}}
 const dataOnly={...show,id:'new-show',name:'Data addition',seasons:[{id:'new-season',number:1,episodes:[{id:'new-episode',number:1,date:'2026-01-10'}]}]}
 const rebuilt=catalog([extra,show,{...film,name:'Updated base'},dataOnly],x.edits)
 eq([rebuilt.units[0].title.name,rebuilt.units[0].id,progress(queue(rebuilt.units,x,day).eligible,x).watched,queue(rebuilt.units,x,day).eligible.length],['My correction',film.id,3,4],'Rename, reorder and data-only show addition')
 const edited={...x,history:{...x.history,orphan:['2021-01-01']},edits:{...x.edits,custom:[dataOnly]}}
 const backup=snapshot(edited,now)
 const read=b=>decode(JSON.stringify(b),data)
 const result=read(backup)
 eq(result.unknown,['orphan'],'Orphan retained')
 eq(snapshot(result.journal,now),backup,'Full snapshot round trip')
 eq(progress(queue(catalog(data,result.journal.edits).units,result.journal,day).eligible,result.journal).watched,3,'Orphan excluded from completion')
 eq(read({...backup,schemaVersion:1,history:{orphan:'2025-01-02'}}).journal.history,{orphan:['2025-01-02']},'v1 migration')
 rejects(()=>decode('{',data),'Malformed JSON')
 rejects(()=>read({...backup,schemaVersion:3}),'Unsupported schema')
 rejects(()=>read({...backup,history:{a:['2026-02-30']}}),'Calendar date')
 rejects(()=>read({...backup,history:{constructor:['2026-01-01']}}),'Reserved key')
 rejects(()=>read({...backup,custom:[film]}),'Duplicate ID')
 rejects(()=>read({...backup,episodes:[{id:'new-ep',parent:'missing',number:1}]}),'Broken reference')
 rejects(()=>read({...backup,episodes:[{id:'new-ep',parent:'new-season',number:1}]}),'Conflicting episode')
 eq(snapshot(edited,now),backup,'Import preview is nonmutating')
 return results
}
test('Catalog revision 2026.12.20 and journal behavior',()=>{
 const passed=check({...journal,...catalog,...backup,titleSchema,base,sources})
 if(passed.length!==39)throw Error('Incomplete regression run')
})
