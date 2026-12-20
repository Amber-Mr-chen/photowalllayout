// Run against NEXT_PUBLIC_BUILD_ENV=production npm run build. No network traffic.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require('playwright')
const {analyticsTags:{ga4}}=require('../lib/site-config.json')
const browser=await chromium.launch()
try {
 const ctx=await browser.newContext()
 const origin='https://wall.test'
 const reports=[], external=[]
 await ctx.route('**/*',route=>{
  const req=route.request(),url=new URL(req.url())
  if(url.origin!==origin){
   if(url.hostname==="fonts.googleapis.com") return route.abort()
   external.push(req.url())
   return route.fulfill({contentType:'application/javascript',body:'document.cookie="_ga=fixture;path=/"'})
  }
  if(url.pathname==='/api/_site/events'){
   reports.push(req.postDataJSON());return route.fulfill({json:{ok:true}})
  }
  const path='dist'+(url.pathname==='/'?'/index.html':url.pathname)
  return existsSync(path)?route.fulfill({path}):route.abort()
 })
 const page=await ctx.newPage()
 page.setDefaultTimeout(4500)
 const press=name=>page.getByRole('button',{name,exact:true}).first().click()
 const sid=p=>p.evaluate(()=>JSON.parse(sessionStorage.getItem('shipsite_sid'))?.id)
 const settle=async p=>{await p.waitForTimeout(800);console.log(external,reports.map(r=>[r.name,r.sid]),await sid(p))}
 await page.goto(origin);await settle(page)
 assert.equal(await sid(page),undefined)
 await press('Decline analytics');await press('Plan my wall');await settle(page)
 assert.equal(external.length+reports.length,0);assert.equal(await sid(page),undefined)
 await press('Allow analytics');await settle(page)
 const id=await sid(page);assert.match(id,/^[a-f0-9]{16}$/)
 assert.deepEqual(external,['https://www.googletagmanager.com/gtag/js?id='+ga4])
 assert.equal(reports.find(r=>r.name==='page_view')?.sid,id)
 await page.reload();await settle(page);assert.equal(await sid(page),id)
 assert.equal(external.length,2)
 await press('Plan my wall');await settle(page)
 const download=page.waitForEvent("download");await press("Download SVG");assert.equal((await download).suggestedFilename(),"wall.svg");await settle(page)
 for(const name of ["task_start","task_complete","export"]) assert.equal(reports.filter(r=>r.name===name).length,1,name)
 assert(reports.every(r=>r.sid===id))
 const count=reports.length
 const popup=ctx.waitForEvent('page');await page.evaluate(()=>window.open('/'))
 const child=await popup;await settle(child);assert.equal(await sid(child),undefined)
 await page.evaluate(()=>document.cookie='auth=keep;path=/')
 await press('Withdraw consent');await press('Plan my wall');await settle(page)
 assert.equal(await sid(page),undefined);assert.equal(await page.evaluate(()=>document.cookie),'auth=keep')
 assert(await page.evaluate(key=>window['ga-disable-'+key],ga4))
 for(const signal of ['doNotTrack','globalPrivacyControl']){
  const tab=await ctx.newPage();await tab.addInitScript(key=>Object.defineProperty(navigator,key,{value:key==='doNotTrack'?'1':true}),signal)
  await tab.goto(origin);await tab.getByText('Analytics off by browser preference.').waitFor();await pressOnTab(tab)
  assert.equal(await sid(tab),undefined)
 }
 async function pressOnTab(tab){await tab.getByText('Plan my wall',{exact:true}).first().click();await tab.waitForTimeout(500)}
 assert.equal(external.length,2);assert.equal(reports.length,count)
}finally{await browser.close()}
