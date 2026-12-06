"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {createClient,isSupabaseConfigured} from "@/lib/supabase/client";
const MAX=2000;
export default function CreatePage(){
 const router=useRouter();const [userId,setUserId]=useState(""),[draft,setDraft]=useState(""),[loading,setLoading]=useState(true),[publishing,setPublishing]=useState(false),[notice,setNotice]=useState("");
 useEffect(()=>{let active=true;async function init(){if(!isSupabaseConfigured()){setNotice("Account service abhi configure nahi hai.");setLoading(false);return;}const {data:{user}}=await createClient().auth.getUser();if(!active)return;if(!user){setNotice("Post publish karne ke liye sign in zaroori hai.");setLoading(false);return;}setUserId(user.id);setLoading(false);}void init();return()=>{active=false};},[]);
 async function publish(){const content=draft.trim();if(!content||!userId)return;setPublishing(true);setNotice("");const {error}=await createClient().from("posts").insert({user_id:userId,content});if(error){setNotice("Post publish nahi hui. Profile setup complete karke dobara try karo.");setPublishing(false);return;}router.push("/");}
 return <main className="create-page"><header className="create-top"><Link className="brand" href="/"><span className="brand-mark">F</span><span>FutureNet <b>Social</b></span></Link><nav className="route-nav" aria-label="Main navigation"><Link href="/">Home</Link><Link href="/explore">Explore</Link><Link href="/create">Create</Link><Link href="/messages">Messages</Link><Link href="/profile">Profile</Link></nav></header>
  <section className="create-wrap"><span className="create-kicker">CREATE ON FUTURENET</span><h1>Your voice.<br/>Your next idea.</h1><p className="create-intro">Share a thought, a question, or something you have learned. Make it yours.</p>
   <section className="create-composer"><div className="create-composer-head"><span>NEW TEXT POST</span><span>PUBLIC POST</span></div><label className="sr-only" htmlFor="new-post-content">Write your post</label><textarea id="new-post-content" value={draft} onChange={e=>setDraft(e.target.value.slice(0,MAX))} maxLength={MAX} placeholder="What would you like the community to know?" disabled={!userId||loading}/><div className="create-composer-bottom"><span>{draft.length}/{MAX} characters</span><button onClick={()=>void publish()} disabled={loading||publishing||!userId||!draft.trim()}>{publishing?"Publishing…":"Publish post ↗"}</button></div></section>
   {loading&&<p className="create-notice">Checking your account…</p>}{notice&&<div className="create-notice" role="status">{notice}{!userId&&!loading&&<Link href="/login">Sign in ↗</Link>}</div>}
   <div className="create-guidelines"><strong>Before you share</strong><p>Keep it respectful. Don’t post private information or content you don’t have permission to share.</p><span>Photo and video publishing are planned for a later stage.</span></div>
  </section>
 </main>;
}