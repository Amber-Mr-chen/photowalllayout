'use client'
import {AccountArea,useAccount} from '@/components/AccountArea'
import MeasurementChoice from '../MeasurementChoice'
import {usePathname} from 'next/navigation'
import {Header,Footer} from '@/components/Layout'
import type {NativeRouteProps} from '../native/registry'
import {uiStringsFor} from '@/lib/ui-strings'
const u=uiStringsFor('en')
export function SiteHeader({config,currentPath,route}:Pick<NativeRouteProps,'config'> & {currentPath?: string; route?:NativeRouteProps["route"]}){const account=useAccount();const pathname=usePathname();const path=currentPath||pathname||route?.path;return <><a className="skip" href="#main">{u.skipMain}</a><Header actions={account.status==="signed-in"||(account.status==="signed-out"&&account.signInReady)?<AccountArea/>:undefined} menuLabel={u.navMenu} brand={<a className="ss-brand" href="/"><img alt="" width={34} height={34} src={config.brandLogo||undefined}/>{u.brandTitle}</a>} links={config.nav.map(n=><a key={n.href} href={n.href} aria-current={path===n.href?'page':undefined}>{n.label}</a>)}/></>}
export function SiteFooter({config}:Pick<NativeRouteProps,'config'>){return <><MeasurementChoice/><Footer smallprint={config.footerNote}>{config.footerGroups?.map(g=><div key={g.title}><strong>{g.title}</strong>{g.links.map(n=><a key={n.href} href={n.href}>{n.label}</a>)}</div>)}</Footer></>}
