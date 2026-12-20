import {SiteHeader,SiteFooter} from '../site/SiteChrome'
import {Copy} from './Copy'
import type {NativeRouteProps} from './registry'
import {inline} from '@/components/Layout'
export default function InnerPage(p:NativeRouteProps){const c=p.content;return <><SiteHeader {...p}/><main id="main" className="inner-page"><article><div className="ss-container inner-hero"><h1>{c.h1}</h1><p className="intro">{inline(c.heroText)}</p></div><Copy c={c}/><div className="close"><a className="ss-primary" href="/">Plan a gallery wall</a></div></article></main><SiteFooter {...p}/></>}
