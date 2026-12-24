export async function projects(req,db,owner){
 const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
 if(!owner)return json({error:'sign_in_required'},401)
 if(req.method==='GET')return json({projects:(await db.prepare('SELECT id,saved,data FROM fm_projects WHERE owner=? ORDER BY saved DESC').bind(owner).all()).results.map(({id,saved,data})=>({id,saved,project:JSON.parse(data)}))})
 if(req.method==='DELETE'){
  const result=await db.prepare('DELETE FROM fm_projects WHERE owner=? AND id=?').bind(owner,new URL(req.url).searchParams.get('id')||'').run()
  return result.meta.changes?json({ok:true}):json({error:'not_found'},404)
 }
 if(req.method==='POST'){
  let data
  try{
   const reader=req.body.getReader(),decoder=new TextDecoder();let raw='',size=0;while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>24000){await reader.cancel();throw Error()}raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode()
   const v=JSON.parse(raw),num=n=>Number.isFinite(n)&&Math.abs(n)<=100000
   if(!['in','cm'].includes(v.walls)||!['triptych','mixed','grid','stairs'].includes(v.template)||typeof v.wallname!=='string'||!v.wallname.trim()||v.wallname.length>100||![v.ww,v.wh,v.gap,v.opacity,v.pscale,v.px,v.py].every(num)||!Array.isArray(v.frames)||!v.frames.length||v.frames.length>60)throw Error()
   const {walls,wallname,ww,wh,gap,template,opacity,pscale,px,py}=v
   data=JSON.stringify({walls,wallname,ww,wh,gap,template,opacity,pscale,px,py,frames:v.frames.map(({w,h,dx,dy,drop,spread,dual})=>{if(![w,h,dx,dy,drop,spread].every(num)||typeof dual!=='boolean')throw Error();return {w,h,dx,dy,drop,spread,dual}})})
  }catch{return json({error:'invalid_project'},400)}
  const id=crypto.randomUUID();await db.prepare('INSERT INTO fm_projects VALUES (?,?,?,?)').bind(id,owner,Date.now(),data).run();return json({id},201)
 }
 return json({error:'method'},405)
}
