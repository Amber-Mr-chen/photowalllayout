// Run with the built site served at BASE_URL.
import { chromium } from 'playwright'
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs'
import assert from 'node:assert/strict'
const browser=await chromium.launch()
try {
 const p=await browser.newPage({viewport:{width:320,height:568}})
 p.setDefaultTimeout(3000)
 await p.goto(process.env.BASE_URL||'http://localhost:39876',{waitUntil:'networkidle'})
 const run=p.locator('[data-tool-run]')
 for(const [width,height] of [[320,568],[390,568],[320,844],[390,844],[1440,900]]){
  await p.setViewportSize({width,height})
  for(const expanded of [false,true]){
   if(expanded) await p.locator('.batch summary').click()
   const {top,bottom,doc,clear}=await run.evaluate(button=>{
    const {top,bottom,left,right}=button.getBoundingClientRect()
    const clear=[left+8,right-8,(left+right)/2].every(x=>[top+8,bottom-8,(top+bottom)/2].every(y=>button.contains(document.elementFromPoint(x,y))))
    return {top,bottom,doc:document.documentElement.scrollWidth,clear}
   })
   console.log({width,height,expanded,top,bottom,doc,clear})
   assert(top>=0 && bottom<=height && doc<=width && clear)
   await run.click()
   await p.reload({waitUntil:'networkidle'})
   await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
  }
 }
 for(const width of [320,390,1440]){
  await p.setViewportSize({width,height:width===320?568:900})
  const [gap,inset]=await p.evaluate(()=>{
   const list=document.querySelector('.frameList');list.scrollTop=list.scrollHeight
   const last=list.querySelector('.sizeLine:last-child button:last-child');last.focus()
   return [document.querySelector('.batch').getBoundingClientRect().top-last.getBoundingClientRect().bottom, list.getBoundingClientRect().bottom-last.getBoundingClientRect().bottom]
  })
  assert.equal(gap,8);assert(inset>=0)
 }
 await run.click()
 await p.locator('.options summary').first().click()
 await p.locator('[data-tool-input=wallname]').fill('SecretRoom')
 await p.locator('[data-tool-input=wallphoto]').setInputFiles({name:'photo.png',mimeType:'image/png',buffer:await p.screenshot()})
 await p.locator('.preview image,.preview img').first().waitFor({state:'attached',timeout:3000})
 async function pdf(n){
  for(const format of ['A4','Letter']){
   const rows=[]
   const task=getDocument({data:new Uint8Array(await p.pdf({format,printBackground:true})),useSystemFonts:true})
   const doc=await task.promise
   console.log(format,n,doc.numPages)
   assert(n===3?doc.numPages===1:doc.numPages>1)
   for(let i=1;i<=doc.numPages;i++){
    const page=await doc.getPage(i),text=(await page.getTextContent()).items.map(x=>x.str).join(' ')
    const cells=text.split(/Outer\s+height/)[1].trim().split(/\s+/).map(Number)
    assert.equal(cells.length%5,0)
    while(cells.length)rows.push(cells.splice(0,5))
    assert(!/SecretRoom|Pricing|FAQ/.test(text))
    assert(!(await page.getOperatorList()).fnArray.some(x=>[OPS.paintImageXObject,OPS.paintInlineImageXObject].includes(x)))
   }
   const expected=await p.locator('.wallPrint tbody tr').evaluateAll(rs=>rs.map(r=>Array.from(r.cells,c=>Number(c.textContent))))
   assert.deepEqual(rows,expected)
   await task.destroy()
  }
 }
 await pdf(3)
 await p.locator('[data-tool-input=ww]').fill('')
 assert.equal(await p.locator('.wallPrint tbody tr').count(),0)
 await p.locator('[data-tool-input=ww]').fill('20')
 await run.click()
 const error=p.locator('[data-tool-error]')
 assert.match(await error.innerText(),/left by 15 in, right by 15 in.*30 in wider/)
 await p.locator('[data-tool-input=gap]').fill('-1')
 assert.match(await error.innerText(),/gap/)
 await p.locator('[data-tool-input=gap]').fill('3')
 await p.locator('[data-tool-input=ww]').fill('2000')
 await p.locator('.batch summary').click()
 for(const [i,v] of ['10','10','57'].entries())await p.locator('.batch input').nth(i).fill(v)
 await p.locator('.batch button').click();await run.click()
 assert.equal(await p.locator('.wallPrint tbody tr').count(),60)
 await pdf(60)
 async function diagnose(template,offsets,pattern){
  const frames=offsets.map(([dx,dy])=>({dx,dy,w:10,h:12,drop:0,spread:0,dual:false}))
  const data={template,frames,ww:64,wh:20,walls:'cm',gap:3,wallname:'',opacity:65,pscale:100,px:0,py:0}
  await p.locator('.options input[accept=".json"]').setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
  await error.waitFor()
  assert.match(await error.innerText(),pattern)
  assert.equal(await p.locator('.wallPrint tbody tr').count(),0)
 }
 await diagnose('stairs',Array(4).fill([0,0]),/top by 5 cm, bottom by 5 cm.*10 cm taller/)
 await diagnose('triptych',[[0,-6],[0,-6],[0,-6]],/Move all frames down 2 cm/)
 await diagnose('triptych',[[4,0],[0,0],[0,0]],/Frames overlap/)
}finally{await browser.close()}
