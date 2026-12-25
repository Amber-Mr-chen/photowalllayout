import {inline,Section,Faq} from '@/components/Layout'
import type {PageContent} from '@/lib/content'
import {uiStringsFor} from '@/lib/ui-strings'
export function Copy({c,expandableGuides=false}:{c:PageContent;expandableGuides?:boolean}){return <div className="reading">{c.sections.map(({id,title,body,items,steps,table},i)=><Section key={id} id={id} title={title} band={i%2===1}><p>{inline(body)}</p>
{expandableGuides && (steps || (items && items.length > 1 && id !== 'export-limits' && id !== 'records')) ?
  <Faq items={(steps ?? items ?? []).map((entry,index)=>({
    question: steps ? `${index+1}. ${entry.title}` : entry.title,
    answer: <p>{inline(entry.body)}</p>
  }))}/> : <>{items?.map(a=><div key={a.title}><h3>{a.title}</h3><p>{inline(a.body)}</p></div>)}{steps&&<ol className="ss-stack">{steps.map((s,j)=><li key={j}><strong className="block">{s.title}</strong> {inline(s.body)}</li>)}</ol>}</>}
{table&&<div className="ss-scroll"><table><caption>{table.caption} {table.lastCheckedAt}</caption><thead><tr>{table.columns.map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{table.rows.map(({cells},j)=><tr key={j}>{cells.map((v,k)=><td key={k}>{inline(v)}</td>)}</tr>)}</tbody></table></div>}{id === 'records' && items?.length ? <div className="ss-scroll"><table><caption>{title}</caption><thead><tr><th>Area</th><th>Purpose</th></tr></thead><tbody>{items.map(item=><tr key={item.title}><th scope="row">{item.title}</th><td>{inline(item.body)}</td></tr>)}</tbody></table></div> : null}</Section>)}{c.faq?.length?<Section title={uiStringsFor('en').faqTitle}><Faq items={c.faq} /></Section>:null}</div>}
