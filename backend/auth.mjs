import {projects} from './projects.mjs'
const cookie=(r,k)=>r.headers.get('Cookie')?.split(/; */).find(x=>x.startsWith(k+'='))?.slice(k.length+1)||''
const set=(key,value,secs,http=true)=>`${key}=${value}; Path=/; SameSite=Lax; Max-Age=${secs}; Secure${http?'; HttpOnly':''}`
const redirect=(url,...cookies)=>{const headers=new Headers({Location:url,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});for(const c of cookies)headers.append('Set-Cookie',c);return new Response(null,{status:302,headers})}
export async function auth(r,env,json){
 const {origin,pathname:path,searchParams:q}=new URL(r.url),db=env.DB,ready=Boolean(db&&env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET)
 if(path==='/api/auth/config')return json({sign_in_ready:ready})
 if(r.method!=='GET'&&r.headers.get('Origin')!==origin)return json({error:'origin'},403)
 if(path==='/api/projects'){
  if(env.SHIPSITE_ENVIRONMENT!=='preview')return json({error:'unavailable'},404)
  if(env.SHIPSITE_SIGN_IN_BROKER && env.SHIPSITE_SIGN_IN_BROKER_KEY){
   const value=cookie(r,'shipsite_session')
   if(!db||!(/^[A-Za-z0-9_-]{16,128}$/).test(value))return json({error:'unauthorized'},401)
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))
   const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
   const row=await db.prepare('SELECT user_sub,expires_at FROM shipsite_sessions WHERE token_hash=? LIMIT 1').bind(hash).first()
   const exp=row?.expires_at
   const until=typeof exp==='number'?(exp<1e12?exp*1000:exp):Date.parse(exp)
   if(!row?.user_sub||!(until>Date.now()))return json({error:'unauthorized'},401)
   return projects(r,db,row.user_sub)
  }
 }
 const token=cookie(r,'__Host-fm'),now=Date.now(),session=token&&await db.prepare('SELECT owner,profile FROM fm_sessions WHERE token=? AND expires>?').bind(token,now).first()
 if(path==='/api/projects')return projects(r,db,session?.owner)
 if(path==='/api/auth/me')return json(session?{signedIn:true,user:JSON.parse(session.profile),plan:'free',subscription:false}:{signedIn:false},session?200:401)
 if(path==='/api/auth/logout'&&r.method==='POST'){
  await db.prepare('DELETE FROM fm_sessions WHERE token=? OR expires<=?').bind(token,now).run()
  const res=r.headers.get("Accept")?.includes("text/html")?new Response(null,{status:303,headers:{Location:origin+"/","Cache-Control":"no-store"}}):json({ok:true});res.headers.append('Set-Cookie',set('__Host-fm','',0));res.headers.append('Set-Cookie',set('shipsite_session_hint','',0,false));return res
 }
 if(!['/api/auth/google/start','/api/auth/google/callback'].includes(path)||r.method!=='GET')return json({error:'not_found'},404)
 if(!ready)return r.headers.get('Accept')?.includes('text/html')?redirect('/?sign_in=google_auth_not_configured'):json({error:'google_auth_not_configured'},409)
 const client_id=env.GOOGLE_CLIENT_ID,redirect_uri=origin+'/api/auth/google/callback'
 const local=s=>{try{const u=new URL(s||'/',origin);if(u.origin===origin&&!u.pathname.startsWith('/api/'))return u.href}catch{}return origin+'/'}
 if(path.endsWith('/start')){
  const target=local(q.get('returnTo'));if(session)return redirect(target)
  const state=crypto.randomUUID(),params=new URLSearchParams({client_id,redirect_uri,state,response_type:'code',scope:'openid email profile'})
  return redirect('https://accounts.google.com/o/oauth2/v2/auth?'+params,set('__Host-fmLogin',state+':'+encodeURIComponent(target.slice(0,900)),600))
 }
 const [state,target]=cookie(r,'__Host-fmLogin').split(':'),clear=set('__Host-fmLogin','',0)
 try{
  if(!state||state!==q.get('state')||!q.get('code'))throw Error()
  const exchange=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id,redirect_uri,code:q.get('code'),grant_type:'authorization_code',client_secret:env.GOOGLE_CLIENT_SECRET})})
  const {access_token}=await exchange.json();if(!exchange.ok||!access_token)throw Error()
  const identity=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:`Bearer ${access_token}`}})
  const {sub,email,email_verified,name,picture}=await identity.json();if(!identity.ok||!sub||!email||email_verified!==true)throw Error()
  const key=crypto.randomUUID(),seconds=604800
  await db.prepare('INSERT INTO fm_sessions VALUES (?,?,?,?)').bind(key,sub,JSON.stringify({email,name,picture}),now+seconds*1000).run()
  return redirect(local(decodeURIComponent(target)),clear,set('__Host-fm',key,seconds),set('shipsite_session_hint','1',seconds,false))
 }catch{return redirect('/?sign_in=failed',clear)}
}
