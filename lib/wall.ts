export type Frame={w:number;h:number;dx:number;dy:number;drop:number;spread:number;dual:boolean}
export type Project={walls:'in'|'cm';wallname:string;ww:number;wh:number;gap:number;template:string;frames:Frame[];opacity:number;pscale:number;px:number;py:number}
export const sizes:Record<string,number[][]>={triptych:[[12,16],[20,14],[12,16]],grid:Array.from({length:6},()=>[12,12]),mixed:[[12,16],[16,20],[10,14],[18,12],[12,10]],stairs:Array.from({length:4},()=>[10,12])}
export const round=(n:number)=>Math.round(n*10000)/10000
export function framesFor(key:string,unit:string){const k=unit==='cm'?2.54:1; return sizes[key].map(([w,h])=>({w:round(w*k),h:round(h*k),dx:0,dy:0,drop:0,spread:0,dual:false}))}
export const initial:Project={walls:'in',wallname:'',ww:64,wh:36,gap:3,template:'triptych',frames:framesFor('triptych','in'),opacity:65,pscale:100,px:0,py:0}
export function convert(p:Project,walls:Project['walls']):Project{
 const k=walls===p.walls?1:walls==='cm'?2.54:1/2.54, scale=(n:number)=>round(n*k)
 return {...p,walls,px:scale(p.px),py:scale(p.py),ww:scale(p.ww),wh:scale(p.wh),gap:scale(p.gap),frames:p.frames.map(f=>({...f,w:scale(f.w),h:scale(f.h),dx:scale(f.dx),dy:scale(f.dy),drop:scale(f.drop),spread:scale(f.spread)}))}
}
export function arrange(p:Project){
 const {ww,wh,frames,gap,template}=p
 const cols=template==='grid'||template==='mixed'?3:frames.length
 const rows=Array.from({length:Math.ceil(frames.length/cols)},(_,i)=>frames.slice(i*cols,(i+1)*cols))
 const heights=rows.map(row=>Math.max(...row.map(f=>f.h)))
 let top=(wh-heights.reduce((a,b)=>a+b,0)-gap*(rows.length-1))/2
 const boxes=rows.flatMap((row,r)=>{
 let left=(ww-row.reduce((a,f)=>a+f.w,0)-gap*(row.length-1))/2
 const result=row.map((f,i)=>{
 const x=left+f.dx,y=top+(heights[r]-f.h)/2+f.dy+(template==='stairs'?((row.length-1)/2-i)*(gap+f.h/4):0)
 left+=f.w+gap
 return {...f,x:round(x),y:round(y),right:round(x+f.w),bottom:round(y+f.h)}
 });top+=heights[r]+gap;return result
 })
 const left=Math.min(...boxes.map(b=>b.x)),right=Math.max(...boxes.map(b=>b.right)),bottom=Math.max(...boxes.map(b=>b.bottom)),upper=Math.min(...boxes.map(b=>b.y))
 const invalid=![ww,wh,...frames.flatMap(f=>[f.w,f.h])].every(v=>Number.isFinite(v)&&v>0&&v<=100000)||!Number.isFinite(gap)||gap<0||!boxes.length||boxes.some(b=>![b.x,b.y].every(Number.isFinite))
 const overlap=boxes.some((b,i)=>boxes.slice(0,i).some(a=>a.x<b.right&&b.x<a.right&&a.y<b.bottom&&b.y<a.bottom))
 const outside=left<0||right>ww||upper<0||bottom>wh
 const measured=boxes.every(b=>b.drop>0&&b.drop<b.h&&(!b.dual||b.spread>0&&b.spread<b.w))
 const marks=measured&&!invalid&&!outside&&!overlap?boxes.map(b=>(b.dual?[-b.spread/2,b.spread/2]:[0]).map(d=>({x:round(b.x+b.w/2+d),y:round(b.y+b.drop)}))):[]
 return {boxes,span:round(right-left),height:round(bottom-upper),left,right:round(ww-right),upper,bottom:round(wh-bottom),invalid,overlap,outside,marks,ok:!invalid&&!overlap&&!outside}
}
export function readProject(text:string):Project{
 const obj=JSON.parse(text)
 if(!obj||!['in','cm'].includes(obj.walls)||!Object.hasOwn(sizes,obj.template)||typeof obj.wallname!=='string'||!Array.isArray(obj.frames)||obj.frames.length<1||obj.frames.length>60)throw Error()
 const numeric=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=100000
 if(![obj.ww,obj.wh,obj.gap,obj.opacity,obj.pscale,obj.px,obj.py].every(numeric)||obj.opacity<0||obj.opacity>100||obj.pscale<=0||obj.frames.some((f:Frame)=>!f||typeof f.dual!=='boolean'||![f.w,f.h,f.dx,f.dy,f.drop,f.spread].every(numeric)))throw Error()
 if(typeof obj.template!=="string"||arrange(obj).invalid)throw Error()
 const {walls,wallname,ww,wh,gap,template,opacity,pscale,px,py}=obj
 return {walls,wallname,ww,wh,gap,template,opacity,pscale,px,py,frames:obj.frames.map(({w,h,dx,dy,drop,spread,dual}:Frame)=>({w,h,dx,dy,drop,spread,dual}))}
}
