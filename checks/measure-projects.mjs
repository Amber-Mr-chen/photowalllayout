import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {projects} from '../backend/projects.mjs'
import assert from 'node:assert/strict'
const sql=new DatabaseSync(':memory:')
sql.exec(readFileSync('migrations/0002_private_projects.sql','utf8'))
const db={prepare(query){const s=sql.prepare(query);return {bind(...a){return {first:()=>s.get(...a),all:()=>({results:s.all(...a)}),run:()=>({meta:s.run(...a)})}}}}}
const call=(owner,method='GET',id='',body)=>projects(new Request('https://example.com/api/projects?id='+id,{method,body:JSON.stringify(body)}),db,owner)
const layout={wallname:'Study',walls:'in',ww:96,wh:84,gap:3,template:'mixed',opacity:1,pscale:1,px:0,py:0,frames:[{w:16,h:20,dx:0,dy:0,drop:1,spread:0,dual:false}]}
const save=await call('a','POST','',{...layout,photo:'local only'})
assert.equal(save.status,201)
const {id}=await save.json()
const list=async owner=>(await (await call(owner)).json()).projects
assert.equal((await call(null)).status,401)
assert.deepEqual(await list('b'),[])
assert.equal((await call('b','DELETE',id)).status,404)
assert.deepEqual((await list('a'))[0].project,layout)
assert.equal((await call('a','DELETE',id)).status,200)
assert.deepEqual(await list('a'),[])
console.log('MEASURE '+JSON.stringify({name:'Private project API (local SQLite)',ok:true,value:6,unit:'assertions',detail:'save, anonymous denial, isolated list/delete, photo-free restore, deletion'}))

// Exercise the preview API with two devices for one account, plus a separate account.
const {auth}=await import('../backend/auth.mjs')
const {createHash,randomBytes}=await import('node:crypto')
sql.exec('CREATE TABLE shipsite_sessions(token_hash TEXT PRIMARY KEY,user_sub TEXT,expires_at INTEGER)')
function session(owner,seconds=600){
 const token=randomBytes(32).toString('hex')
 sql.prepare('INSERT INTO shipsite_sessions VALUES(?,?,?)').run(createHash('sha256').update(token).digest('hex'),owner,Math.floor(Date.now()/1000)+seconds)
 return token
}
const first=session('alpha'),second=session('alpha'),other=session('beta')
async function previewCall(token,method='GET',query='',stage='preview'){
 const origin='https://example.org'
 const req=new Request(origin+'/api/projects'+query,{method,headers:{Origin:origin,Cookie:`shipsite_session=${token}`,'Content-Type':'application/json'},body:method==='POST'?JSON.stringify({...layout,photo:'private'}):undefined})
 return auth(req,{DB:db,SHIPSITE_ENVIRONMENT:stage,SHIPSITE_SIGN_IN_BROKER:true,SHIPSITE_SIGN_IN_BROKER_KEY:true},(body,status=200)=>Response.json(body,{status}))
}
assert.equal((await previewCall(session('alpha',-10))).status,401)
assert.equal((await previewCall(first,'GET','','production')).status,404)
assert.equal((await previewCall(first,'POST')).status,201)
const saved=(await (await previewCall(second)).json()).projects[0]
assert.deepEqual(saved.project.frames,layout.frames)
assert.ok(!JSON.stringify(saved).includes('private'))
assert.equal((await (await previewCall(other)).json()).projects.length,0)
assert.equal((await previewCall(other,'DELETE','?id='+saved.id)).status,404)
assert.equal((await previewCall(second,'DELETE','?id='+saved.id)).status,200)
console.log('preview auth: expired denied, production closed, second device restored without photos, account isolation and deletion passed')
