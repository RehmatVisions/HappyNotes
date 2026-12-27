import { useCallback, useEffect, useMemo, useState } from 'react'

const KEY = 'happynotes_routines'
const LOGS = 'happynotes_activity_logs'
const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
const dateKey = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const mins = t => t ? t.split(':').reduce((h,m)=>h*60+Number(m),0) : 9999
const starter = [
  ['Wake up & personal time','09:00','11:00','☀️',[1,2,3,4,5,6]],
  ['Home & Family Help','11:00','13:00','🏡',[0,1,2,3,4,5,6]],
  ['AI/ML Course','13:00','15:00','🧠',[1,2,4,5]],
  ['Break','15:00','15:20','☕',[1,2,3,4,5,6]],
  ['AI/ML Practical Coding','15:20','17:20','💻',[1,2,4,5]],
  ['Power outage / entertainment','17:30','','🎮',[0,1,2,3,4,5,6]],
  ['English Development','18:00','18:30','🗣️',[1,2,3,4,5,6]],
  ['Power outage / entertainment','19:30','20:30','🎮',[0,1,2,3,4,5,6]],
  ['Optional outdoor walk','23:00','23:30','🚶',[1,2,3,4,5,6]],
  ['Sleep','00:30','','🌙',[0,1,2,3,4,5,6]],
  ['AI/ML Projects + Revision','13:00','17:00','🛠️',[3,6]],
  ["Papa's Work",'19:00','22:30','🧰',[3,6]],
  ['GEO / Fiverr','','','🚀',[6]]
]
const initial = () => starter.map(([title,start,end,icon,days],i)=>({id:'preset-'+i,title,start,end,icon,days,enabled:true,startNotice:!!start,endNotice:!!end,flexible:/Family|outage|Optional|GEO/.test(title)}))
const read = (key,fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback } }

export default function RoutineView() {
  const [items,setItems] = useState(()=>{const x=read(KEY,null);return Array.isArray(x)?x:initial()})
  const [logs,setLogs] = useState(()=>read(LOGS,{}))
  const [date,setDate] = useState(new Date())
  const [showForm,setShowForm] = useState(false)
  const [editing,setEditing] = useState(null)
  const [permission,setPermission] = useState(typeof Notification==='undefined'?'unsupported':Notification.permission)
  const blank = {title:'',start:'09:00',end:'09:30',days:[1,2,3,4,5,6],icon:'✨',startNotice:true,endNotice:true,flexible:false}
  const [form,setForm] = useState(blank)
  const day=date.getDay(), key=dateKey(date), done=logs[key]||[]
  const today=useMemo(()=>items.filter(x=>x.enabled&&x.days?.includes(day)).sort((a,b)=>mins(a.start)-mins(b.start)),[items,day])
  const required=today.filter(x=>!x.flexible)
  const percent=required.length?Math.round(required.filter(x=>done.includes(x.id)).length/required.length*100):0
  useEffect(()=>localStorage.setItem(KEY,JSON.stringify(items)),[items])
  useEffect(()=>localStorage.setItem(LOGS,JSON.stringify(logs)),[logs])
  const checkDue=useCallback(()=>{
    if(!('Notification'in window)||Notification.permission!=='granted'||document.hidden)return
    const now=new Date(), time=now.toTimeString().slice(0,5), dayNow=now.getDay(), k=dateKey(now)
    const sent=new Set(read('happynotes_notification_history',[]))
    items.filter(x=>x.enabled&&x.days?.includes(dayNow)).forEach(x=>{
      ;[['start',x.start,x.startNotice],['end',x.end,x.endNotice]].forEach(([type,t,on])=>{
        const id=k+':'+x.id+':'+type
        if(on&&t&&t===time&&!sent.has(id)){
          new Notification(type==='start'?x.title+' started':x.title+' completed',{body:type==='start'?'It is time to start: '+x.title:'Your scheduled time has ended.',icon:'/logo.png',tag:id})
          sent.add(id)
        }
      })
    })
    localStorage.setItem('happynotes_notification_history',JSON.stringify([...sent].slice(-500)))
  },[items])
  useEffect(()=>{checkDue();const timer=setInterval(checkDue,15000);document.addEventListener('visibilitychange',checkDue);window.addEventListener('focus',checkDue);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',checkDue);window.removeEventListener('focus',checkDue)}},[checkDue])
  const toggleDone=id=>setLogs(p=>({...p,[key]:p[key]?.includes(id)?p[key].filter(v=>v!==id):[...(p[key]||[]),id]}))
  const openNew=()=>{setEditing(null);setForm(blank);setShowForm(true)}
  const edit=x=>{setEditing(x.id);setForm({...x});setShowForm(true)}
  const save=e=>{e.preventDefault();if(!form.title.trim()||!form.start||(form.end&&mins(form.end)<=mins(form.start)))return
    if(editing)setItems(p=>p.map(x=>x.id===editing?{...x,...form,title:form.title.trim()}:x))
    else setItems(p=>[...p,{...form,id:globalThis.crypto?.randomUUID?.()||String(Date.now()),title:form.title.trim(),enabled:true}])
    setShowForm(false)
  }
  const enableNotifications=async()=>{if(!('Notification'in window))return setPermission('unsupported');setPermission(await Notification.requestPermission())}
  const testNotification=()=>{if(Notification.permission==='granted')new Notification('Happy Life OS',{body:'Test notification — check your Android notification sound.',icon:'/logo.png'});else enableNotifications()}
  return <section className="space-y-5 animate-fadeIn">
    <header className="flex flex-wrap justify-between items-center gap-3"><div><p className="text-xs font-bold tracking-widest text-[#a18467]">PERSONAL PRODUCTIVITY</p><h1 className="text-3xl font-bold text-[#5a4a3a]">My Routine 🌿</h1><p className="text-sm text-[#8b7355]">Your schedule, your pace.</p></div><button onClick={openNew} className="rounded-2xl px-5 py-3 font-bold text-[#5a4a3a] bg-gradient-to-r from-[#ffd4d4] to-[#ffeaa7] shadow-premium">＋ Add activity</button></header>
    <div className="grid md:grid-cols-3 gap-4"><article className="md:col-span-2 rounded-3xl p-5 bg-white/80 shadow-premium"><p className="text-sm text-[#9b8269]">TODAY'S PROGRESS</p><div className="flex items-end gap-2"><strong className="text-4xl text-[#5a4a3a]">{percent}%</strong><span className="text-sm text-[#8b7355] mb-1">{required.filter(x=>done.includes(x.id)).length} / {required.length} completed</span></div><div className="h-3 rounded-full bg-[#f1e7db] mt-3 overflow-hidden"><div className="h-full bg-gradient-to-r from-[#a8e6cf] to-[#a8d8ea]" style={{width:percent+'%'}}/></div><p className="text-xs text-[#9b8269] mt-2">Flexible activities are excluded from compulsory progress.</p></article>
    <article className="rounded-3xl p-5 bg-[#fff4df] shadow-premium"><p className="text-xs text-[#9b8269]">BROWSER NOTIFICATIONS</p><strong className="block text-xl text-[#5a4a3a] mt-1">{permission}</strong><div className="flex gap-2 mt-4"><button onClick={enableNotifications} className="rounded-xl bg-white px-3 py-2 text-sm">Enable</button><button onClick={testNotification} className="rounded-xl bg-white px-3 py-2 text-sm">Test sound</button></div></article></div>
    <div className="flex flex-wrap justify-between items-center gap-3 rounded-2xl bg-white/70 p-3"><strong className="text-[#5a4a3a]">{date.toLocaleDateString('en-PK',{weekday:'long',month:'long',day:'numeric'})}</strong><div className="flex gap-2"><button onClick={()=>setDate(d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()-1))} className="rounded-xl bg-[#f5e6d3] px-3 py-2">←</button><button onClick={()=>setDate(new Date())} className="rounded-xl bg-[#f5e6d3] px-3 py-2">Today</button><button onClick={()=>setDate(d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+1))} className="rounded-xl bg-[#f5e6d3] px-3 py-2">→</button></div></div>
    <div className="space-y-3">{today.map(x=><article key={x.id} className="flex items-center gap-3 rounded-2xl bg-white/80 p-4 shadow-premium border border-white"><span className="w-1.5 self-stretch rounded-full bg-[#c7ceea]"/><span className="text-2xl">{x.icon}</span><div className="flex-1 min-w-0"><h3 className={'font-bold text-[#5a4a3a] '+(done.includes(x.id)?'line-through opacity-60':'')}>{x.title}</h3><p className="text-xs text-[#9b8269]">{x.start||'Time unset'}{x.end?' – '+x.end:''}{x.flexible?' · Flexible':''}</p></div><button onClick={()=>edit(x)} className="text-sm text-[#8b7355] px-2">Edit</button><button onClick={()=>setItems(p=>p.filter(v=>v.id!==x.id))} className="text-rose-400 px-2">×</button>{!x.flexible&&<button onClick={()=>toggleDone(x.id)} className="rounded-xl bg-[#e1f2e7] px-3 py-2 text-xs font-bold text-[#46745b]">{done.includes(x.id)?'Done ✓':'Complete'}</button>}</article>)}{!today.length&&<p className="rounded-2xl bg-white/70 p-8 text-center text-[#8b7355]">No activities scheduled. Enjoy your rest day 🌼</p>}</div>
    <aside className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><b>Important:</b> Notifications are checked while this page is open or resumes. Browser timers cannot guarantee delivery after the browser is fully closed or Android stops the app. Sound is controlled by Android/browser notification settings.</aside>
    {showForm&&<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"><form onSubmit={save} className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-[#fffaf4] p-6 shadow-2xl space-y-4"><div className="flex justify-between"><h2 className="text-xl font-bold text-[#5a4a3a]">{editing?'Edit':'Add'} activity</h2><button type="button" onClick={()=>setShowForm(false)} className="text-2xl">×</button></div><label className="block text-sm font-semibold text-[#6f5a43]">Name<input required value={form.title} onChange={e=>setForm(p=>({...p,title:e.target.value}))} className="mt-1 w-full rounded-xl border bg-white p-3"/></label><div className="grid grid-cols-2 gap-3"><label className="text-sm">Start<input type="time" required value={form.start} onChange={e=>setForm(p=>({...p,start:e.target.value}))} className="mt-1 w-full rounded-xl border bg-white p-3"/></label><label className="text-sm">End (optional)<input type="time" value={form.end||''} onChange={e=>setForm(p=>({...p,end:e.target.value}))} className="mt-1 w-full rounded-xl border bg-white p-3"/></label></div><div><p className="text-sm font-semibold mb-2">Repeat days</p><div className="flex flex-wrap gap-2">{DAYS.map((d,i)=><button type="button" key={d} onClick={()=>setForm(p=>({...p,days:p.days.includes(i)?p.days.filter(v=>v!==i):[...p.days,i]}))} className={'rounded-lg px-3 py-2 text-sm '+(form.days.includes(i)?'bg-[#d7d8f6]':'bg-white border')}>{d}</button>)}</div></div><div className="flex flex-wrap gap-4 text-sm"><label><input type="checkbox" checked={form.startNotice} onChange={e=>setForm(p=>({...p,startNotice:e.target.checked}))}/> Start notification</label><label><input type="checkbox" checked={form.endNotice} onChange={e=>setForm(p=>({...p,endNotice:e.target.checked}))}/> End notification</label><label><input type="checkbox" checked={form.flexible} onChange={e=>setForm(p=>({...p,flexible:e.target.checked}))}/> Flexible activity</label></div><div className="flex justify-end gap-2"><button type="button" onClick={()=>setShowForm(false)} className="px-4 py-2">Cancel</button><button className="rounded-xl bg-[#d7d8f6] px-5 py-2 font-bold text-[#514d78]">Save activity</button></div></form></div>}
  </section>
}
