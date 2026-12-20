export function today(now=new Date()){
 return new Date(now.getTime()-now.getTimezoneOffset()*60_000).toISOString().slice(0,10)
}
export const instant=()=>new Date().toISOString()
export const uid=()=> 'local-'+Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
export function download(data:unknown,name='crosscut'){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
 a.download=name+'-'+today()+'.json'
 document.body.appendChild(a)
 a.click()
 a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
export async function readFile(file:File){
 if(file.size>16*1024*1024)throw Error('File too large. Choose a backup under 16 MB.')
 return new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
}
