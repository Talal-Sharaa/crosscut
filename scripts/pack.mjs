import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,writeFileSync,statSync} from 'node:fs'
const read=f=>readFileSync('dist/'+f)
const files=readdirSync('dist',{recursive:true}).filter(f=>statSync('dist/'+f).isFile()&&!['sw.js','.nojekyll'].includes(f)).sort()
const worker=readFileSync('scripts/worker.js','utf8')
const hash=createHash('sha256').update(worker)
for(const file of files)hash.update(file).update(read(file))
const version=hash.digest('hex').slice(0,16)
writeFileSync('dist/sw.js',worker.replace('CONTENT_DIGEST',version).replace('PRECACHE_LIST',JSON.stringify(files.map(f=>'./'+f))))
const mime={webp:'image/webp',png:'image/png',woff2:'font/woff2',svg:'image/svg+xml'}
const uri=f=>'data:'+mime[f.split('.').at(-1)]+';base64,'+read(f).toString('base64')
const art=Object.fromEntries(files.filter(f=>f.startsWith('art/')).map(f=>[f,uri(f)]))
const js=read(files.find(f=>f.endsWith('.js'))).toString().replace(/<\/script/gi,'<\\/script')
const css=read(files.find(f=>f.endsWith('.css'))).toString().replace(/url\((?:["']?)\.\/([^"')]+)["']?\)/g,(_,f)=>'url('+uri('assets/'+f)+')')
const html=read('index.html').toString().replace(/<link[^>]+>/g,'').replace(/<script[^>]*><\/script>/g,'')
.replace('</head>',()=>'<style>'+css+'</style></head>').replace('</body>',()=>'<script>window.portableArt='+JSON.stringify(art)+';<\/script><script type="module">'+js+'<\/script></body>')
const credits = read('credits.txt').toString().replaceAll('--', '—')
writeFileSync('CROSSCUT.html',html + '\n<!--\n' + credits + '\n-->\n')
console.log(files.length,'cached files. Offline build',version)
