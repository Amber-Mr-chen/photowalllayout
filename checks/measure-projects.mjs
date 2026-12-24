import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {projects} from '../backend/projects.mjs'
import assert from 'node:assert/strict'
const sql=new DatabaseSync(':memory:')
sql.exec(readFileSync('migrations/0002_private_projects.sql','utf8'))
const db={prepare(query){const s=sql.prepare(query);return {bind(...a){return {all:()=>({results:s.all(...a)}),run:()=>({meta:s.run(...a)})}}}}}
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
