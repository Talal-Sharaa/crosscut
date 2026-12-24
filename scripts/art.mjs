// Downloads cover art for the titles listed in catalog/artwork/*.json and records where it came from.
//   tvmaze.json: "shows/<id>" or "episodes/<id>". TVmaze permits reuse with credit: https://www.tvmaze.com/api
//   tmdb.json:   "movie/<id>", "tv/<id>", or just "movie" / "tv" to search by the catalog title and release year.
//                Needs TMDB_API_KEY (an API key or a read access token). https://www.themoviedb.org/documentation/api
// A search only accepts a result whose title matches the catalog name or an alias and whose year is within one
// of the catalog date, and writes the id it chose so a wrong pick can be corrected by hand.
// Run: node scripts/art.mjs [--refresh]. Needs ImageMagick (magick or convert) on PATH.
import {readFileSync,writeFileSync,mkdirSync,existsSync,rmSync,readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const refresh=process.argv.includes('--refresh'),key=process.env.TMDB_API_KEY?.trim()
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function get(url,headers={},tries=5){
 const res=await fetch(url,{headers})
 if(res.status===429&&tries)return sleep(2500).then(()=>get(url,headers,tries-1))
 if(!res.ok)throw Error(res.status+' '+url.replace(/api_key=[^&]+/,'api_key=…'))
 await sleep(300)
 return /\.(jpe?g|png|webp)$/i.test(new URL(url).pathname)?Buffer.from(await res.arrayBuffer()):res.json()
}
const tool=['magick','convert'].find(t=>{try{execFileSync(t,['-version'],{stdio:'ignore'});return true}catch{return false}})
if(!tool)throw Error('Install ImageMagick to convert artwork')
async function save(folder,id,url,wide){
 const dir='public/art/'+folder,raw=join(tmpdir(),'crosscut-'+folder+'-'+id)
 mkdirSync(dir,{recursive:true})
 writeFileSync(raw,await get(url))
 execFileSync(tool,[raw,'-auto-orient','-resize','960x540^','-gravity',wide?'center':'north','-extent','960x540','-strip','-quality','70',join(dir,id+'.webp')])
 rmSync(raw)
 return folder+'/'+id+'.webp'
}
const pending=(entry,folder,id)=>refresh||!entry.file||!existsSync('public/art/'+folder+'/'+id+'.webp')

// TVmaze: prefer wide backgrounds and banners, which suit the landscape frames; fall back to the poster.
async function tvmaze(){
 const list='catalog/artwork/tvmaze.json',art=JSON.parse(readFileSync(list,'utf8')),api='https://api.tvmaze.com/'
 for(const [id,entry] of Object.entries(art)){
  if(!pending(entry,'tv',id))continue
  const [kind,ref]=entry.tvmaze.split('/')
  let show,image,page
  if(kind==='shows'){
   show=await get(api+'shows/'+ref)
   const wide=(await get(api+'shows/'+ref+'/images')).filter(i=>['background','banner'].includes(i.type)).map(i=>({...i,o:i.resolutions.original}))
    .filter(i=>i.o.width>=960&&i.o.width/i.o.height>=1.5&&i.o.width/i.o.height<=2.4)
    .sort((a,b)=>(b.type==='background')-(a.type==='background')||b.main-a.main||b.o.width-a.o.width)
   image=wide[0]?{url:wide[0].o.url,wide:true}:show.image&&{url:show.image.original,wide:false};page=show.url
  }else{const ep=await get(api+'episodes/'+ref+'?embed=show');show=ep._embedded.show;image=ep.image&&{url:ep.image.original,wide:true};page=ep.url}
  if(!image){console.log('TVmaze has no image for',id);continue}
  const owner=show.network?.name??show.webChannel?.name
  art[id]={tvmaze:entry.tvmaze,file:await save('tv',id,image.url,image.wide),image:image.url,page,credit:(owner?owner+' via ':'')+'TVmaze'}
  console.log(id,art[id].credit)
 }
 writeFileSync(list,JSON.stringify(art,null,1)+'\n')
}

// TMDB: prefer a backdrop without lettering, since the app sets the title over the image; then any backdrop, then the poster.
const titles=Object.fromEntries(readdirSync('catalog').filter(f=>/^[a-z]+\.json$/.test(f)).flatMap(f=>JSON.parse(readFileSync('catalog/'+f,'utf8'))).map(t=>[t.id,t]))
const plain=s=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]+/g,' ').trim()
const firstDate=t=>t.date??t.seasons?.[0]?.episodes?.[0]?.date
async function tmdb(){
 const list='catalog/artwork/tmdb.json',art=JSON.parse(readFileSync(list,'utf8')),api='https://api.themoviedb.org/3/'
 if(!key){console.log('TMDB_API_KEY is not set, so',Object.keys(art).length,'TMDB covers were skipped');return}
 const bearer=key.startsWith('eyJ'),headers=bearer?{Authorization:'Bearer '+key}:{}
 const call=(path,query={})=>get(api+path+'?'+new URLSearchParams({...query,...bearer?{}:{api_key:key}}),headers)
 for(const [id,entry] of Object.entries(art)){
  if(!pending(entry,'tmdb',id))continue
  const t=titles[id]
  if(!t){console.log('Unknown title',id);continue}
  let [kind,ref]=entry.tmdb.split('/')
  if(!ref){
   const names=new Set([t.name,...t.aliases??[]].map(plain)),year=Number(firstDate(t)?.slice(0,4))
   const found=(await call('search/'+kind,{query:t.name,include_adult:'false'})).results.map(r=>({id:r.id,name:r.title??r.name,year:Number((r.release_date??r.first_air_date??'').slice(0,4)),pop:r.popularity}))
    .filter(r=>names.has(plain(r.name))&&year&&Math.abs(r.year-year)<=1).sort((a,b)=>Math.abs(a.year-year)-Math.abs(b.year-year)||b.pop-a.pop)
   if(!found[0]){console.log('No confident TMDB match for',id,t.name,year||'');continue}
   ref=String(found[0].id)
  }
  const info=await call(kind+'/'+ref),images=await call(kind+'/'+ref+'/images',{include_image_language:'null,en'})
  const back=images.backdrops.filter(b=>b.width>=960).sort((a,b)=>(a.iso_639_1===null?0:1)-(b.iso_639_1===null?0:1)||b.vote_average-a.vote_average||b.width-a.width)[0]
  const path=back?.file_path??info.poster_path
  if(!path){console.log('TMDB has no image for',id);continue}
  const url='https://image.tmdb.org/t/p/'+(back?'w1280':'w780')+path
  const company=(info.production_companies??info.networks??[])[0]?.name
  art[id]={tmdb:kind+'/'+ref,match:(info.title??info.name)+' ('+(info.release_date??info.first_air_date??'').slice(0,4)+')',file:await save('tmdb',id,url,!!back),image:url,
   page:'https://www.themoviedb.org/'+kind+'/'+ref,credit:(company?company+' via ':'')+'TMDB'}
  console.log(id,t.name,'->',art[id].match)
 }
 writeFileSync(list,JSON.stringify(art,null,1)+'\n')
}
await tvmaze()
await tmdb()
