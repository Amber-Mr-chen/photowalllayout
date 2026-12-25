'use client'
import {useEffect,useState} from 'react'
import {allowMeasurement,privacySignal} from '@/lib/shipsite-events'
import {clearAnalytics} from '@/lib/clear-analytics'
import config from '@/lib/site-config.json'

const key='wall-measurement-v2'
const session=String(config.runtimePrivacy.analytics)==='session'
type Choice='ask'|'allow'|'decline'|'blocked'
function restore():Choice {
 if(privacySignal()) return 'blocked'
 // A newly opened tab inherits a copy of the opener's sessionStorage, not consent.
 if(window.opener && (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming)?.type==='navigate') return 'ask'
 try {
  const saved=sessionStorage.getItem(key)
  if(saved==='allow'||saved==='decline') return saved
 }catch{}
 return 'ask'
}
export default function MeasurementChoice(){
 const [choice,setChoice]=useState<Choice>('ask')
 function choose(value:Choice,reload=false){
  const next=privacySignal()?'blocked':value
  const ga4=(config as typeof config & {analyticsTags?:{ga4?:string}}).analyticsTags?.ga4
  if(ga4) Reflect.set(window,'ga-disable-'+ga4,next!=='allow')
  allowMeasurement(next==='allow')
  if(next==='allow') window.dispatchEvent(new Event('measurement-allowed'))
  if(next!=='allow') clearAnalytics()
  try {
   if(next==='allow'||next==='decline') sessionStorage.setItem(key,next)
   else sessionStorage.removeItem(key)
  }catch{}
  setChoice(next)
  if(reload) location.reload()
 }
 useEffect(()=>{
  if(!session) return
  choose(restore())
  function check(){if(privacySignal()) choose('blocked',restoreStored())}
  function restoreStored(){try{return sessionStorage.getItem(key)==='allow'}catch{return false}}
  function resume(event:PageTransitionEvent){if(event.persisted) choose(restore())}
  window.addEventListener('pageshow',resume)
  window.addEventListener('focus',check)
  return ()=>{window.removeEventListener('pageshow',resume);window.removeEventListener('focus',check)}
 },[])
 if(!session) return null
 return <details className="ss-container"><summary>Cookie preferences</summary><div className="ss-cluster">
  {choice==='blocked'? 'Analytics off by browser preference.' : choice==='allow'? <>
   Session analytics on. Google Analytics 4 and Plausible count public page views, layouts generated and image exports. Microsoft Clarity records session interactions.
   <button type="button" className="ss-secondary" onClick={()=>choose('decline',true)}>Withdraw consent</button>
  </> : <>
   {choice==='decline'?'Session analytics off. ':''}Allow session reports and let Google Analytics 4 and Plausible count public page views, generated layouts and image exports? Microsoft Clarity records session interactions. The planner works either way. <a href="/cookies/">Cookie details</a>
   <button type="button" className="ss-secondary" onClick={()=>choose('allow')}>Allow analytics</button>
   {choice==='ask'&&<button type="button" className="ss-secondary" onClick={()=>choose('decline')}>Decline analytics</button>}
  </>}
 </div></details>
}
