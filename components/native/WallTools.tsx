'use client'
import {useState} from 'react'
import {initial,arrange,round,type Project} from '@/lib/wall'

const tools=['Frame spacing calculator','Staircase layout','Fixed hook locator','Above a sofa','Mixed frame sizes']
const defaults={width:64,height:96,count:3,w:12,h:16,edge:6,gap:3,rise:6,drop:2,spread:0,sofa:30,clearance:8,second:20,third:10}
type Key=keyof typeof defaults
const labels:Record<Key,string>={width:'Wall width',height:'Wall height',count:'Number of frames',w:'Frame width',h:'Frame height',edge:'Side margin',gap:'Horizontal gap',rise:'Rise per frame',drop:'Hook below top',spread:'Hook separation (0 for one)',sofa:'Sofa height',clearance:'Clearance above sofa',second:'Second width',third:'Third width'}
const fields:Key[][]=[['count','w','h','edge'],['count','w','h','gap','rise'],['w','h','drop','spread'],['count','w','h','gap','sofa','clearance'],['w','second','third','h','gap']]
export default function WallTools({edit}:{edit:(p:Project)=>void}){
 const [tab,choose]=useState(0),[values,set]=useState(defaults),[unit,units]=useState<Project['walls']>('in')
 const keys:Key[]=['width','height',...fields[tab]]
 const {width,height,w,h,edge,rise,spread,drop,sofa,clearance,second,third}=values
 const count=tab===2?1:tab===4?3:values.count
 const gap=tab===0?round((width-2*edge-count*w)/(count-1)):tab===2?0:values.gap
 const invalid=keys.some(k=>!Number.isFinite(values[k])||values[k]<0||values[k]>100000||(!['edge','gap','spread','clearance'].includes(k)&&values[k]===0))||!Number.isInteger(count)||count>60||count<(tab===2?1:2)
 const p:Project={...initial,ww:width,wh:height,walls:unit,gap,wallname:tools[tab],template:tab===1?'stairs':tab===4?'mixed':'triptych',frames:Array.from({length:invalid?1:count},(_,i)=>({...initial.frames[0],w:tab===4?[w,second,third][i]:w,h,dy:tab===1?round(((count-1)/2-i)*(rise-gap-h/4)):tab===3?round((height-h)/2-sofa-clearance):0,drop:tab===2?drop:0,dual:tab===2&&spread>0,spread:tab===2?spread:0}))}
 const result=arrange(p)
 const error=invalid?'Enter valid measurements and whole frame counts from 2 to 60.':tab===2&&!result.marks.length&&result.ok?'Keep the hook drop and separation inside the frame.':!result.ok?'This layout does not fit. Increase the wall area or reduce frame sizes or spacing.':''
 return <div className="grid gap-group">
 <div className="flex flex-wrap gap-related">{tools.map((t,i)=><button key={t} className={tab===i?'ss-primary':'ss-secondary'} aria-pressed={tab===i} onClick={()=>choose(i)}>{t}</button>)}</div>
 <h2>{tools[tab]}</h2>
 <div className="planner"><div className="controls">
 <p>{['Set equal margins on both ends to find the gap between frames.','Enter the vertical step between adjacent frame centers, rising to the right.','Center one frame with one centered hook or two symmetric hooks.','Use the wall height from the floor. Center the sofa on the wall.','Compare three different widths in one row at a common height.'][tab]} Use outside dimensions.</p>
 <label>Units<select value={unit} onChange={e=>{const next=e.target.value as Project['walls'];const scaled={...values};for(const key of Object.keys(values) as Key[])if(key!=='count')scaled[key]=round(values[key]*(next==='cm'?2.54:1/2.54));set(scaled);units(next)}}><option value="in">Inches</option><option value="cm">Centimeters</option></select></label>
 <div className="pair">{keys.map(k=><label key={k}>{labels[k]}{k!=='count'&&` (${unit})`}<input type="number" step={k==='count'?1:'any'} value={Number.isFinite(values[k])?values[k]:''} onChange={e=>set({...values,[k]:e.target.valueAsNumber})}/></label>)}</div>
 </div><div className="grid gap-related content-start" aria-live="polite">{error?<p role="alert">{error}</p>:<>
 <h3>{tab===2?'Hook positions':`Gap: ${gap} ${unit}`}</h3>
 <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Scaled wall and frame outlines" style={{maxHeight:'30vh',background:'var(--surface-alt)'}}>{result.boxes.map((b,i)=><rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} fill="var(--accent)" stroke="white" vectorEffect="non-scaling-stroke"/>)}{result.marks.flat().map((m,i)=><circle key={i} cx={m.x} cy={m.y} r={Math.min(w,h)/24} fill="white"/>)}</svg>
 <button className="ss-primary" onClick={()=>edit(p)}>Edit in Planner</button>
 <p>Distances from the left and top of the wall ({unit}). Opening replaces the current draft. Save it first if needed.</p>
 <div className="ss-scroll"><table><thead><tr><th>{tab===2?'Hook':'Frame'}</th><th>From left</th><th>From top</th></tr></thead><tbody>{(tab===2?result.marks.flat():result.boxes).map((m,i)=><tr key={i}><td>{i+1}</td><td>{m.x}</td><td>{m.y}</td></tr>)}</tbody></table></div></>}</div></div></div>
}
