import {SiteHeader,SiteFooter} from '../site/SiteChrome'
import {Copy} from './Copy'
import type {NativeRouteProps} from './registry'
import {inline} from '@/components/Layout'
import {uiStringsFor} from '@/lib/ui-strings'
import ContactForm from './ContactForm'
export default function ContactPage(p:NativeRouteProps){const c=p.content;return <><SiteHeader {...p}/><main id="main" className="inner-page"><article><div className="ss-container inner-hero"><h1>{c.h1}</h1><p className="intro">{inline(c.heroText)}</p><ContactForm u={uiStringsFor('en')}/></div><Copy c={c}/></article></main><SiteFooter {...p}/></>}
