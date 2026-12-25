import config from '@/lib/site-config.json'
import {SiteHeader,SiteFooter} from '../site/SiteChrome'
import {Copy} from './Copy'
import Planner from './Planner'
import type {NativeRouteProps} from './registry'
import {uiStringsFor} from '@/lib/ui-strings'
import {inline} from '@/components/Layout'
export default function Page(p:NativeRouteProps){const c=p.content,u=uiStringsFor('en'); return <><SiteHeader {...p}/><main id="main"><div className="ss-container"><h1>{c.h1}</h1><p>Enter wall and frame sizes to generate a numbered layout you can download or print.</p><div id="planner"><Planner u={u}/></div><section>
<h2>Size example: five frames on an 84 × 48 inch wall</h2>
<p>Try the gallery wall layout generator with sizes from a mixed set above a sofa. Use inches, a 3-inch gap and these outside frame sizes (width × height): 12 × 16, 16 × 20, 10 × 14, 18 × 12 and 12 × 10.</p>
<h2>Load the example in the planner</h2>
<p>In the <a href="#planner">gallery wall planner</a>, choose “Try a five-frame example” and generate the layout without moving any frames. The first three frames form the top row.</p>
<h2>Numbered layout and frame gaps</h2>
<p>Measure to each frame’s upper-left corner from the left and top edges of the usable wall. All distances are in inches.</p>
<div className="ss-scroll"><table><thead><tr><th>Frame</th><th>From left</th><th>From top</th><th>Gap to next in row</th></tr></thead><tbody>
{[[20,8.5,3],[35,6.5,3],[54,9.5,'—'],[25.5,29.5,3],[46.5,30.5,'—']].map(([x,y,g],i)=><tr key={i}><th scope="row">#{i+1}</th><td>{x}</td><td>{y}</td><td>{g}</td></tr>)}
</tbody></table></div>
<p>Frame #2 ends at 26.5 inches from the top. Frame #4 starts at 29.5, leaving 3 inches between rows. The top row is centered, but the main frame (#2) centers at 43 inches, not 42. Frame #1 is 2 inches wider than #3, shifting the middle frame 1 inch right of the wall center.</p>
<h2>Replace the example with your measurements</h2>
<p>Set the units first. Enter the clear wall width and height, then replace each frame’s width and height, including the molding. Change the gap and generate again before using the new positions.</p>
<h2>Print or download your layout</h2>
<p>Choose Print plan in the result for a printable layout, or choose Save as PDF in your browser’s print dialog if available. Choose Download PNG or Download SVG to keep the numbered map on your phone.</p>
<h2>Check wall boundaries and overlaps</h2>
<p>The example leaves 20 inches on each side and 6.5 inches above and below. After editing, check that all four edges of every frame stay inside the wall and no two frames overlap. If they do, undo the move or adjust the sizes and spacing before printing.</p>
</section><small>Last updated: {config.routes.find(route=>route.path==='/')?.lastModified}</small><p className="intro">{inline(c.heroText)}</p></div><Copy c={c} expandableGuides/><div className="close"><a className="ss-primary" href="#planner">{u.plan}</a></div></main><SiteFooter {...p}/></>}
