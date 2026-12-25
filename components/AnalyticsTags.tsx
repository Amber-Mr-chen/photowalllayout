'use client'
import {useEffect} from 'react'
import siteConfig from '@/lib/site-config.json'
import {mayReport} from '@/lib/shipsite-events'

type Tags={ga4?:string;gtm?:string;clarity?:string;cloudflare?:string;plausible?:{src:string;domain:string}}
type Command=((...args:unknown[])=>void)&{q?:IArguments[]}
type Browser=Window & {dataLayer?:unknown[];gtag?:Command;clarity?:Command;plausible?:Command}

export function plannerSuccess(name:'layout_generated'|'export_success'){
 if(process.env.NEXT_PUBLIC_BUILD_ENV!=="production"||!mayReport())return
 const w=window as Browser
 w.gtag?.('event',name)
 w.plausible?.(name)
}

export default function AnalyticsTags(){
 useEffect(()=>{
  if(process.env.NEXT_PUBLIC_BUILD_ENV!=='production')return
  function start(){
  if(!mayReport())return
  const {ga4,gtm,clarity,cloudflare,plausible}:Tags=(siteConfig as typeof siteConfig & {analyticsTags?:Tags}).analyticsTags||{}
  const w=window as Browser
  function load(src:string,prepare?:(script:HTMLScriptElement)=>void){
   if(Array.from(document.scripts).some(script=>script.src===src))return
   const script=document.createElement('script')
   script.async=true
   script.src=src
   prepare?.(script)
   document.head.appendChild(script)
  }
  if(ga4)load(`https://www.googletagmanager.com/gtag/js?id=${ga4}`,()=>{
   w.dataLayer=w.dataLayer||[]
   w.gtag=w.gtag||function(){w.dataLayer!.push(arguments)}
   w.gtag('js',new Date())
   w.gtag('config',ga4)
  })
  if(clarity)load(`https://www.clarity.ms/tag/${clarity}`,()=>{
   w.clarity=w.clarity||function(){(w.clarity!.q=w.clarity!.q||[]).push(arguments)}
  })
  if(gtm)load(`https://www.googletagmanager.com/gtm.js?id=${gtm}`,()=>{
   w.dataLayer=w.dataLayer||[]
   w.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'})
  })
  if(cloudflare)load('https://static.cloudflareinsights.com/beacon.min.js',script=>{
   script.setAttribute('data-cf-beacon',JSON.stringify({token:cloudflare}))
  })
  if(plausible?.src&&plausible.domain){
   try{
    if(new URL(plausible.src).protocol==='https:')load(plausible.src,script=>script.setAttribute('data-domain',plausible.domain))
   }catch{/* Ignore malformed configuration. */}
  }
  }
  start()
  window.addEventListener('measurement-allowed',start)
  return ()=>window.removeEventListener('measurement-allowed',start)
 },[])
 return null
}
