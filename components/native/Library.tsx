import {useAccount} from "@/components/AccountArea"
import type {UiStrings} from "@/lib/ui-strings"
import {useEffect,useState} from 'react'
import {Project,readProject} from '@/lib/wall'
import {versions,saveVersion,Version} from '@/lib/device-projects'
export default function Library({p,load,download,u}:{u:UiStrings;p:Project;load:(v:Project)=>void;download:(v:Project)=>void}){
 const account=useAccount()
 const [name,setName]=useState(''),[rows,setRows]=useState<Version[]>([]),[msg,status]=useState(''),[warning,warn]=useState('')
 function refresh(){try{const {list,damaged}=versions();setRows(list);warn(damaged?'Some versions are unreadable. Import a JSON backup to recover them.':'')}catch{warn('Browser storage unavailable. Use a JSON backup.')}}
 useEffect(()=>{refresh();window.addEventListener('storage',refresh);return()=>window.removeEventListener('storage',refresh)},[])
 useEffect(()=>setName(p.wallname),[p.wallname])
 function store(project:Project){try{saveVersion(project);refresh();status('Version saved on this device.')}catch{status('Not saved. Check dimensions and browser storage, then try again.')}}
 return <section id="projects"><h2>My Projects</h2><p>Versions stay in this browser without room photos. Export JSON before clearing browser data.</p>
 <label>Project name<input maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label>
 <button className="ss-primary" onClick={()=>name.trim()?store({...p,wallname:name.trim()}):status('Enter a project name.')}>Save version</button>
 <label htmlFor="version-import">Import JSON backup</label><input id="version-import" type="file" accept="application/json,.json" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;try{const v=readProject(await f.text());store({...v,wallname:v.wallname.trim()||f.name})}catch{status('Invalid project. Choose a FrameMap JSON backup. Your draft is unchanged.')}}}/>
 <p role="status">{msg} {warning}</p>
 {rows.map(({key,project:v,date})=><article key={key}><h3>{v.wallname||'Untitled wall'}</h3><p>{date?new Date(date).toLocaleString():''} · {v.frames.length} frames · {v.ww} × {v.wh} {v.walls}</p>
 <button onClick={()=>{if(confirm('Replace the current draft with this version?'))load(v)}}>Continue editing</button>
 <button onClick={()=>download(v)}>Export JSON</button>
 <button onClick={()=>{if(confirm(`Delete this version of ${v.wallname}?`))try{localStorage.removeItem(key);refresh();status('Version deleted.')}catch{status('Could not delete. Check storage permissions.')}}}>Delete</button></article>)}
 {process.env.NEXT_PUBLIC_BUILD_ENV==='preview' && account.status==="signed-in" && <Private key={account.user.email} u={u} p={{...p,wallname:name.trim()}} load={load}/>}
 </section>
}
type Entry={id:string;saved:number;project:Project}
function Private({p,u,load}:{p:Project;u:UiStrings;load:(v:Project)=>void}){
 const [rows,list]=useState<Entry[]>([]),[busy,set]=useState(false),[msg,say]=useState('')
 async function update(method='GET',id=''){
  set(true);say('')
  try{
   if(method!=='GET'){
    const res=await fetch('/api/projects'+(id?'?id='+encodeURIComponent(id):''),{method,headers:{'Content-Type':'application/json'},body:id?undefined:JSON.stringify(readProject(JSON.stringify(p)))})
    if(res.status===400){say(u.cloudInvalid);return}
    if(!res.ok)throw Error()
    say(id?u.cloudDeleted:u.cloudSaved)
   }
   const res=await fetch('/api/projects',{cache:'no-store'})
   if(!res.ok)throw Error()
   list((await res.json()).projects)
  }catch{say(u.cloudError)}finally{set(false)}
 }
 useEffect(()=>{void update()},[])
 return <><h3>{u.cloudTitle}</h3><p>{u.cloudNote}</p>
 <button disabled={busy} onClick={()=>p.wallname?update('POST'):say(u.cloudInvalid)}>{u.cloudSave}</button>
 <button disabled={busy} onClick={()=>update()}>{u.cloudRefresh}</button><p role="status">{msg}</p>
 {rows.map(({id,saved,project:v})=><article key={id}><h4>{v.wallname}</h4><p>{new Date(saved).toLocaleString()} — {v.ww} × {v.wh} {v.walls}</p>
 <button onClick={()=>load(v)}>{u.cloudOpen}</button>
 <button disabled={busy} onClick={()=>confirm(u.cloudAsk)&&update('DELETE',id)}>{u.cloudDelete}</button></article>)}</>
}
