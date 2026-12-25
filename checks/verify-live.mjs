import { chromium, webkit } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const env=process.env,base=new URL(env.SHIPSITE_URL).origin,chrome=env.SHIPSITE_BROWSER==='chromium',browser=await (chrome?chromium:webkit).launch()
const controls=[],downloads=[],realInput=[],overflow=[],consoleErrors=[],failedRequests=[]
const report={controls,downloads,overflow,consoleErrors,failedRequests,...(chrome?{realInput}:{})}
function ok(name,detail){controls.push({name,detail,ok:true})}
async function run(phone=false){
 const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1440,height:900},isMobile:phone,hasTouch:phone})
 p.setDefaultTimeout(10000)
 if(phone)await p.addInitScript(()=>{delete Navigator.prototype.gpu})
 p.on('console',m=>{if(m.type()==='error'&&!/report.only/i.test(m.text()))consoleErrors.push(m.text())})
 p.on('pageerror',e=>consoleErrors.push(e.message))
 p.on('response',r=>{if(r.url().startsWith(base+'/')&&r.status()>=400)failedRequests.push(r.url())})
 p.on('requestfailed',r=>{if(r.url().startsWith(base+'/'))failedRequests.push(r.url())})
 const l=s=>p.locator(s),click=s=>l(s).click(),field=k=>l(`[data-tool-input=${k}]`),fill=(k,n)=>field(k).fill(String(n)),go=()=>click('[data-tool-run]'),out=l('[data-tool-output]')
 async function width(){if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))overflow.push(p.url())}
 async function download(button,type){const wait=p.waitForEvent('download');await button.click();const d=await wait,b=fs.readFileSync(await d.path());assert(b.length>100);if(type==='PNG'){assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a');const s=sharp(b);const m=await s.metadata();assert.equal(m.width,2400);assert.equal(m.height,1350);assert((await s.stats()).channels[0].stdev>5)}else if(type==='SVG'){assert(b.toString().startsWith('<svg'));assert(b.includes('viewBox="0 0 64 36"'))}else assert.equal(JSON.parse(b).ww,64);downloads.push({name:d.suggestedFilename(),ok:true,type,bytes:b.length});return b}
 for(const route of ['/','/pricing/','/contact/','/about/','/privacy/','/terms/','/cookies/','/refund/','/refunds/']){
 if(!chrome&&p.url()!=="about:blank")await p.waitForLoadState("networkidle");await p.waitForTimeout(1300);await p.goto(base+route);await p.waitForTimeout(400);await width()
 if(route==='/contact/'&&!phone){await l('[name=email]').fill('qa@example.org');await l('[name=message]').fill('Planner verification. No reply needed.');await click('form[data-shipsite-contact] button');await l('[data-shipsite-status]').filter({hasText:/stored|received/i}).waitFor();ok('contact','stored')}
 if(route==='/pricing/'){assert.equal(await l('.ss-primary[href="/"]').count(),1);for(const name of ['Free','Single Wall','Home Pack'])assert(await p.getByText(name,{exact:true}).count()>0);assert.equal(await l('[data-tool-run]').count(),0);ok('pricing','three plans, free planner link, sales unavailable')}
 if(route!=='/')continue
 const btn=i=>out.locator('button').nth(i),photo=l('.wall image').first(),opts='.options summary'
 if(chrome&&route==='/'){
 const manifest=env.SHIPSITE_FIXTURES?JSON.parse(fs.readFileSync(env.SHIPSITE_FIXTURES)):null,file=manifest?path.join(process.cwd(),manifest.dir,manifest.fixtures['photo-water-lilies'].file):{name:'paper.jpg',mimeType:'image/jpeg',buffer:await sharp('public/images/paper-fit.png').resize(4000,3000).jpeg().toBuffer()}
 await click(opts);const start=Date.now();await field('wallphoto').setInputFiles(file);await go();await photo.waitFor({timeout:480000});assert.deepEqual(await photo.evaluate(async el=>{const img=new Image();img.src=el.getAttribute('href');await img.decode();return [img.naturalWidth,img.naturalHeight]}),[4000,3000]);assert.match(await out.innerText(),/50 in/);await width();await click(opts)
 if(!phone)realInput.push({tool:'wall-plan',fixtures:[manifest?'photo-water-lilies':'paper-fit-4000x3000'],ok:true,finished:true,seconds:(Date.now()-start)/1000,detail:'4000 × 3000, 50 in span'})
 }else await go()
 await out.waitFor();assert.match(await out.innerText(),/50 in/);await width()
 if(!phone){await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(500);assert(await l('.controls input,.controls button,.preview svg.wall,.preview button').evaluateAll(es=>es.every(e=>e.getBoundingClientRect().bottom<=innerHeight)))}
 await download(btn(0),'SVG');await download(btn(1),'PNG');ok(route+' plan',phone?'phone':'desktop')
 if(phone&&route==='/pricing/')continue
 let data; if(!phone){
 await p.evaluate(()=>{window.print=()=>{dispatchEvent(new Event('beforeprint'));window.printed=document.querySelector('.coords').open;dispatchEvent(new Event('afterprint'))}});await btn(2).click();assert(await p.evaluate(()=>window.printed));await btn(3).click();await fill('gap',4);assert.match(await out.innerText(),/52 in/);assert.match(await l('.preview figure').innerText(),/50 in/);await btn(3).click();await click('.coords summary');assert.equal(await l('tbody tr').first().locator('td').first().innerText(),'6 in');await click('.coords summary');ok('print and compare','6 in margins')
 await click(opts);await fill('wallname','Studio');for(const [k,n] of Object.entries({opacity:45,pscale:95,px:2,py:3}))await fill(k,n)
 const sample={name:'room.png',mimeType:'image/png',buffer:await sharp({create:{width:640,height:480,channels:3,background:'#bbbbaa'}}).png().toBuffer()};const choose=p.waitForEvent('filechooser');await l('.photo button').first().click();await (await choose).setFiles(sample);await photo.waitFor();assert.equal(await photo.getAttribute('opacity'),'0.45');await l('.photo button').last().click();await photo.waitFor({state:'detached'})
 data=await download(l('.options .actions button').nth(1),'JSON');assert.equal(JSON.parse(data).wallname,'Studio');await l('.options .actions button').first().click();assert.equal(await out.count(),0);const open=p.waitForEvent('filechooser');await click('.options > button');await (await open).setFiles({name:'wall.json',mimeType:'application/json',buffer:data});await out.waitFor();assert.equal(await field('wallname').inputValue(),'Studio');await click(opts);ok('save reset reopen','Studio')
 }
 let mobileData;if(phone){await click(opts);await fill("wallname","Studio");mobileData=await download(l(".options .actions button").nth(1),"JSON");await click(opts)}
 if(route==='/'){
  for(const w of phone?[320,390]:[1440]){
   await p.setViewportSize({width:w,height:phone?844:900})
   const picker=l('#version-import');await picker.focus();await width()
   const chooser=p.waitForEvent('filechooser');await p.keyboard.press('Enter');await (await chooser).setFiles({name:'backup.json',mimeType:'application/json',buffer:mobileData??data})
   await l('#projects article h3').filter({hasText:'Studio'}).first().waitFor();await width()
   const size=await p.evaluate(()=>document.documentElement.scrollWidth);assert.equal(size,w);ok('Keyboard backup import',`${w}px: document ${size}px, Studio`)
  }
 }
 if(phone)continue
 await field('walls').selectOption('cm');assert.match(await out.innerText(),/132.08 cm/);await field('walls').selectOption('in');await fill('ww',90);await fill('wh',60);for(const [k,n] of Object.entries({mixed:5,grid:6,stairs:4,triptych:3})){
  const rows=l('.sizeLine')
  for(let i=await rows.count();i<n;i++)await click('[aria-label="Copy frame 1"]')
  for(let i=await rows.count();i>n;i--)await click('[aria-label="Remove frame 1"]')
  const sizes=()=>rows.locator('input').evaluateAll(inputs=>inputs.map(input=>input.value))
  const before=await sizes()
  await field('template').selectOption(k);assert.equal(await l('.wall .frame').count(),n)
  assert.deepEqual(await sizes(),before)
 }
 await click('.preview > .actions button');await l('fieldset input[type=checkbox]').check();for(const k of ['w','h','dx','dy'])await fill(k,k.length===1?10:1);await l('fieldset button').last().click();await l('.frame').first().press('Enter');assert.equal(await field('dx').inputValue(),'1');await l('fieldset button').first().click();assert.equal(await l('.frame').count(),3);await fill('ww',10);await go();await l('[data-tool-error]').waitFor();ok('units templates frame edits','group shift and fit warning');await width()
 await click('[data-shipsite-example]');assert.equal(await field('wallname').inputValue(),'Above the sofa');await click('[data-tool-run]');await out.waitFor();assert.equal(await field('ww').inputValue(),'84');ok('five-frame example','84 inch wall')
 await p.getByText('Return to my draft',{exact:true}).click();assert.equal(await field('ww').inputValue(),'10')
 await fill('ww',90);const second=l('[aria-label="Frame 2 width"]');await second.fill('');await go();await l('[aria-label="Frame 2 width"]:focus').waitFor();assert.ok(await second.evaluate(el=>document.activeElement===el))
 await second.press('Control+a');await second.pressSequentially('13',{delay:70});assert.equal(await second.inputValue(),'13');await click('[aria-label="Copy frame 2"]');await l('[aria-label="Frame 3 width"]:focus').waitFor();await second.press('Control+a');await second.pressSequentially('12',{delay:70});assert.equal(await second.inputValue(),'12');assert.equal(await l('[aria-label="Frame 3 width"]').inputValue(),'13')
 await click('[aria-label="Remove frame 1"]');assert.equal(await second.inputValue(),'13')
 await click('.batch summary');for(const [i,v] of ['5','7','57'].entries())await l('.batch input').nth(i).fill(v)
 await click('.batch button');assert.equal(await l('.sizeLine').count(),60);assert.ok(await l('[aria-label="Copy frame 1"]').isDisabled());await width()
 for(const id of ['projects','tools'])assert.deepEqual(await l('section#'+id).evaluate(el=>[getComputedStyle(el).paddingBlock,getComputedStyle(el.querySelector(':scope > h2')).marginBlock]),['12px','0px 8px'])
 await click('[data-shipsite-example]');await go();await out.waitFor()
 }
 await p.waitForTimeout(400);if(!chrome)await p.waitForLoadState("networkidle");await p.waitForTimeout(1300);await p.close()
}
try{await run();if(chrome)await run(true)}catch(e){console.error(e);controls.push({name:'flow',ok:false,detail:e.message.slice(0,180)})}finally{await browser.close();console.log('VERIFY_LIVE '+JSON.stringify(report));if(controls.some(c=>!c.ok)||overflow.length||failedRequests.length||consoleErrors.length)process.exitCode=1}
