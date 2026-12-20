import {initial,arrange,convert} from '../lib/wall.ts'
for(const [ww,gap,span,left] of [[64,3,50,7],[72,4,52,10],[40,3,50,-5]]){
 const r=arrange({...initial,ww,gap})
 const ok=r.span===span&&r.left===left&&r.right===left
 console.log('MEASURE '+JSON.stringify({name:`${ww} inch wall`,ok,value:r.span,unit:'in',detail:`expected span ${span}, margins ${left}`}))
 if(!ok)process.exitCode=1
}
