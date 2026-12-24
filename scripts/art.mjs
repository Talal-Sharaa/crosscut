// Downloads cover art from TVmaze for the titles listed in catalog/artwork/tvmaze.json and records its source.
// TVmaze permits reuse with credit and asks clients to cache images rather than hotlink them on every view:
// https://www.tvmaze.com/api. Each entry needs only "tvmaze": "shows/<id>" or "episodes/<id>"; the rest is filled in.
// Run: node scripts/art.mjs [--refresh]. Needs ImageMagick (magick or convert) on PATH.
import {readFileSync,writeFileSync,mkdirSync,existsSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const list='catalog/artwork/tvmaze.json',dir='public/art/tv',api='https://api.tvmaze.com/'
const art=JSON.parse(readFileSync(list,'utf8')),refresh=process.argv.includes('--refresh')
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function get(path,tries=5){
 const res=await fetch(path.startsWith('http')?path:api+path)
 if(res.status===429&&tries)return sleep(2000).then(()=>get(path,tries-1))
 if(!res.ok)throw Error(res.status+' '+path)
 await sleep(600)
 return path.startsWith('http')?Buffer.from(await res.arrayBuffer()):res.json()
}
const tool=['magick','convert'].find(t=>{try{execFileSync(t,['-version'],{stdio:'ignore'});return true}catch{return false}})
if(!tool)throw Error('Install ImageMagick to convert artwork')
// Prefer wide backgrounds and banners, which suit the landscape frames; fall back to the poster.
function pick(images,show){
 const wide=images.filter(i=>['background','banner'].includes(i.type)).map(i=>({...i,o:i.resolutions.original})).filter(i=>i.o.width>=960&&i.o.width/i.o.height>=1.5&&i.o.width/i.o.height<=2.4)
 wide.sort((a,b)=>(b.type==='background')-(a.type==='background')||b.main-a.main||b.o.width-a.o.width)
 if(wide[0])return {url:wide[0].o.url,wide:true}
 if(show.image)return {url:show.image.original,wide:false}
}
mkdirSync(dir,{recursive:true})
for(const [id,entry] of Object.entries(art)){
 const file=id+'.webp'
 if(entry.file&&existsSync(join(dir,file))&&!refresh)continue
 const [kind,ref]=entry.tvmaze.split('/')
 let show,image,page
 if(kind==='shows'){show=await get('shows/'+ref);image=pick(await get('shows/'+ref+'/images'),show);page=show.url}
 else{const ep=await get('episodes/'+ref+'?embed=show');show=ep._embedded.show;image=ep.image&&{url:ep.image.original,wide:true};page=ep.url}
 if(!image){console.log('No image',id,entry.tvmaze);continue}
 const raw=join(tmpdir(),'crosscut-'+file+'.jpg')
 writeFileSync(raw,await get(image.url))
 execFileSync(tool,[raw,'-auto-orient','-resize','960x540^','-gravity',image.wide?'center':'north','-extent','960x540','-strip','-quality','70',join(dir,file)])
 rmSync(raw)
 const owner=show.network?.name??show.webChannel?.name
 art[id]={tvmaze:entry.tvmaze,file:'tv/'+file,image:image.url,page,credit:(owner?owner+' via ':'')+'TVmaze'}
 console.log(id,art[id].credit,image.url)
}
writeFileSync(list,JSON.stringify(art,null,1)+'\n')
