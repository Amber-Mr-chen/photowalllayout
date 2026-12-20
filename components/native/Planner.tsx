'use client'
import Library,{SaveWall} from './Library'
import WallTools from './WallTools'
import {useEffect,useRef,useState} from 'react'
import {initial,arrange,convert,framesFor,readProject,round,type Project,type Frame} from '@/lib/wall'
import type {UiStrings} from '@/lib/ui-strings'
import {track,mayReport} from '@/lib/shipsite-events'
import {Print} from './Prints'

function download(blob:Blob,name:string){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();if(mayReport())track("export",{format:name.slice(5)});setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
function Drawing({p,photo='',done=false,edit}:{p:Project;photo?:string;done?:boolean;edit?:(i:number)=>void}){
 const r=arrange(p),size=Math.min(p.ww,p.wh)/24
 if(r.invalid)return null
 return <svg className="wall" xmlns="http://www.w3.org/2000/svg" role="group" viewBox={`0 0 ${p.ww} ${p.wh}`} width="1200" height={1200*p.wh/p.ww}>
 <rect width={p.ww} height={p.wh} fill="#86cac0"/>
 {photo&&<image href={photo} opacity={p.opacity/100} x={p.px} y={p.py} width={p.ww*p.pscale/100} height={p.wh*p.pscale/100} preserveAspectRatio="xMidYMid meet"/>}
 {r.boxes.map((b,i)=><g className="frame" fill="#112f2b" key={i} {...(edit?{role:'button',tabIndex:0,'aria-label':`${i+1}: ${b.w} × ${b.h} ${p.walls}`,onClick:()=>edit(i),onKeyDown:(e:React.KeyboardEvent)=>{if(['Enter',' '].includes(e.key)){e.preventDefault();edit(i)}}}:{})}><Print b={b} i={i}/>{done&&<g transform={`translate(${b.x+b.w/2} ${b.y+b.h/2})`}><circle r={size*.82}/><text fill="white" fontSize={size} fontFamily="sans-serif" textAnchor="middle" y={size*.35}>{i+1}</text></g>}</g>)}
 </svg>
}
export default function Planner({u,heading,intro,children}:{u:UiStrings;heading?:React.ReactNode;intro?:React.ReactNode;children?:React.ReactNode}){
 const [p,set]=useState(initial),[pinned,pin]=useState<Project>(),[index,select]=useState<number>(),[photo,image]=useState(''),[msg,say]=useState(''),[group,together]=useState(false),[ran,run]=useState(false)
 const [view,show]=useState('')
 useEffect(()=>{function sync(){
   show(location.hash)
   if(['#projects','#tools','#planner'].includes(location.hash))window.scrollTo(0,0)
  }
  function close(e:MouseEvent){if(e.target instanceof Element)e.target.closest('.ss-header-menu a')?.closest('details')?.removeAttribute('open')}
  sync();window.addEventListener('hashchange',sync);document.addEventListener('click',close)
  return ()=>{window.removeEventListener('hashchange',sync);document.removeEventListener('click',close)}},[])
 function restoreWall(next:Project){set(next);pin(undefined);select(undefined);image('');together(false);say('');run(true);location.hash='planner'}
 const area=useRef<HTMLDivElement>(null),file=useRef<HTMLInputElement>(null),draft=useRef<HTMLInputElement>(null)
 useEffect(()=>{
 const table=area.current?.querySelector('details');let wasOpen=false
 function before(){if(table){wasOpen=table.open;table.open=true}}
 function after(){if(table)table.open=wasOpen}
 window.addEventListener('beforeprint',before);window.addEventListener('afterprint',after)
 return ()=>{window.removeEventListener('beforeprint',before);window.removeEventListener('afterprint',after)}
 })
 const r=arrange(p),done=ran&&r.ok,f=index===undefined?undefined:p.frames[index],unit=p.walls
 function update(part:Partial<Project>){set({...p,...part});say('')}
 function change(k:keyof Frame,value:number|boolean){update({frames:p.frames.map((a,i)=>i===index?{...a,[k]:value}:group&&f&&(k==='dx'||k==='dy')?{...a,[k]:round(a[k]+Number(value)-f[k])}:a)})}
 function num(k:'ww'|'wh'|'gap'|'opacity'|'pscale'|'px'|'py'|'w'|'h'|'dx'|'dy'|'drop'|'spread'){
 const wall=k in p,v=wall?p[k as keyof Project]:f?.[k as keyof Frame]
 return <label key={k}>{u[k]}<input type="number" step="any" name={k} data-tool-input={k} value={typeof v==='number'&&isFinite(v)?v:''} onChange={e=>wall?update({[k]:e.target.valueAsNumber}):change(k as keyof Frame,e.target.valueAsNumber)}/></label>}
 function edit(i:number){select(i);requestAnimationFrame(()=>document.querySelector<HTMLInputElement>('input[name=w]')?.focus())}
 async function exportWall(png:boolean){try{
 const svg=area.current!.querySelector('svg')!.cloneNode(true) as SVGSVGElement
 svg.querySelectorAll('g').forEach(g=>{g.removeAttribute('role');g.removeAttribute('tabindex')})
 const blob=new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'})
 if(!png)return download(blob,'wall.svg')
 const img=new Image();img.src=URL.createObjectURL(blob);try{await img.decode()}finally{URL.revokeObjectURL(img.src)}
 const c=document.createElement('canvas');c.width=Math.min(2400,Math.round(2400*p.ww/p.wh));c.height=Math.round(c.width*p.wh/p.ww);c.getContext('2d')!.drawImage(img,0,0,c.width,c.height);c.toBlob(b=>b?download(b,'wall.png'):say(u.badExport))
 }catch{say(u.badExport)}}
 function loadPhoto(a?:File){if(!a)return;const reader=new FileReader();reader.onerror=()=>say(u.badFile);reader.onload=async()=>{try{if(!['image/png','image/jpeg','image/webp'].includes(a.type))throw Error();const img=new Image();img.src=String(reader.result);await img.decode();image(img.src);say('')}catch{say(u.badFile)}};reader.readAsDataURL(a)}
 const m=(n:number)=>`${round(n)} ${unit}`
 if(view==='#projects')return <section id="projects"><Library edit={restoreWall}/></section>
 if(view==='#tools')return <section id="tools"><WallTools edit={restoreWall}/></section>
 const workbench=<div className="planner" data-capability="wall-plan" data-operation="tool-spec" data-tool="wall-plan" data-tool-id="wall-plan" data-error={ran&&!done?'fit':undefined} data-state={ran?done?'success':'error':'idle'}>
 <div className="controls">
 <div className="pair"><label>{u.walls}<select data-tool-input="walls" value={unit} onChange={e=>update(convert(p,e.target.value as Project['walls']))}>{(['in','cm'] as const).map(k=><option key={k} value={k}>{u[k]}</option>)}</select></label>
 {num('ww')}{num('wh')}{num('gap')}</div>
 <label>{u.template}<select data-tool-input="template" value={p.template} onChange={e=>{select(undefined);update({template:e.target.value,frames:framesFor(e.target.value,unit)})}}>{(['triptych','grid','mixed','stairs'] as const).map(k=><option key={k} value={k}>{u[k]}</option>)}</select></label>
 <button className="ss-primary" data-jtbd-action="wall-plan" data-tool-run="wall-plan" data-run="wall-plan" onClick={()=>{
  if(mayReport()) track('task_start',{tool:'wall-plan'})
  run(true)
  if(mayReport()) track(r.ok?'task_complete':'task_error',{tool:'wall-plan'})
 }}>{u.plan}</button>
 <div className="sample"><button data-shipsite-example onClick={()=>{set({...initial,wallname:u.sofa,ww:84,wh:48,template:'mixed',frames:framesFor('mixed','in')});select(undefined);image('');say('');run(false)}}>{u.tryMixed}</button> <small data-shipsite-example-credit>{u.creditMixed}</small></div>
 {f&&<fieldset><legend>{u.edit} {index!+1}</legend><div className="pair">{num('w')}{num('h')}{num('dx')}{num('dy')}</div><label><input type="checkbox" checked={group} onChange={e=>together(e.target.checked)}/>{u.all}</label><div className="actions">{p.frames.length>1&&<button onClick={()=>{update({frames:p.frames.filter((_,i)=>i!==index)});select(undefined)}}>{u.remove}</button>}<button onClick={()=>select(undefined)}>{u.close}</button></div></fieldset>}
 </div>
 <div className="preview" ref={area}><div className="actions"><strong>{done?u.result:u.example}</strong><button disabled={p.frames.length>=60} onClick={()=>{update({frames:[...p.frames,framesFor('triptych',unit)[0]]});edit(p.frames.length)}}>{u.add}</button></div>
 <Drawing p={p} photo={photo} done={done} edit={edit}/>
 {!ran?<span>{u.hint}</span>:<div data-tool-output="wall-plan" role="status" data-state={done?'success':'error'}>{done&&<strong>{u.span}: {m(r.span)} · {u.left}: {m(r.left)} · {u.right}: {m(r.right)}</strong>}
 {!done?<p role="alert" data-tool-error="wall-plan">{!r.invalid&&<strong>{u.span}: {m(r.span)}. </strong>}{r.invalid?u.invalid:r.overlap?u.overlap:u.outside}</p>:<><div className="actions"><button onClick={()=>exportWall(false)}>{u.svg}</button><button onClick={()=>exportWall(true)}>{u.png}</button><button onClick={()=>window.print()}>{u.print}</button><button onClick={()=>pin(pinned?undefined:p)}>{pinned?u.clear:u.compare}</button></div><details className="coords"><summary>{u.origin}</summary><div className="ss-scroll"><table><thead><tr>{[u.frame,u.left,u.top,u.w,u.h].map(a=><th key={a}>{a}</th>)}</tr></thead><tbody>{r.boxes.map((b,i)=><tr key={i}><th>{i+1}</th>{[b.x,b.y,b.w,b.h].map((n,j)=><td key={j}>{m(n)}</td>)}</tr>)}</tbody></table></div></details></>}
 </div>}
 {pinned&&<figure><figcaption>{u.before}: {arrange(pinned).span} {pinned.walls}</figcaption><Drawing p={pinned} done/></figure>}
 </div>
 <div className="options">
 <label>{u.wallname}<input data-tool-input="wallname" value={p.wallname} onChange={e=>update({wallname:e.target.value})}/></label>
 <div className="actions"><SaveWall p={p}/></div>
 <small>Each save creates a new version without the photo.</small></div>
 <details className="options"><summary>{u.more}</summary>
 <div className="actions"><button onClick={()=>{set(initial);select(undefined);image('');say('');run(false)}}>{u.reset}</button><button onClick={()=>download(new Blob([JSON.stringify(p)],{type:'application/json'}),'wall.json')}>{u.save}</button></div>

 <input type="file" hidden ref={draft} accept=".json" onChange={async e=>{const a=e.target.files?.[0];e.target.value='';if(a)try{set(readProject(await a.text()));image('');select(undefined);run(true);say('')}catch{say(u.badFile)}}}/><button onClick={()=>draft.current?.click()}>{u.open}</button>
 <div className="photo" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();loadPhoto(e.dataTransfer.files[0])}}><input type="file" hidden ref={file} data-tool-input="wallphoto" accept="image/jpeg,image/png,image/webp" onChange={e=>{loadPhoto(e.target.files?.[0]);e.target.value=''}}/><button onClick={()=>file.current?.click()}>{photo?u.change:u.choose}</button> {u.photoHint}{photo&&<button onClick={()=>image('')}>{u.removePhoto}</button>}</div><div className="pair">{num('opacity')}{num('pscale')}{num('px')}{num('py')}</div></details>
 {msg&&<p role="alert">{msg}</p>}
 </div>
 return heading ? <><div className="ss-container"><h1>{heading}</h1><div id="planner">{workbench}</div><p className="intro">{intro}</p></div>{children}</> : workbench
}
