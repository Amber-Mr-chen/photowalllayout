import config from '@/lib/site-config.json'
import {SiteHeader,SiteFooter} from '../site/SiteChrome'
import {Copy} from './Copy'
import Planner from './Planner'
import type {NativeRouteProps} from './registry'
import {uiStringsFor} from '@/lib/ui-strings'
import {inline} from '@/components/Layout'
export default function Page(p:NativeRouteProps){const c=p.content,u=uiStringsFor('en'); return <><SiteHeader {...p}/><main id="main"><a className="launch-link" href="/pricing/">Launch preview · <span className="launch-extra">Coming soon from </span>$1.99 →</a><div className="ss-container"><h1>Plan the frames you own.</h1><div id="planner"><Planner u={u}/></div><h2>{c.h1}</h2><small>Last updated: {config.routes.find(route=>route.path==='/')?.lastModified}</small><p className="intro">{inline(c.heroText)}</p></div><Copy c={c} expandableGuides/><div className="close"><a className="ss-primary" href="#planner">{u.plan}</a></div></main><SiteFooter {...p}/></>}
