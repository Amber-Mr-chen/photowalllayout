import Planner from "./Planner"
import {uiStringsFor} from "@/lib/ui-strings"
import {SiteHeader,SiteFooter} from '../site/SiteChrome'
import {Copy} from './Copy'
import type {NativeRouteProps} from './registry'
import {Plans,PlanCard,inline} from '@/components/Layout'

const plans = [
  {id:'free',name:'Free',price:'$0',period:'No account needed',terms:'Unlimited layouts',features:['Edit frames and compare layouts','Save on this device and back up project files','Download PNG and SVG files','Print frame-edge measurements']},
  {id:'single',name:'Single Wall',price:'$1.99',period:'1 credit · one-time',terms:'Planned regular price $3.99',features:['Everything in Free','Numbered hanging map for single and double fixed hangers','1:1 tiled PDF with print calibration','Compare changes between revisions']},
  {id:'home-pack',name:'Home Pack',price:'$4.49',period:'5 credits · one-time',terms:'Planned regular price $9.99',features:['Everything in Single Wall','Multi-room checklist','Combined export','About $0.90 per wall. Save $5.46 over five Single Wall packs at launch prices.']}
]

export default function Page(p:NativeRouteProps){
  const c=p.content
  return <><SiteHeader {...p}/><main id="main">
    <div className="ss-container wall-preview">
      <h1>{c.h1}</h1><div id="planner"><Planner u={uiStringsFor("en")}/></div><p className="intro">{inline(c.heroText)}</p>
      <nav aria-label="Jump to plan" className="plan-links">{plans.map(plan=><a key={plan.id} href={'#'+plan.id}>{plan.name}</a>)}</nav>
      <Plans>{plans.map(({id,name,price,period,terms,features})=><PlanCard key={id} name={<span id={id}>{name}</span>} price={price} period={period} terms={terms} features={features} featured={id==='single'} action={id==='free'?<a className="ss-primary" href="#planner">Start planning free</a>:<strong>Coming soon</strong>}/>)}</Plans>
    </div>
    <Copy c={c}/>
  </main><SiteFooter {...p}/></>
}
