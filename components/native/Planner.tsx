'use client'
import {useRef,useState,useEffect} from 'react'
import {initial,arrange,convert,framesFor,readProject,round,type Project,type Frame} from '@/lib/wall'
import type {UiStrings} from '@/lib/ui-strings'
import {plannerSuccess} from '../AnalyticsTags'
import {track,mayReport} from '@/lib/shipsite-events'
import Library from './Library'
import WallTools from './WallTools'
import {Print} from './Prints'

function download(blob:Blob,name:string){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();if(name==='wall.svg'||name==='wall.png')plannerSuccess('export_success');if(mayReport())track("export",{format:name.slice(5)});setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
function Drawing({p,photo='',done=false,edit}:{p:Project;photo?:string;done?:boolean;edit?:(i:number)=>void}){
 const r=arrange(p),size=Math.min(p.ww,p.wh)/24
 if(r.invalid)return null
 return <svg className="wall" xmlns="http://www.w3.org/2000/svg" role="group" viewBox={`0 0 ${p.ww} ${p.wh}`} width="1200" height={1200*p.wh/p.ww}>
 <rect width={p.ww} height={p.wh} fill="#86cac0"/>
 {photo&&<image href={photo} opacity={p.opacity/100} x={p.px} y={p.py} width={p.ww*p.pscale/100} height={p.wh*p.pscale/100} preserveAspectRatio="xMidYMid meet"/>}
 {r.boxes.map((b,i)=><g className="frame" fill="#112f2b" key={i} {...(edit?{role:'button',tabIndex:0,'aria-label':`${i+1}: ${b.w} × ${b.h} ${p.walls}`,onClick:()=>edit(i),onKeyDown:(e:React.KeyboardEvent)=>{if(['Enter',' '].includes(e.key)){e.preventDefault();edit(i)}}}:{})}><Print b={b} i={i}/>{done&&<g transform={`translate(${b.x+b.w/2} ${b.y+b.h/2})`}><circle r={size*.82}/><text fill="white" fontSize={size} fontFamily="sans-serif" textAnchor="middle" y={size*.35}>{i+1}</text></g>}</g>)}
 </svg>
}
type Layout=ReturnType<typeof arrange>

function fitMessage(p:Project,r:Layout,problem?:string){
 if(problem==='gap'||p.gap<0||!Number.isFinite(p.gap))return 'Enter a gap from 0 to 100,000.'
 if(problem||r.invalid)return 'Enter wall and frame dimensions above 0 and up to 100,000.'
 const messages:string[]=[]
 if(r.overlap)messages.push('Frames overlap. Move them apart or increase the gap.')
 if(r.outside){
  const edges={left:r.left,right:r.right,top:r.upper,bottom:r.bottom}
  const excess=Object.entries(edges).filter(([,space])=>space<0).map(([edge,space])=>`${edge} by ${round(-space)} ${p.walls}`)
  messages.push(`Beyond the wall: ${excess.join(', ')}.`)
  const width=round(r.span-p.ww),height=round(r.height-p.wh)
  if(width>0)messages.push(`Layout is ${width} ${p.walls} wider than the wall.`)
  if(height>0)messages.push(`Layout is ${height} ${p.walls} taller than the wall.`)
  if(width<=0&&height<=0&&!r.overlap){
   const moves=[['right',r.left],['left',r.right],['down',r.upper],['up',r.bottom]] as const
   messages.push(`Move all frames ${moves.filter(([,space])=>space<0).map(([dir,space])=>`${dir} ${round(-space)} ${p.walls}`).join(' and ')}.`)
  }
 }
 return messages.join(' ')
}

function PrintPlan({wall:{ww,wh,walls},layout}:{wall:Project;layout?:Layout}){
 if(!layout)return <div className="wallPrint">Generate a valid layout before printing.</div>
 return <div className="wallPrint">
  <strong>Wall: {ww} × {wh} {walls} (width × height)</strong>
  <p>From the wall’s top-left corner, measure right (X) and down (Y) to each frame’s top-left corner. Units: {walls==='in'?'inches':'centimeters'}.</p>
  <p>These are frame edges, not drill points. Check your hanging hardware before drilling.</p>
  <svg viewBox={`0 0 ${ww} ${wh}`} xmlns="http://www.w3.org/2000/svg">
   <rect width={ww} height={wh} fill="none" stroke="black" vectorEffect="non-scaling-stroke"/>
   {layout.boxes.map(({x,y,w,h},i)=><g key={i}>
    <rect x={x} y={y} width={w} height={h} fill="none" stroke="black" vectorEffect="non-scaling-stroke"/>
    <text x={x+w/2} y={y+h/2} textAnchor="middle" dominantBaseline="central" fontSize={Math.min(w/2,h/2,Math.max(ww,wh)/25)}>{i+1}</text>
   </g>)}
  </svg>
  <table><thead><tr>{['Frame','X (left)','Y (top)','Outer width','Outer height'].map(label=><th key={label}>{label}</th>)}</tr></thead>
   <tbody>{layout.boxes.map(({x,y,w,h},i)=><tr key={i}><th scope="row">{i+1}</th><td>{x}</td><td>{y}</td><td>{w}</td><td>{h}</td></tr>)}</tbody>
  </table>
 </div>
}

export default function Planner({u}:{u:UiStrings}){
 useEffect(()=>{
   let opened: HTMLDetailsElement[]=[]
   const show=()=>{for(const d of document.querySelectorAll<HTMLDetailsElement>('details.coords:not([open])')){d.open=true;opened.push(d)}}
   const restore=()=>{opened.forEach(d=>d.open=false);opened=[]}
   window.addEventListener('beforeprint',show);window.addEventListener('afterprint',restore)
   return ()=>{window.removeEventListener('beforeprint',show);window.removeEventListener('afterprint',restore)}
 },[])

 const [p,set]=useState(initial),[pinned,pin]=useState<Project>(),[index,select]=useState<number>(),[photo,image]=useState(''),[msg,say]=useState(''),[group,together]=useState(false),[ran,run]=useState(false)
 const [emptyOffset,clearOffset]=useState<string>()
 const next=useRef(100),[ids,identify]=useState(initial.frames.map((_,i)=>i))
 const [pending,hold]=useState<Record<string,string>>({})
 const [batch,batchSet]=useState(['','','1']),[batchError,warn]=useState('')
 const list=useRef<HTMLDivElement>(null)
 function replaceProject(v:Project){
  set(v);identify(v.frames.map(()=>next.current++));hold({});batchSet(['','','1']);warn('');clearOffset(undefined)
  if(list.current)list.current.scrollTop=0
 }
 const [original,remember]=useState<{p:Project;photo:string;ran:boolean;ids:number[];pending:Record<string,string>}>()
 function load(v:Project){replaceProject(v);image('');select(undefined);say('');run(true);remember(undefined);location.hash='planner';document.getElementById('planner')?.scrollIntoView()}
 function backup(v:Project){try{download(new Blob([JSON.stringify(readProject(JSON.stringify(v)))],{type:'application/json'}),'wall.json')}catch{say(u.invalid)}}
 const area=useRef<HTMLDivElement>(null),file=useRef<HTMLInputElement>(null),draft=useRef<HTMLInputElement>(null)
 const problem=Object.keys(pending)[0]
 const r=arrange(p),done=ran&&r.ok&&!problem,f=index===undefined?undefined:p.frames[index],unit=p.walls
 function update(part:Partial<Project>){set({...p,...part});say('')}
 function change(k:keyof Frame,value:number|boolean){if(group&&(k==='dx'||k==='dy')){if(!Number.isFinite(value)){clearOffset(k);return}clearOffset(undefined);if(!f||!Number.isFinite(f[k]))return;}update({frames:p.frames.map((a,i)=>i===index?{...a,[k]:value}:group&&f&&(k==='dx'||k==='dy')?{...a,[k]:round(a[k]+Number(value)-f[k])}:a)})}
 function remove(i:number){
  update({frames:p.frames.filter((_,j)=>j!==i)})
  identify(ids.filter((_,j)=>j!==i))
  hold(Object.fromEntries(Object.entries(pending).filter(([k])=>!k.startsWith(ids[i]+':'))))
  if(index!==undefined)select(i===index?undefined:index>i?index-1:index)
  warn('')
 }
 function insert(frame:Frame,count:number,at=p.frames.length){
  const frames=p.frames.slice(),keys=ids.slice()
  frames.splice(at,0,...Array.from({length:count},()=>({...frame})))
  keys.splice(at,0,...Array.from({length:count},()=>next.current++))
  identify(keys);update({frames});warn('')
  if(index!==undefined&&index>=at)select(index+count)
  requestAnimationFrame(()=>list.current?.querySelectorAll('input')[at*2]?.focus())
 }
 function addBatch(){
  const [w,h,count]=batch.map(Number)
  if(![w,h].every(n=>n>0&&n<=100000))return warn('Enter positive outside dimensions up to 100,000.')
  if(!Number.isInteger(count)||count<1||count>60-ids.length)return warn(`Enter a whole quantity from 1 to ${60-ids.length}.`)
  insert({...framesFor('triptych',unit)[0],w,h},count)
 }
 function dimension(k:'ww'|'wh'|'gap'|'w'|'h',label:string,i?:number,advanced=false){
  const key=i===undefined?k:`${ids[i]}:${k}`
  const v=k==='w'||k==='h'?p.frames[i!][k]:p[k]
  const main=i===undefined||advanced
  return <input aria-label={label} name={main?k:undefined} data-tool-input={main?k:undefined} data-measure={key} type="number" step="any" inputMode="decimal" aria-invalid={key in pending} value={pending[key]??v} onChange={e=>{
   const n=e.target.valueAsNumber,rest={...pending}
   if(!(n<=100000&&(k==='gap'?n>=0:n>0))){hold({...rest,[key]:e.target.value});return}
   delete rest[key];hold(rest)
   if(i===undefined)update({[k]:n})
   else update({frames:p.frames.map((a,j)=>i===j?{...a,[k]:n}:a)})
  }}/>}
 function locate(){
  requestAnimationFrame(()=>{
   const target=problem?document.querySelector<HTMLInputElement>(`[data-measure="${problem}"]`):r.ok?area.current:area.current?.querySelector<HTMLElement>('[data-tool-error]')
   target?.focus({preventScroll:true});target?.scrollIntoView({block:r.ok&&!problem?'start':'center'})
  })
 }
 function num(k:'ww'|'wh'|'gap'|'opacity'|'pscale'|'px'|'py'|'w'|'h'|'dx'|'dy'|'drop'|'spread'){
 if(k==='w'||k==='h')return <label>{u[k]}{dimension(k,u[k],index,true)}</label>
 const wall=k in p,v=wall?p[k as keyof Project]:f?.[k as keyof Frame]
 return <label key={k}>{u[k]}<input type="number" step="any" name={k} data-tool-input={k} onBlur={()=>clearOffset(undefined)} value={emptyOffset!==k&&typeof v==='number'&&isFinite(v)?v:''} onChange={e=>wall?update({[k]:e.target.valueAsNumber}):change(k as keyof Frame,e.target.valueAsNumber)}/></label>}
 function edit(i:number){select(i);requestAnimationFrame(()=>document.querySelector<HTMLInputElement>('input[name=w]')?.focus())}
 async function exportWall(png:boolean){try{
 const svg=area.current!.querySelector('svg')!.cloneNode(true) as SVGSVGElement
 if(!png||!photo||!confirm('Include your room photo in this PNG? Cancel exports the layout only.'))svg.querySelectorAll('image').forEach(n=>n.remove())
 svg.querySelectorAll('g').forEach(g=>{g.removeAttribute('role');g.removeAttribute('tabindex')})
 const blob=new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'})
 if(!png)return download(blob,'wall.svg')
 const img=new Image();img.src=URL.createObjectURL(blob);try{await img.decode()}finally{URL.revokeObjectURL(img.src)}
 const c=document.createElement('canvas');c.width=Math.min(2400,Math.round(2400*p.ww/p.wh));c.height=Math.round(c.width*p.wh/p.ww);c.getContext('2d')!.drawImage(img,0,0,c.width,c.height);c.toBlob(b=>b?download(b,'wall.png'):say(u.badExport))
 }catch{say(u.badExport)}}
 function loadPhoto(a?:File){if(!a)return;const reader=new FileReader();reader.onerror=()=>say(u.badFile);reader.onload=async()=>{try{if(!['image/png','image/jpeg','image/webp'].includes(a.type))throw Error();const img=new Image();img.src=String(reader.result);await img.decode();image(img.src);say('')}catch{say(u.badFile)}};reader.readAsDataURL(a)}
 const m=(n:number)=>`${round(n)} ${unit}`
 return <><div className="planner" data-capability="wall-plan" data-operation="tool-spec" data-tool="wall-plan" data-tool-id="wall-plan" data-error={ran&&!done?'fit':undefined} data-state={ran?done?'success':'error':'idle'}>
 <div className="controls">
 <div className="steps">
 <div className="stepLine"><strong>1 · Usable wall</strong><small>Example defaults</small></div>
 <div className="wallFields"><label>{u.walls}<select data-tool-input="walls" value={unit} onChange={e=>{if(problem)return locate();update(convert(p,e.target.value as Project['walls']));batchSet(batch.map((v,i)=>i===2||!v?v:String(round(Number(v)*(unit==='in'?2.54:1/2.54)))))}}>{(['in','cm'] as const).map(k=><option key={k} value={k}>{k}</option>)}</select></label>
 <label>Width{dimension('ww',u.ww)}</label><label>Height{dimension('wh',u.wh)}</label></div>
 <div className="stepLine"><strong>2 · Outer W × H ({unit})</strong><small>{ids.length}/60</small></div>
 <div className="frameList" ref={list}>{p.frames.map((frame,i)=><div className="sizeLine" key={ids[i]}>
 <span>{i+1}</span>{dimension('w',`Frame ${i+1} width`,i)}×{dimension('h',`Frame ${i+1} height`,i)}
 <button aria-label={`Copy frame ${i+1}`} disabled={ids.length>=60||`${ids[i]}:w` in pending||`${ids[i]}:h` in pending} onClick={()=>insert(frame,1,i+1)}>Copy</button>
 <button aria-label={`Remove frame ${i+1}`} disabled={ids.length===1} onClick={()=>remove(i)}>−</button></div>)}</div>
 <details className="batch"><summary>Add by size &amp; quantity</summary>
 {ids.length===60?<small>60 frames maximum. Remove one to add another.</small>:<><div className="wallFields">{['Width','Height','Qty'].map((name,i)=><label key={name}>{name}<input type="number" step={i===2?1:'any'} inputMode={i===2?'numeric':'decimal'} value={batch[i]} onChange={e=>{warn('');batchSet(batch.map((v,j)=>i===j?e.target.value:v))}}/></label>)}</div>
 <button onClick={addBatch}>Add frames ({unit})</button>{batchError&&<p role="alert">{batchError}</p>}</>}</details>
 <div className="pair">
 <label>3 · {u.template}<select data-tool-input="template" value={p.template} onChange={e=>{select(undefined);update({template:e.target.value})}}>{(['triptych','grid','mixed','stairs'] as const).map(k=><option key={k} value={k}>{u[k]}</option>)}</select></label>
 <label>Gap ({unit}){dimension('gap',u.gap)}</label></div>
 {problem&&<small role="alert">{problem.includes(':')?`Frame ${ids.indexOf(problem.split(':').map(Number)[0])+1} ${problem.endsWith('w')?'width':'height'}`:u[problem as 'ww'|'wh'|'gap']}: enter {problem==='gap'?'0 or more':'a positive number'} up to 100,000. Preview keeps the last valid value.</small>}
 </div>
 <button className="ss-primary" data-jtbd-action="wall-plan" data-tool-run="wall-plan" data-run="wall-plan" onClick={()=>{
  if(mayReport()) track('task_start',{tool:'wall-plan'})
  run(true)
  locate()
  if(r.ok&&!problem) plannerSuccess('layout_generated')
  if(mayReport()) track(r.ok&&!problem?'task_complete':'task_error',{tool:'wall-plan'})
 }}>{u.plan}</button>
 <details className="guide"><summary>3-step guide</summary><ol><li>Choose inches or centimeters. Measure only the clear wall area.</li><li>Enter each frame’s outside width and height. Scroll the numbered list for more frames or add matching sizes by quantity.</li><li>Choose a template and edge gap. Plan your wall to check fit and download the layout.</li></ol></details>
 {f&&<fieldset><legend>{u.edit} {index!+1}</legend><div className="pair">{num('w')}{num('h')}{num('dx')}{num('dy')}</div><label><input type="checkbox" checked={group} onChange={e=>together(e.target.checked)}/>{u.all}</label><div className="actions">{p.frames.length>1&&<button onClick={()=>{remove(index!)}}>{u.remove}</button>}<button onClick={()=>select(undefined)}>{u.close}</button></div></fieldset>}
 </div>
 <div className="preview" tabIndex={-1} ref={area}><div className="actions"><strong>{done?u.result:u.example}</strong><button disabled={p.frames.length>=60} onClick={()=>{insert(framesFor('triptych',unit)[0],1);edit(p.frames.length)}}>{u.add}</button></div>
 <Drawing p={p} photo={photo} done={done} edit={edit}/>
 {!ran?<span>{u.hint}</span>:<div data-tool-output="wall-plan" role="status" data-state={done?'success':'error'}>{done&&<strong>{u.span}: {m(r.span)} · {u.left}: {m(r.left)} · {u.right}: {m(r.right)}</strong>}
 {!done?<p role="alert" tabIndex={-1} data-tool-error="wall-plan">{!problem&&!r.invalid&&<strong>{u.span}: {m(r.span)}. </strong>}{fitMessage(p,r,problem)}</p>:<><div className="actions"><button onClick={()=>exportWall(false)}>{u.svg}</button><button onClick={()=>exportWall(true)}>{u.png}</button><button onClick={()=>window.print()}>{u.print}</button><button onClick={()=>pin(pinned?undefined:p)}>{pinned?u.clear:u.compare}</button></div><details className="coords"><summary>{u.origin}</summary><div className="ss-scroll"><table><thead><tr>{[u.frame,u.left,u.top,u.w,u.h].map(a=><th key={a}>{a}</th>)}</tr></thead><tbody>{r.boxes.map((b,i)=><tr key={i}><th>{i+1}</th>{[b.x,b.y,b.w,b.h].map((n,j)=><td key={j}>{m(n)}</td>)}</tr>)}</tbody></table></div></details><a href="/contact/">Share feedback on this plan</a></>}
 </div>}
 <div className="sample"><button data-shipsite-example onClick={()=>{if(!original)remember({p,photo,ran,ids,pending});replaceProject({...initial,wallname:u.sofa,ww:84,wh:48,template:'mixed',frames:framesFor('mixed','in')});select(undefined);image('');say('');run(true);requestAnimationFrame(()=>{area.current?.focus({preventScroll:true});area.current?.scrollIntoView({block:'start'})})}}>{u.tryMixed}</button> <small data-shipsite-example-credit>{u.creditMixed}</small>{original&&<button onClick={()=>{replaceProject(original.p);identify(original.ids);hold(original.pending);image(original.photo);run(original.ran);select(undefined);remember(undefined);say('')}}>Return to my draft</button>}</div>
 {pinned&&<figure><figcaption>{u.before}: {arrange(pinned).span} {pinned.walls}</figcaption><Drawing p={pinned} done/></figure>}
 </div>
 <details className="options"><summary>{u.more}</summary>
 <div className="actions"><button onClick={()=>{replaceProject(initial);select(undefined);image('');say('');run(false)}}>{u.reset}</button><button onClick={()=>backup(p)}>{u.save}</button></div>
 <label>{u.wallname}<input data-tool-input="wallname" value={p.wallname} onChange={e=>update({wallname:e.target.value})}/></label>
 <input type="file" hidden ref={draft} accept=".json" onChange={async e=>{const a=e.target.files?.[0];e.target.value='';if(a)try{replaceProject(readProject(await a.text()));image('');select(undefined);run(true);say('')}catch{say(u.badFile)}}}/><button onClick={()=>draft.current?.click()}>{u.open}</button>
 <div className="photo" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();loadPhoto(e.dataTransfer.files[0])}}><input type="file" hidden ref={file} data-tool-input="wallphoto" accept="image/jpeg,image/png,image/webp" onChange={e=>{loadPhoto(e.target.files?.[0]);e.target.value=''}}/><button onClick={()=>file.current?.click()}>{photo?u.change:u.choose}</button> {u.photoHint}{photo&&<button onClick={()=>image('')}>{u.removePhoto}</button>}</div><div className="pair">{num('opacity')}{num('pscale')}{num('px')}{num('py')}</div></details>
 {msg&&<p role="alert">{msg}</p>}
 </div><PrintPlan wall={p} layout={done?r:undefined}/><Library u={u} p={p} load={load} download={backup}/><WallTools load={load}/></>
}
