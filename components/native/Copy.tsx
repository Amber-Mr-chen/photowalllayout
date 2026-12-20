import {inline,Section,Faq,Cards} from '@/components/Layout'
import type {PageContent} from '@/lib/content'
import {uiStringsFor} from '@/lib/ui-strings'
export function Copy({c,expandableGuides=false}:{c:PageContent;expandableGuides?:boolean}){
  const guides = expandableGuides ? c.sections.filter(s => ['measure','layout-example','templates','fit'].includes(s.id)) : []
  function entries({id,items,steps}:PageContent['sections'][number]) {
    return expandableGuides && (steps || (items && items.length > 1 && id !== 'export-limits' && id !== 'records')) ?
  <Faq items={(steps ?? items ?? []).map((entry,index)=>({
    question: steps ? `${index+1}. ${entry.title}` : entry.title,
    answer: <p>{inline(entry.body)}</p>
  }))}/> : <>{items?.map(a=><div key={a.title}><h3>{a.title}</h3><p>{inline(a.body)}</p>{a.title==='One-Wall Hanging Guide' && <button type="button" className="ss-primary" data-shipsite-checkout="wall" data-product="wall" disabled>Get my hanging guide — $0.50</button>}</div>)}{steps&&<ol>{steps.map((s,j)=><li key={j}><strong>{s.title}</strong> {inline(s.body)}</li>)}</ol>}</>
  }
  return <div className="reading">
    {guides.length > 0 && <Section><Cards>{guides.map(s =>
      <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`}>
        <h2 id={`${s.id}-title`}>{s.title}</h2>
        <p>{inline(s.body)}</p>
        {entries(s)}
      </section>
    )}</Cards></Section>}
    {c.sections.map((s,i) => {
      if (guides.includes(s)) return null
      const {id,title,body,items,table} = s
      return <Section key={id} id={id} title={title} band={i%2===1}><p>{inline(body)}</p>
        {entries(s)}
{table&&<div className="ss-scroll"><table><caption>{table.caption} {table.lastCheckedAt}</caption><thead><tr>{table.columns.map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{table.rows.map(({cells},j)=><tr key={j}>{cells.map((v,k)=><td key={k}>{inline(v)}</td>)}</tr>)}</tbody></table></div>}{id === 'records' && items?.length ? <div className="ss-scroll"><table><caption>{title}</caption><thead><tr><th>Area</th><th>Purpose</th></tr></thead><tbody>{items.map(item=><tr key={item.title}><th scope="row">{item.title}</th><td>{inline(item.body)}</td></tr>)}</tbody></table></div> : null}</Section>
    })}
    {c.faq?.length?<Section title={uiStringsFor('en').faqTitle}><Faq items={c.faq} /></Section>:null}</div>}
