import {readProject, type Project} from './wall'

const prefix = 'framemap:snapshot:'
export type Snapshot = {id:string; saved:number; project:Project}
export function loadSnapshot(id:string):Snapshot {
  const raw=localStorage.getItem(prefix+id)
  if(!raw) throw Error('Missing snapshot')
  const {saved,project}=JSON.parse(raw)
  if(typeof saved!=='number'||!Number.isFinite(new Date(saved).getTime())) throw Error('Invalid date')
  return {id,saved,project:readProject(JSON.stringify(project))}
}
export function saveSnapshot(project:Project){
  const id=crypto.randomUUID()
  const saved=Date.now()
  const checked=readProject(JSON.stringify(project))
  localStorage.setItem(prefix+id,JSON.stringify({saved,project:checked}))
  return {id,saved,project:checked}
}
export function listSnapshots(){
  const items:Snapshot[]=[]
  let unreadable=false
  for(let i=0;i<localStorage.length;i++){
    const k=localStorage.key(i)
    if(k?.startsWith(prefix)){
      try {items.push(loadSnapshot(k.slice(prefix.length)))} catch {unreadable=true}
    }
  }
  return {items:items.sort((a,b)=>b.saved-a.saved),unreadable}
}
export function deleteSnapshot(id:string){localStorage.removeItem(prefix+id)}
