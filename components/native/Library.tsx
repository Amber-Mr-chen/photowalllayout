'use client'
import {useState,useEffect} from 'react'
import {listSnapshots,deleteSnapshot,saveSnapshot,type Snapshot} from '@/lib/device-projects'
import {arrange,readProject,type Project} from '@/lib/wall'

export function SaveWall({p}:{p:Project}){
 const [status,note]=useState('')
 useEffect(()=>note(''),[p])
 return <><button onClick={()=>{
 if(!p.wallname.trim())return note('Name your wall first.')
 try{saveSnapshot({...p,wallname:p.wallname.trim()});note('Version saved on this device.')}catch{note('Not saved. Check numeric fields and browser storage space or download a project file instead.')}
 }}>Save version on this device</button><span role="status">{status}</span><a href="/#projects">My Projects</a></>
}
export default function Library({edit}:{edit:(p:Project)=>void}){
 const [items,set]=useState<Snapshot[]>([]),[status,note]=useState(''),[error,warn]=useState('')
 function refresh(){try{const data=listSnapshots();set(data.items);warn(data.unreadable?'Some versions could not be read.':'')}catch{warn('Browser storage unavailable. Use project files in the planner instead.')}}
 useEffect(()=>{refresh();window.addEventListener('storage',refresh);return ()=>window.removeEventListener('storage',refresh)},[])
 return <div className="ss-container"><h1>My Projects</h1><div className="preview"><h2>On this device</h2>
 <p>Each save keeps a separate version in this browser. Clearing site data removes them. Back up each version you need. Photos stay out of saved projects and backups.</p>
 <div className="actions"><a className="ss-primary" href="/#planner">Return to planner</a><label className="ss-file ss-primary">Import a project backup<input style={{inset:0,margin:0,minHeight:0,height:'100%',padding:0,cursor:'pointer'}} type="file" accept=".json" onChange={async e=>{
 const file=e.target.files?.[0];e.target.value='';if(!file)return
 let p:Project
 try{p=readProject(await file.text())}catch{return note('Choose a valid FrameMap JSON project file.')}
 try{saveSnapshot({...p,wallname:p.wallname.trim()||file.name});refresh();note('Backup added as a new version.')}catch{note('Import failed. Check browser storage permissions and space.')}
 }}/></label></div><p role="status">{status}</p>{error&&<p role="alert">{error}</p>}
 {!error&&!items.length&&<p>No versions yet. Name a wall in the planner and save it here.</p>}
 {items.map(({id,saved,project:p})=> <article className="photo" key={id}><h3>{p.wallname}</h3><p>{new Date(saved).toLocaleString()} · {p.ww} × {p.wh} {p.walls} · {p.frames.length} frames · {arrange(p).ok?'Layout fits':'Check layout'}</p><div className="actions">
 <button onClick={()=>edit(p)}>Continue editing</button><a download={`${p.wallname}.json`} href={'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(p))}>Export backup</a>
 <button onClick={()=>{if(confirm(`Delete this version of ${p.wallname} from this browser?`))try{deleteSnapshot(id);refresh();note('Version deleted.')}catch{note('Could not delete. Check browser storage.')}}}>Delete</button></div></article>)}
 <p>Google sign-in, cloud saves, cross-device recovery, orders and purchased guide recovery aren’t available yet. To move a wall, export its backup and import it on the other device.</p></div></div>
}
