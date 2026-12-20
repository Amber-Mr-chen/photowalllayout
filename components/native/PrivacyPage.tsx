import {uiStringsFor} from '@/lib/ui-strings'
import {SiteHeader,SiteFooter} from '../site/SiteChrome'
import {Copy} from './Copy'
import type {NativeRouteProps} from './registry'
import {inline} from '@/components/Layout'
export default function PrivacyPage(p:NativeRouteProps){const c=p.content,u=uiStringsFor('en');return <><SiteHeader {...p}/><main id="main" className="inner-page"><article><div className="ss-container inner-hero"><h1>{c.h1}</h1><p className="intro">{inline(c.heroText)}</p><nav className="policy-index">{c.sections.map(s=><a href={"#"+s.id} key={s.id}>{s.title}</a>)}</nav></div><Copy c={c}/><div className="close"><a className="ss-primary" href="/">{u.plan}</a></div></article></main><SiteFooter {...p}/></>}
