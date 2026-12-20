import {SiteHeader,SiteFooter} from '../site/SiteChrome'
import {Copy} from './Copy'
import Planner from './Planner'
import type {NativeRouteProps} from './registry'
import {uiStringsFor} from '@/lib/ui-strings'
import {inline} from '@/components/Layout'
export default function Page(p:NativeRouteProps){const c=p.content,u=uiStringsFor('en'); return <><SiteHeader {...p}/><main id="main"><Planner u={u} heading={c.h1} intro={inline(c.heroText)}><Copy c={c} expandableGuides/><div className="close"><a className="ss-primary" href="#planner">{u.plan}</a></div></Planner></main><SiteFooter {...p}/></>}
