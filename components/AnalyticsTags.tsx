'use client'
import {useEffect} from 'react'
import {usePathname} from 'next/navigation'
import siteConfig from '@/lib/site-config.json'
import {mayReport} from '@/lib/shipsite-events'

// No vendor JavaScript, automatic events, DOM access or forwarding from the native funnel.
const paths = ['/','/pricing/','/about/','/terms/','/privacy/','/cookies/','/refund/','/refunds/']
const {ga4,plausible}=siteConfig.analyticsTags
let viewed=''
let client=''
let session=''
type Success='layout_generated'|'export_success'
function send(success?:Success){
 const path=paths.find(item=>item===location.pathname)
 if(process.env.NEXT_PUBLIC_BUILD_ENV!=='production'||!mayReport()||
    location.origin!==`https://${plausible.domain}`||!path||
    (success&&path!=='/')) return
 if(viewed!==path){
  viewed=path
  report(path,'page_view')
 }
 if(success==='layout_generated'||success==='export_success')report(path,success)
}
function report(path:string,name:Success|'page_view'){
 const url=`https://${plausible.domain}${path}`
 const options:RequestInit={method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',keepalive:true}
 // Only a fixed URL and event name, never the native props or its session ID.
 void fetch(new URL('/api/event',plausible.src),{...options,body:JSON.stringify({domain:plausible.domain,url,name:name==='page_view'?'pageview':name,referrer:null})}).catch(()=>{})
 if(!ga4)return
 if(!client){
  session=String(Math.floor(Date.now()/1000))
  client=crypto.getRandomValues(new Uint32Array(1))[0]+'.'+session
 }
 const params=new URLSearchParams({v:'2',tid:ga4,cid:client,sid:session,en:name,dl:url,dt:path==='/'?'Planner':path.split('/')[1],npa:'1'})
 void fetch('https://www.google-analytics.com/g/collect?'+params,options).catch(()=>{})
}
export function plannerSuccess(name:Success){send(name)}
export default function AnalyticsTags(){
 const pathname=usePathname()
 useEffect(()=>{send()},[pathname])
 return null
}
