import {uiStringsFor} from '@/lib/ui-strings'
import {SiteHeader,SiteFooter} from '../site/SiteChrome'
import {Copy} from './Copy'
import type {NativeRouteProps} from './registry'
import {inline} from '@/components/Layout'
export default function AboutPage(p:NativeRouteProps){const c=p.content,u=uiStringsFor('en');return <><SiteHeader {...p}/><main id="main" className="inner-page"><article><div className="ss-container inner-hero"><h1>{c.h1}</h1><p className="intro">{inline(c.heroText)}</p><svg aria-hidden="true" viewBox="0 0 500 130" width="100%"><rect width="500" height="130" fill="#d3eee8"/>{[115,209,303].map(x=><g key={x}><rect x={x} y={16} width={82} height={98} fill="white" stroke="currentColor" strokeWidth={4}/><circle cx={x+41} cy={34} r={4}/></g>)}</svg></div><Copy c={c}/><div className="close"><a className="ss-primary" href="/">{u.plan}</a></div></article></main><SiteFooter {...p}/></>}
