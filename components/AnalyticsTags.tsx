'use client'
import {useEffect} from 'react'
import siteConfig from '@/lib/site-config.json'
import {mayReport} from '@/lib/shipsite-events'

// Mounted only after explicit session consent. Never give replay access to the DOM.
const publicPages = new Set(['/about/','/pricing/','/terms/','/privacy/','/cookies/','/refund/','/refunds/'])
export default function AnalyticsTags(){
 useEffect(()=>{
  const {ga4,plausible}=siteConfig.analyticsTags
  if(process.env.NEXT_PUBLIC_BUILD_ENV !== 'production' || !mayReport() ||
     location.protocol!=="https:" || location.hostname!==plausible.domain || !publicPages.has(location.pathname) ||
     location.href!==location.origin+location.pathname || document.referrer ||
     document.querySelector('form,input,textarea,select,[contenteditable]')) return
  const w=window as Window & Record<string,any>
  const scripts:HTMLScriptElement[]=[]
  function load(src:string, attrs:Record<string,string>={}){
   const script=document.createElement('script')
   script.referrerPolicy='no-referrer'
   script.async=true
   for(const [name,value] of Object.entries(attrs)) script.setAttribute(name,value)
   script.src=src
   scripts.push(script)
   document.head.append(script)
  }
  if(ga4){
   w.dataLayer=w.dataLayer||[]
   w.gtag=function(){w.dataLayer.push(arguments)}
   w.gtag('js',new Date())
   w.gtag('config',ga4,{page_location:location.origin+location.pathname,page_referrer:'',allow_google_signals:false,allow_ad_personalization_signals:false,cookie_expires:0})
   load(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`)
  }
  load(plausible.src,{'data-domain':plausible.domain})
  return ()=>{scripts.forEach(script=>script.remove())}
 },[])
 return null
}
