// Run against NEXT_PUBLIC_BUILD_ENV=production npm run build. No network traffic.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require('playwright')
const {analyticsTags:{ga4,plausible}}=require('../lib/site-config.json')
const browser=await chromium.launch()
try {
 const ctx=await browser.newContext()
 const origin='https://'+plausible.domain
 const reports=[], external=[]
 await ctx.route('**/*',route=>{
  const req=route.request(),url=new URL(req.url())
  if(url.origin!==origin){
   if(url.hostname==="fonts.googleapis.com") return route.abort()
   external.push([req.url(),req.postData(),req.headers().referer,req.headers().cookie])
   return route.fulfill({status:204})
  }
  if(url.pathname==='/api/_site/events'){
   reports.push(req.postDataJSON());return route.fulfill({json:{ok:true}})
  }
  const path='dist'+(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname)
  return existsSync(path)?route.fulfill({path}):route.abort()
 })
 const page=await ctx.newPage()
 page.setDefaultTimeout(4500)
 const press=name=>page.getByRole('button',{name,exact:true}).first().click()
 const sid=p=>p.evaluate(()=>JSON.parse(sessionStorage.getItem('shipsite_sid'))?.id)
 const settle=p=>p.waitForTimeout(800)
 await page.goto(origin+'/?utm_source=PRIVATE#PRIVATE',{referer:'https://private.test/PRIVATE'});await settle(page)
 assert.equal(await sid(page),undefined)
 await press('Decline analytics');await press('Plan my wall');await settle(page)
 assert.equal(external.length+reports.length,0);assert.equal(await sid(page),undefined)
 await press('Allow analytics');await settle(page)
 const id=await sid(page);assert.match(id,/^[a-f0-9]{16}$/)
 function verify(names){
  assert.equal(external.length,2*names.length)
  assert(!JSON.stringify(external).includes('PRIVATE'))
  for(const [, ,ref,cookie] of external){assert(!ref);assert(!cookie)}
  assert.deepEqual(external.filter(([u])=>u.startsWith('https://www.google-analytics.com/g/collect?')).map(([u])=>new URL(u).searchParams.get('en')),names)
  assert.deepEqual(external.filter(([u])=>u===new URL('/api/event',plausible.src).href).map(([,b])=>JSON.parse(b).name),names.map(n=>n==='page_view'?'pageview':n))
 }
 verify(['page_view'])
 assert.equal(reports.find(r=>r.name==='page_view')?.sid,id)
 await page.reload();await settle(page);assert.equal(await sid(page),id)
 assert.equal(external.length,4)
 await press('Plan my wall');await settle(page)
 const download=page.waitForEvent("download");await press("Download SVG");assert.equal((await download).suggestedFilename(),"wall.svg");await settle(page)
 for(const name of ["task_start","task_complete","export"]) assert.equal(reports.filter(r=>r.name===name).length,1,name)
 assert(reports.every(r=>r.sid===id))
 const expected=['page_view','page_view','layout_generated','export_success']
 verify(expected)
 await page.goto(origin+'/pricing/?q=PRIVATE#PRIVATE');await settle(page)
 const offer=await page.locator("main").innerText();console.log(offer.match(/Proposed price:.*/ )?.[0],await page.locator("[data-shipsite-checkout],[data-shipsite-google-login]").count())
 await page.goto(origin);await settle(page)
 expected.push('page_view','page_view');verify(expected)
 const count=reports.length
 const popup=ctx.waitForEvent('page');await page.evaluate(()=>window.open('/'))
 const child=await popup;await settle(child);assert.equal(await sid(child),undefined)
 await page.evaluate(()=>{document.cookie='auth=keep;path=/';document.cookie='_ga=fixture;path=/';sessionStorage.setItem('_cltk','fixture')})
 await Promise.all([page.waitForEvent("load"),press("Withdraw consent")]);await press('Plan my wall');await settle(page)
 assert.equal(await sid(page),undefined);assert.equal(await page.evaluate(()=>document.cookie),'auth=keep')
 assert(await page.evaluate(key=>window['ga-disable-'+key],ga4))
 for(const signal of ['doNotTrack','globalPrivacyControl']){
  const tab=await ctx.newPage();await tab.addInitScript(key=>Object.defineProperty(navigator,key,{value:key==='doNotTrack'?'1':true}),signal)
  await tab.goto(origin);await tab.getByText('Analytics off by browser preference.').waitFor();await pressOnTab(tab)
  assert.equal(await sid(tab),undefined)
 }
 async function pressOnTab(tab){await tab.getByText('Plan my wall',{exact:true}).first().click();await tab.waitForTimeout(500)}
 verify(expected);assert.equal(await page.evaluate(()=>sessionStorage.getItem("_cltk")),null);assert.equal(reports.length,count)
}finally{await browser.close()}
