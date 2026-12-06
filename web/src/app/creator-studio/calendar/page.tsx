"use client";

import Link from "next/link";
import {useCallback,useEffect,useMemo,useRef,useState} from "react";
import type {FormEvent} from "react";
import {useRouter} from "next/navigation";
import {createClient,isSupabaseConfigured} from "@/lib/supabase/client";

type Plan={id:string;title:string;notes:string|null;planned_for:string;status:"planned"|"completed"|"cancelled"};
const dateKey=(date:Date)=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
const localDateTime=(date:Date)=>{const local=new Date(date.getTime()-date.getTimezoneOffset()*60000);return local.toISOString().slice(0,16);};
const statusLabel=(status:Plan["status"])=>status==="planned"?"Planned":status==="completed"?"Completed":"Cancelled";

export default function ContentCalendarPage(){
 const router=useRouter();
 const [plans,setPlans]=useState<Plan[]>([]);
 const [month,setMonth]=useState(()=>new Date(new Date().getFullYear(),new Date().getMonth(),1));
 const [selectedDate,setSelectedDate]=useState(()=>dateKey(new Date()));
 const [title,setTitle]=useState("");
 const [notes,setNotes]=useState("");
 const [plannedFor,setPlannedFor]=useState(()=>localDateTime(new Date(Date.now()+60*60*1000)));
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [busyId,setBusyId]=useState("");
 const [notice,setNotice]=useState("");
 const active=useRef(true);

 const loadPlans=useCallback(async()=>{
  try{
   if(!isSupabaseConfigured()){setNotice("Account service abhi connected nahi hai.");return;}
   const db=createClient();
   const {data:{user},error:authError}=await db.auth.getUser();
   if(authError)throw authError;
   if(!user){router.replace("/login");return;}
   const {data,error}=await db.from("creator_content_plans").select("id,title,notes,planned_for,status").eq("user_id",user.id).order("planned_for",{ascending:true}).limit(200);
   if(error)throw error;
   if(active.current){setPlans((data??[]) as Plan[]);setNotice("");}
  }catch{if(active.current)setNotice("Content calendar load nahi ho saka. Refresh karke try karo.");}
  finally{if(active.current)setLoading(false);}
 },[router]);

 useEffect(()=>{
  active.current=true;
  void Promise.resolve().then(()=>loadPlans());
  return()=>{active.current=false;};
 },[loadPlans]);

 const days=useMemo(()=>{
  const first=new Date(month.getFullYear(),month.getMonth(),1);
  const offset=(first.getDay()+6)%7;
  const count=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
  return [...Array(offset).fill(null),...Array.from({length:count},(_,i)=>new Date(month.getFullYear(),month.getMonth(),i+1))];
 },[month]);
 const plansByDate=useMemo(()=>{
  const map=new Map<string,Plan[]>();
  for(const plan of plans){const key=dateKey(new Date(plan.planned_for));map.set(key,[...(map.get(key)??[]),plan]);}
  return map;
 },[plans]);
 const selectedPlans=plansByDate.get(selectedDate)??[];
 const monthName=month.toLocaleDateString("en-IN",{month:"long",year:"numeric"});
 const monthPlans=plans.filter(plan=>{const d=new Date(plan.planned_for);return d.getFullYear()===month.getFullYear()&&d.getMonth()===month.getMonth();});
 const pendingCount=plans.filter(plan=>plan.status==="planned").length;

 const submitPlan=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  if(!title.trim()||!plannedFor)return;
  setSaving(true);setNotice("");
  try{
   const db=createClient();
   const {data:{user},error:authError}=await db.auth.getUser();
   if(authError)throw authError;
   if(!user){router.replace("/login");return;}
   const {error}=await db.from("creator_content_plans").insert({user_id:user.id,title:title.trim(),notes:notes.trim()||null,planned_for:new Date(plannedFor).toISOString()});
   if(error)throw error;
   setTitle("");setNotes("");setNotice("Content plan save ho gaya.");
   await loadPlans();
  }catch{setNotice("Plan save nahi hua. Date aur connection check karke dobara try karo.");}
  finally{setSaving(false);}
 };

 const updateStatus=async(plan:Plan,status:Plan["status"])=>{
  setBusyId(plan.id);setNotice("");
  try{
   const db=createClient();const {error}=await db.from("creator_content_plans").update({status,updated_at:new Date().toISOString()}).eq("id",plan.id);
   if(error)throw error;
   setPlans(current=>current.map(item=>item.id===plan.id?{...item,status}:item));
  }catch{setNotice("Plan update nahi hua. Dobara try karo.");}
  finally{setBusyId("");}
 };
 const deletePlan=async(plan:Plan)=>{
  if(!window.confirm("Is content plan ko delete karna hai?"))return;
  setBusyId(plan.id);setNotice("");
  try{
   const db=createClient();const {error}=await db.from("creator_content_plans").delete().eq("id",plan.id);
   if(error)throw error;
   setPlans(current=>current.filter(item=>item.id!==plan.id));
   setNotice("Content plan delete ho gaya.");
  }catch{setNotice("Plan delete nahi hua. Dobara try karo.");}
  finally{setBusyId("");}
 };
 const chooseDay=(date:Date)=>{
  const key=dateKey(date);setSelectedDate(key);setPlannedFor(key+"T18:00");
 };
 const changeMonth=(step:number)=>setMonth(current=>new Date(current.getFullYear(),current.getMonth()+step,1));

 if(loading)return <main className="creator-calendar-page"><p className="creator-calendar-loading">Opening your content calendar…</p></main>;

 return <main className="creator-calendar-page">
  <header className="creator-calendar-top"><Link className="brand" href="/"><span className="brand-mark">F</span><span>FutureNet <b>Social</b></span></Link><Link href="/creator-studio">← Creator Studio</Link></header>
  <section className="creator-calendar-heading"><span>PLAN WITH PURPOSE</span><h1>Content Calendar.</h1><p>Organise your ideas, choose posting dates and track what you have completed.</p></section>
  {notice&&<p className="creator-calendar-notice" role="status">{notice}</p>}
  <section className="creator-calendar-summary"><article><span>All plans</span><strong>{plans.length}</strong></article><article><span>Still planned</span><strong>{pendingCount}</strong></article><article><span>This month</span><strong>{monthPlans.length}</strong></article></section>
  <div className="creator-calendar-layout">
   <section className="creator-calendar-panel">
    <div className="creator-calendar-month-head"><button type="button" onClick={()=>changeMonth(-1)} aria-label="Previous month">←</button><h2>{monthName}</h2><button type="button" onClick={()=>changeMonth(1)} aria-label="Next month">→</button><button type="button" className="creator-calendar-today" onClick={()=>{const now=new Date();setMonth(new Date(now.getFullYear(),now.getMonth(),1));setSelectedDate(dateKey(now));}}>Today</button></div>
    <div className="creator-calendar-grid">
     {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(day=><span className="creator-calendar-weekday" key={day}>{day}</span>)}
     {days.map((date,index)=>date?<button type="button" key={dateKey(date)} onClick={()=>chooseDay(date)} className={"creator-calendar-day"+(selectedDate===dateKey(date)?" is-selected":"")+(dateKey(date)===dateKey(new Date())?" is-today":"")}><span>{date.getDate()}</span>{(plansByDate.get(dateKey(date))??[]).length>0&&<i>{(plansByDate.get(dateKey(date))??[]).length}</i>}</button>:<span className="creator-calendar-day is-empty" key={"empty-"+index}/>)}
    </div>
    <p className="creator-calendar-legend"><i/> A dot/count means you have content planned for that date.</p>
   </section>
   <section className="creator-calendar-panel creator-calendar-form-panel">
    <div className="creator-calendar-panel-heading"><span>NEW CONTENT PLAN</span><h2>Add an idea</h2><p>Save a reminder. This does not publish or schedule a post automatically.</p></div>
    <form onSubmit={submitPlan} className="creator-calendar-form">
     <label>Content title<input value={title} onChange={event=>setTitle(event.target.value)} maxLength={120} placeholder="e.g. Monday creator tip" required/></label>
     <label>Posting date & time<input type="datetime-local" value={plannedFor} onChange={event=>{setPlannedFor(event.target.value);if(event.target.value)setSelectedDate(event.target.value.slice(0,10));}} required/></label>
     <label>Notes (optional)<textarea value={notes} onChange={event=>setNotes(event.target.value)} maxLength={1000} rows={3} placeholder="Caption idea, format, hashtags or checklist…"/></label>
     <button type="submit" disabled={saving||!title.trim()}>{saving?"Saving…":"Save content plan"}</button>
    </form>
   </section>
  </div>
  <section className="creator-calendar-agenda">
   <div className="creator-calendar-agenda-head"><div><span>YOUR AGENDA</span><h2>{new Date(selectedDate+"T12:00:00").toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</h2></div><span>{selectedPlans.length} {selectedPlans.length===1?"plan":"plans"}</span></div>
   {selectedPlans.length===0?<div className="creator-calendar-empty"><strong>No content planned for this day.</strong><p>Use the form above to add an idea or reminder.</p></div>:<div className="creator-calendar-plan-list">{selectedPlans.map(plan=><article key={plan.id} className="creator-calendar-plan"><div className="creator-calendar-plan-main"><span className={"creator-calendar-status status-"+plan.status}>{statusLabel(plan.status)}</span><h3>{plan.title}</h3><time>{new Date(plan.planned_for).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"})}</time>{plan.notes&&<p>{plan.notes}</p>}</div><div className="creator-calendar-plan-actions">{plan.status==="planned"&&<><button type="button" onClick={()=>void updateStatus(plan,"completed")} disabled={busyId===plan.id}>Mark done</button><button type="button" className="subtle" onClick={()=>void updateStatus(plan,"cancelled")} disabled={busyId===plan.id}>Cancel</button></>}<button type="button" className="danger" onClick={()=>void deletePlan(plan)} disabled={busyId===plan.id}>Delete</button></div></article>)}</div>}
  </section>
  <p className="creator-calendar-footnote">Your plans are private to your account. Calendar reminders do not publish content, and no post is sent automatically.</p>
 </main>;
}
