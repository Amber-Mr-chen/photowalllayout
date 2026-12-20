import {Header,Footer} from '@/components/Layout'
import type {NativeRouteProps} from '../native/registry'
import {uiStringsFor} from '@/lib/ui-strings'
const u=uiStringsFor('en')
export function SiteHeader({config,route}:Pick<NativeRouteProps,'config'|'route'>){return <><a className="skip" href="#main">{u.skipMain}</a><Header menuLabel={u.navMenu} brand={<a className="ss-brand" href="/"><img alt="" width={34} height={34} src={config.brandLogo||undefined}/>{u.brandTitle}</a>} links={config.nav.map(n=><a key={n.href} href={n.href} aria-current={route.path===n.href?'page':undefined}>{n.label}</a>)}/></>}
export function SiteFooter({config}:Pick<NativeRouteProps,'config'>){return <Footer smallprint={config.footerNote}>{config.footerGroups?.map(g=><div key={g.title}><strong>{g.title}</strong>{g.links.map(n=><a key={n.href} href={n.href}>{n.label}</a>)}</div>)}</Footer>}
