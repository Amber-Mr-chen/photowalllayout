import {Project,readProject} from './wall'
const prefix='framemap:snapshot:'
export type Version={key:string;project:Project;date:string}
export function versions(){
 const list:Version[]=[];let damaged=0
 for(const key of Object.keys(localStorage).filter(k=>k.startsWith(prefix))){
  try{
   const data=JSON.parse(localStorage.getItem(key)!)
   const raw=data.project??data.data??data.p??data
   const project=readProject(typeof raw==='string'?raw:JSON.stringify(raw))
   list.push({key,project,date:String(data.savedAt??data.date??data.createdAt??'')})
  }catch{damaged++}
 }
 return {list:list.sort((a,b)=>b.date.localeCompare(a.date)),damaged}
}
export function saveVersion(p:Project){
 const project=readProject(JSON.stringify(p))
 localStorage.setItem(prefix+crypto.randomUUID(),JSON.stringify({project,savedAt:new Date().toISOString()}))
}
