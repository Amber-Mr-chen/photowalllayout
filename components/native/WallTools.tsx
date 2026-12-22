import {useState} from 'react'
import {initial,arrange,Project,round} from '@/lib/wall'
const modes=['Equal spacing','Staircase','Above a sofa','Mixed widths']
const defaults={ww:84,wh:96,count:3,w:12,h:16,left:10,right:10,gap:3,rise:8,sofa:34,clearance:8,middle:20,last:16}
export default function WallTools({load}:{load:(p:Project)=>void}){
 const [mode,choose]=useState(0),[values,set]=useState(defaults),[walls,units]=useState<Project['walls']>('in')
 const {ww,wh,count,w,h,left,right,rise,sofa,clearance,middle,last}=values
 const mixed=mode===3,n=mixed?3:count
 const gap=mode===0?(ww-left-right-w*n)/(n-1):values.gap
 const field=(id:keyof typeof defaults,label:string)=><label>{label}<input type="number" step={id==='count'?1:'any'} value={Number.isFinite(values[id])?values[id]:''} onChange={e=>set({...values,[id]:e.target.valueAsNumber})}/></label>
 const valid=Number.isInteger(n)&&n>=2&&n<=60&&[ww,wh,w,h].every(x=>x>0)&&gap>=0&&[left>=0&&right>=0,rise>0,sofa>0&&clearance>=0,new Set([w,middle,last]).size===3][mode]
 const p:Project={...initial,ww,wh,walls,gap,wallname:modes[mode],frames:valid?Array.from({length:n},(_,i)=>({...initial.frames[0],w:mixed?[w,middle,last][i]:w,h,dx:mode===0?(left-right)/2:0,dy:mode===1?((n-1)/2-i)*rise:mode===2?(wh-h)/2-sofa-clearance:0})):[]}
 const r=valid?arrange(p):null
 return <section id="tools"><h2>Wall tools</h2><label>Calculator<select value={mode} onChange={e=>choose(+e.target.value)}>{modes.map((m,i)=><option key={m} value={i}>{m}</option>)}</select></label>
 <label>Enter measurements in<select value={walls} onChange={e=>units(e.target.value==='cm'?'cm':'in')}><option value="in">Inches</option><option value="cm">Centimeters</option></select></label>
 <div className="pair">{field('ww','Wall width')}{field('wh','Wall height')}{!mixed&&field('count','Frames (2–60)')}{field('h','Frame height')}{field('w',mixed?'First width':'Frame width')}{mixed&&<>{field('middle','Second width')}{field('last','Third width')}</>}{mode===0?<>{field('left','Left margin')}{field('right','Right margin')}</>:field('gap','Horizontal gap')}{mode===1&&field('rise','Center rise per frame')}{mode===2&&<>{field('sofa','Floor to sofa top')}{field('clearance','Clearance above sofa')}</>}</div>
 {r?.ok?<><p aria-live="polite">Gap: {mode===0&&`(${ww} − ${left} − ${right} − ${n} × ${w}) ÷ ${n-1} = `}{round(gap)} {walls}. Frame edges measured from the top left.</p><div className="ss-scroll"><table><thead><tr><th>Frame</th><th>Left</th><th>Top</th><th>Center height from floor</th></tr></thead><tbody>{r.boxes.map((b,i)=><tr key={i}><th>{i+1}</th><td>{b.x}</td><td>{b.y}</td><td>{round(wh-b.y-h/2)}</td></tr>)}</tbody></table></div><button className="ss-primary" onClick={()=>{if(confirm('Replace the current Planner draft and clear its photo?'))load(p)}}>Use in Planner</button></>:<p role="status">Check the fit and measurements. Use positive sizes, nonnegative gaps and margins{mixed?' and three different widths':''}.</p>}</section>
}
