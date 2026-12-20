'use client'
import {useState} from 'react'
import {SiteHeader,SiteFooter} from '../site/SiteChrome'
import {Copy} from './Copy'
import type {NativeRouteProps} from './registry'
import {inline} from '@/components/Layout'
export default function ContactPage(p:NativeRouteProps){const c=p.content,[status,setStatus]=useState('');async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setStatus('Sending…');const b=Object.fromEntries(new FormData(e.currentTarget));const r=await fetch('/api/_site/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});setStatus(r.ok?'Your message was stored. We will reply by email.':'We could not store that message. Please try again.')}return <><SiteHeader {...p}/><main id="main" className="inner-page"><article><div className="ss-container inner-hero"><h1>{c.h1}</h1><p className="intro">{inline(c.heroText)}</p><form className="contact-form" data-shipsite-contact onSubmit={submit}><label>Email<input type="email" name="email" required /></label><label>Message<textarea name="message" rows={6} required /></label><button className="ss-primary" type="submit">Send message</button><p data-shipsite-status role="status" aria-live="polite">{status}</p></form></div><Copy c={c}/></article></main><SiteFooter {...p}/></>}
