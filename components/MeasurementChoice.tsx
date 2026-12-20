'use client'
import {useEffect,useState} from 'react'
import {allowMeasurement,privacySignal} from '@/lib/shipsite-events'
import AnalyticsTags from './AnalyticsTags'

const key='wall-measurement-choice'
type Choice='ask'|'allow'|'decline'|'blocked'
function restore():Choice {
 if(privacySignal()) return 'blocked'
 try {
  // An opened or duplicated tab can inherit a copy of sessionStorage.
  const nav=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined
  if(nav?.type!=='reload' && (window.opener || !document.referrer.startsWith(location.origin+'/'))) return 'ask'
  const saved=sessionStorage.getItem(key)
  if(saved==='allow'||saved==='decline') return saved
 }catch{}
 return 'ask'
}
export default function MeasurementChoice(){
 const [choice,setChoice]=useState<Choice>('ask')
 function choose(value:Choice){
  const next=privacySignal()?'blocked':value
  allowMeasurement(next==='allow')
  try {
   if(next==='allow'||next==='decline') sessionStorage.setItem(key,next)
   else sessionStorage.removeItem(key)
  }catch{}
  setChoice(next)
 }
 useEffect(()=>{
  choose(restore())
  function check(){if(privacySignal()) choose('blocked')}
  function resume(event:PageTransitionEvent){if(event.persisted) choose(restore())}
  window.addEventListener('pageshow',resume)
  window.addEventListener('focus',check)
  return ()=>{window.removeEventListener('pageshow',resume);window.removeEventListener('focus',check)}
 },[])
 return <aside aria-label="Analytics preferences" className="ss-container ss-cluster">
  {choice==='blocked'? 'Analytics off by browser preference.' : choice==='allow'? <>
   <AnalyticsTags/> Session analytics on.
   <button type="button" className="ss-secondary" onClick={()=>choose('decline')}>Withdraw consent</button>
  </> : <>
   {choice==='ask'?'Allow usage reports and Google Analytics cookies for this session?':'Session analytics off.'}
   <button type="button" className="ss-secondary" onClick={()=>choose('allow')}>Allow analytics</button>
   {choice==='ask'&&<button type="button" className="ss-secondary" onClick={()=>choose('decline')}>Decline analytics</button>}
  </>}
 </aside>
}
