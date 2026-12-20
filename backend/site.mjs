const catalog = {
 production: [{tier:'wall',period:'none',currency:'USD',amountCents:50,productId:'PROD_6PIuLJ8WLG1hszCweOUCNz'}],
 preview: []
}
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const id=()=>crypto.randomUUID().replaceAll('-','').slice(0,16)
export async function api(request,env){
 const url=new URL(request.url), route=url.pathname, headers=request.headers
 // This free-first build has no session provider, even if credentials are staged.
 if(route==='/api/auth/config')return request.method==='GET'
  ?reply({sign_in_ready:false,ready:false,reason:'free_first'})
  :reply({error:'method'},405)
 if(route==='/api/pay/status')return reply({keysBound:false,ready:false,mode:'setup',products:(catalog[env.SHIPSITE_ENVIRONMENT] ?? []).map(item=>item.productId),project:env.SHIPSITE_PROJECT_ID})
 if(route==='/api/pay/plan')return reply({signedIn:false,plan:'free',plans:[]})
 if(['/api/pay/checkout','/api/pay/portal','/api/pay/return'].includes(route))return Response.redirect(url.origin+'/pricing/',303)
 if(route==='/api/wall/versions'||route==='/api/pay/webhook')return reply({error:'sales_unavailable'},503)
 const contact=route==='/api/_site/contact'
 if(!contact&&route!=='/api/_site/events')return reply({error:'not_found'},404)
 if(request.method!=='POST')return reply({error:'method'},405)
 if(headers.has('Origin')&&headers.get('Origin')!==url.origin)return reply({error:'origin'},403)
 if(Number(headers.get('content-length'))>24576)return reply({error:'size'},413)
 const body=await request.json().catch(()=>null)
 if(!body||typeof body!=='object')return reply({error:'invalid'},400)
 const qa=headers.get('x-shipsite-qa-visit'), visitor=(env.SHIPSITE_ENVIRONMENT!=='production'&&qa)||headers.get('CF-Connecting-IP')||'local'
 const minute=Math.floor(Date.now()/60000),key=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(`${minute}:${route}:${visitor}`))
 const bucket=Array.from(new Uint8Array(key)).join('-')
 await env.DB.prepare('DELETE FROM rate_windows WHERE expires < ?').bind(minute).run()
 const window=await env.DB.prepare('INSERT INTO rate_windows VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits').bind(bucket,minute+1).first()
 if(window.hits>(contact?6:240))return reply({error:'rate'},429)
 const now=new Date().toISOString()
 if(contact){
 const {email,message,name=''}=body
 if(typeof email!=='string'||email.length>254||!/^\S+@\S+\.\S+$/.test(email)||typeof message!=='string'||!message.trim()||message.length>5000||typeof name!=='string'||name.length>120)return reply({error:'fields'},400)
 await env.DB.prepare('INSERT INTO shipsite_contact_messages VALUES(?,?,?,?)').bind('msg_'+id(),'/contact/',JSON.stringify({name,email,message}),now).run()
 }else{
 const {name,path}=body
 if(typeof name!=='string'||!/^[a-z][a-z0-9_]{1,39}$/.test(name)||['purchase','refund','checkout_started','checkout_completed'].includes(name)||typeof path!=='string'||!/^\/[\w/-]{0,160}$/.test(path.split(/[?#]/)[0]))return reply({error:'event'},400)
 const sid=typeof body.sid==='string'&&/^[a-f0-9]{16}$/.test(body.sid)?body.sid:''
 const props={}
 for(const [k,v] of Object.entries(body.props||{}).slice(0,36)){
 if(!/^[a-z][a-z0-9_]{0,39}$/.test(k)||/email|message|filename|file_name|user|input_value|sid|session|url|token/.test(k)||(!sid&&/attempt|ref|checkout|order_id/.test(k)))continue
 if(typeof v==='boolean'||typeof v==='number'||typeof v==='string'&&v.length<=120&&!/[@?#]/.test(v))props[k]=v
 }
 if(qa||headers.get('x-shipsite-probe')==='1')props.probe=1
 await env.DB.prepare('INSERT INTO shipsite_events VALUES(?,?,?,?,?,?)').bind('evt_'+id(),name,path.split(/[?#]/)[0],JSON.stringify(props),now,sid).run()
 }
 return reply({ok:true})
}
