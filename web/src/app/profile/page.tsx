"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {createClient,isSupabaseConfigured} from "@/lib/supabase/client";
type Profile={username:string|null;display_name:string;bio:string;avatar_url:string|null};
const initials=(name:string)=>name.trim().split(" ").slice(0,2).map(x=>x[0]?.toUpperCase()??"").join("")||"FN";
export default function ProfileHubPage(){
 const router=useRouter();const [p,setP]=useState<Profile|null>(null);
 const [stats,setStats]=useState<(number|string)[]>([0,0,0]);const [loading,setLoading]=useState(true);const [notice,setNotice]=useState("");
 useEffect(()=>{let active=true;async function load(){
  if(!isSupabaseConfigured()){setNotice("Account service abhi connected nahi hai.");setLoading(false);return;}
  const db=createClient();const {data:{user}}=await db.auth.getUser();if(!user){router.replace("/login");return;}
  const [profile,posts,followers,following]=await Promise.all([
   db.from("profiles").select("username,display_name,bio,avatar_url").eq("id",user.id).maybeSingle(),
   db.from("posts").select("id",{count:"exact",head:true}).eq("user_id",user.id),
   db.from("follows").select("follower_id",{count:"exact",head:true}).eq("following_id",user.id),
   db.from("follows").select("following_id",{count:"exact",head:true}).eq("follower_id",user.id)
  ]);
  if(!active)return;if(profile.error){setNotice("Profile details load nahi ho paaye. Refresh karke dobara try karo.");setLoading(false);return;}if(!profile.data){router.replace("/profile/setup");return;}
  setP(profile.data as Profile);setStats([posts.error?"—":posts.count??0,followers.error?"—":followers.count??0,following.error?"—":following.count??0]);if(posts.error||followers.error||following.error)setNotice("Kuch profile statistics abhi load nahi ho paaye.");setLoading(false);
 }void load();return()=>{active=false};},[router]);
 if(loading)return <main className="profile-hub-page"><p className="profile-hub-loading">Loading your profile…</p></main>;
 if(!p)return <main className="profile-hub-page"><section className="profile-hub-card"><Link className="brand" href="/"><span className="brand-mark">F</span><span>FutureNet <b>Social</b></span></Link><h1>Your profile</h1><p>{notice||"Profile abhi available nahi hai."}</p>{notice?<Link className="profile-hub-primary" href="/">Back to Home ↗</Link>:<Link className="profile-hub-primary" href="/profile/setup">Set up profile ↗</Link>}</section></main>;
 const publicUrl=p.username?"/u/"+p.username:"/profile/setup";
 return <main className="profile-hub-page">
  <header className="profile-hub-top"><Link className="brand" href="/"><span className="brand-mark">F</span><span>FutureNet <b>Social</b></span></Link><Link href="/">Home feed ↗</Link></header>
  <section className="profile-hub-hero"><div className="profile-hub-cover"><span>YOUR FUTURENET SPACE</span></div><div className="profile-hub-main">
   <div className="profile-hub-avatar" style={p.avatar_url?{backgroundImage:'url("'+p.avatar_url+'")'}:undefined}>{p.avatar_url?null:initials(p.display_name)}</div>
   <div className="profile-hub-heading"><span>YOUR PROFILE</span><h1>{p.display_name}</h1><p>@{p.username??"username-not-set"}</p></div>
   <div className="profile-hub-actions"><Link className="profile-hub-secondary" href="/profile/setup">Edit profile</Link><Link className="profile-hub-primary" href={publicUrl}>View public profile ↗</Link></div>
   {p.bio&&<p className="profile-hub-bio">{p.bio}</p>}{notice&&<p className="profile-hub-footer" role="status">{notice}</p>}
   <div className="profile-hub-stats">{["Posts","Followers","Following"].map((label,i)=><div key={label}><strong>{stats[i]}</strong><span>{label}</span></div>)}</div>
  </div></section>
  <section className="profile-hub-grid">
   <Link className="profile-hub-tile" href="/profile/setup"><span>◉</span><strong>Personal details</strong><p>Update your name, username, photo, bio and website.</p><b>Manage profile ↗</b></Link>
   <Link className="profile-hub-tile" href="/creator-studio"><span>▣</span><strong>Creator Studio</strong><p>Track your real post and audience numbers in one place.</p><b>Open studio ↗</b></Link>
   <Link className="profile-hub-tile" href={publicUrl}><span>↗</span><strong>Public profile</strong><p>See how your profile appears to other members.</p><b>Preview profile ↗</b></Link>
   <Link className="profile-hub-tile" href="/settings"><span>⚙</span><strong>Settings</strong><p>Manage account access and review privacy information.</p><b>Open settings ↗</b></Link>
  </section><p className="profile-hub-footer">FutureNet Social · Your identity, your control.</p>
 </main>;
}