'use client'
import {useEffect} from 'react'
import siteConfig from '@/lib/site-config.json'
import {mayReport} from '@/lib/shipsite-events'

type Tags = {ga4?:string; gtm?:string; clarity?:string; cloudflare?:string; plausible?:{domain:string;src:string}}

export default function AnalyticsTags(){
 useEffect(()=>{
  if(process.env.NEXT_PUBLIC_BUILD_ENV !== 'production' || !mayReport()) return
  const {ga4,gtm,clarity,cloudflare,plausible}:Tags = siteConfig.analyticsTags
  const w = window as Window & Record<string,any>
  const scripts:HTMLScriptElement[]=[]
  function load(src:string, attrs:Record<string,string>={}){
   const script=document.createElement('script')
   script.async=true
   script.src=src
   for(const [key,value] of Object.entries(attrs)) script.setAttribute(key,value)
   scripts.push(script)
   document.head.appendChild(script)
  }
  if(ga4 || gtm) w.dataLayer=w.dataLayer || []
  if(ga4){
   w['ga-disable-'+ga4]=false
   w.gtag=function(){w.dataLayer.push(arguments)}
   w.gtag('js',new Date())
   w.gtag('set',{client_storage:"none",cookie_expires:0,cookie_domain:"none",allow_google_signals:false,allow_ad_personalization_signals:false})
   w.gtag('config',ga4)
   load('https://www.googletagmanager.com/gtag/js?id='+ga4)
  }
  if(clarity){
   w.clarity=w.clarity || function(){(w.clarity.q=w.clarity.q || []).push(arguments)}
   load('https://www.clarity.ms/tag/'+clarity)
  }
  if(gtm){
   w.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'})
   load('https://www.googletagmanager.com/gtm.js?id='+gtm)
  }
  if(cloudflare) load('https://static.cloudflareinsights.com/beacon.min.js',{'data-cf-beacon':JSON.stringify({token:cloudflare})})
  if(plausible?.domain && plausible.src) load(plausible.src,{'data-domain':plausible.domain})
  return ()=>{
   if(ga4) w['ga-disable-'+ga4]=true
   if(clarity) w.clarity?.('stop')
   scripts.forEach(script=>script.remove())
   delete w.gtag
   delete w.dataLayer
   delete w.clarity
   if(w.cookieStore && ga4){
    for(const name of ['_ga','_ga_'+ga4.replace(/^G-/,'')]){
     void w.cookieStore.delete(name).catch(()=>{})
    }
   }
  }
 },[])
 return null
}
