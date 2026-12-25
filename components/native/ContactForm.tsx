'use client'
import {useState} from 'react'
import type {uiStringsFor} from '@/lib/ui-strings'

export default function ContactForm({u}:{u:ReturnType<typeof uiStringsFor>}) {
  const [status,setStatus]=useState('')
  const [busy,setBusy]=useState(false)
  async function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if(busy)return
    const body=Object.fromEntries(new FormData(e.currentTarget))
    setBusy(true);setStatus(u.sending)
    try {
      const response=await fetch('/api/_site/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
      setStatus(response.ok?u.contactStored:u.contactFailed)
    } catch {setStatus(u.contactFailed)}
    finally {setBusy(false)}
  }
  return <form className="contact-form" data-shipsite-contact onSubmit={submit} aria-busy={busy}>
    <label>{u.email}<input type="email" name="email" autoComplete="email" required maxLength={320}/></label>
    <label>{u.message}<textarea name="message" rows={6} required maxLength={10000}/></label>
    <button className="ss-primary" type="submit" disabled={busy}>{busy?u.sending:u.send}</button>
    <p data-shipsite-status role="status" aria-live="polite">{status}</p>
  </form>
}
