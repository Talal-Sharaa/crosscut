import {chromium,expect} from '@playwright/test'
import {readFile,mkdir} from 'node:fs/promises'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
const url=process.env.CROSSCUT_URL??'http://localhost:4173/'
const errors=[]
const dir='test-results'
await mkdir(dir,{recursive:true})
async function fresh(width=1440,height=1120){
 const context=await browser.newContext({viewport:{width,height},hasTouch:width<=768,timezoneId:'Asia/Amman'})
 context.on('page',p=>{
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.setDefaultTimeout(8000)
 })
 const page=await context.newPage()
 // Keep the catalog snapshot deterministic when future releases become eligible.
 await page.clock.setFixedTime(new Date('2026-12-20T12:00:00Z'))
 await page.goto(url)
 await expect(page.locator('h1')).toHaveText('Blade')
 return page
}
async function screenshot(p,name){
 await p.evaluate(async()=>{
  await document.fonts.ready
  await Promise.all([...document.images].filter(i=>i.getBoundingClientRect().width).map(i=>{i.loading='eager';return i.decode().catch(()=>{})}))
 })
 expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 await p.screenshot({path:dir+'/'+name+'.png'})
}
const click=(p,name)=>p.getByRole('button',{name,exact:true}).click()
async function exportFile(p){
 const wait=p.waitForEvent('download')
 await click(p,'Export JSON')
 return JSON.parse(await readFile(await (await wait).path(),'utf8'))
}
async function load(p,obj){
 await p.locator('input[type=file]').setInputFiles({name:'transfer.json',mimeType:'application/json',buffer:Buffer.from(typeof obj==='string'?obj:JSON.stringify(obj))})
}
try{
 for(const [w,h] of [[390,844],[768,1024],[1440,1120]]){
  const p=await fresh(w,h)
  await screenshot(p,'watch-'+w)
  await p.keyboard.press('Tab')
  expect(await p.locator(':focus-visible').count()).toBeGreaterThan(0)
  await click(p,'Mark watched')
  await expect(p.locator('h1')).toHaveText('X-Men')
  await screenshot(p,'partial-'+w)
  await click(p,'Undo')
  await expect(p.locator('h1')).toHaveText('Blade')
  await click(p,'Catalog')
  await p.getByLabel('Search titles and aliases').fill('no-such-release-xyzz')
  await expect(p.getByText('No matching entries')).toBeVisible()
  await screenshot(p,'empty-'+w)
  await click(p,'Settings and backups')
  const initial=await exportFile(p)
  const fixture={...initial,preferences:{...initial.preferences,scopes:[],exceptions:{f028:true}}}
  await load(p,fixture)
  await click(p,'Replace journal')
  await click(p,'Watch')
  await screenshot(p,'long-title-'+w)
  await click(p,'Mark watched')
  await expect(p.locator('h1')).toHaveText('Caught up')
  await screenshot(p,'caught-up-'+w)
  await p.context().close()
 }
 const p=await fresh(390,844)
 await click(p,'Choose a starting point')
 await p.getByLabel('Search titles and aliases').fill('WandaVision')
 await p.locator('dialog .row').first().click()
 await expect(p.getByText('Filmed Before a Live Studio Audience')).toHaveCount(0)
 await click(p,'Watch next')
 await expect(p.locator('h1')).toHaveText('WandaVision')
 await screenshot(p,'typographic-fallback')
 expect(await p.locator('h1').evaluate(n=>n.offsetHeight < parseFloat(getComputedStyle(n).lineHeight)*1.5)).toBe(true)
 await p.locator('.mobileAction .primary').tap()
 await expect(p.locator('.goal')).toContainText('1 / 611')
 await click(p,'Details')
 await click(p,'Edit title')
 await p.getByLabel('Title',{exact:true}).fill('Blade · local edit')
 await click(p,'Save title')
 await expect(p.locator('h1')).toHaveText('Blade · local edit')
 await p.getByLabel('Watch order').selectOption('story')
 await click(p,'Settings and backups')
 await expect(p.getByText('Ready offline',{exact:true})).toBeVisible()
 const before=await exportFile(p)
 const context=p.context()
 await context.setOffline(true)
 await p.reload()
 await expect(p.locator('.goal')).toContainText('1 / 611')
 await p.close()
 const again=await context.newPage()
 await again.goto(url)
 await expect(again.locator('.goal')).toContainText('1 / 611')
 await click(again,'Settings and backups')
 const offline=await exportFile(again)
 const compare=({exportedAt,...state})=>state
 expect(compare(offline)).toEqual(compare(before))
 const dest=await fresh()
 await click(dest,'Settings and backups')
 const pristine=await exportFile(dest)
 await load(dest,'{bad-json')
 await expect(dest.getByRole('alert')).toBeVisible()
 expect(compare(await exportFile(dest))).toEqual(compare(pristine))
 await load(dest,offline)
 await click(dest,'Cancel')
 expect(compare(await exportFile(dest))).toEqual(compare(pristine))
 await load(dest,offline)
 await click(dest,'Replace journal')
 await expect(dest.locator('.goal')).toContainText('1 / 611')
 await click(dest,'Settings and backups')
 expect(compare(await exportFile(dest))).toEqual(compare(before))
 expect(errors).toEqual([])
 console.log('Browser scenarios passed')
}finally{await browser.close()}
