import config from './site-config.json'

const analyticsKey = /^(?:_ga(?:_|$)|_gid$|_gat(?:_|$)|_gac_|_gcl_|_clck$|_clsk$|_cltk$|clarity(?:$|[_.:-])|plausible(?:$|[_.:-])|shipsite_sid$|wall-measurement-choice$)/i

export function clearAnalytics(){
 for(const area of ['sessionStorage','localStorage'] as const){
  try{
   const storage=window[area]
   for(const key of Object.keys(storage)) if(analyticsKey.test(key)) storage.removeItem(key)
  }catch{}
 }
 try{
  const paths=new Set(['/'])
  for(const route of [...config.routes.map(r=>r.path),location.pathname]){
   let prefix=''
   for(const segment of route.split('/').filter(Boolean)){
    if(segment.includes(';')) break
    prefix+='/'+segment
    paths.add(prefix);paths.add(prefix+'/')
   }
  }
  const domains=['']
  const labels=location.hostname.split('.')
  for(let i=0;i<labels.length-1;i++) domains.push('; Domain='+labels.slice(i).join('.'))
  const names=new Set(['_ga','_ga_'+((config as typeof config & {analyticsTags?:{ga4?:string}}).analyticsTags?.ga4||'').replace(/^G-/,''),'_gid','_gat','_clck','_clsk','_cltk'])
  for(const pair of document.cookie.split(';')){
   const name=pair.split('=')[0].trim()
   if(analyticsKey.test(name)) names.add(name)
  }
  for(const name of names) for(const path of paths) for(const domain of domains){
   document.cookie=`${name}=; Max-Age=0; Path=${path}${domain}`
  }
 }catch{}
}
