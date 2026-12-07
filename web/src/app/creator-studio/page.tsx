"use client";
/* eslint-disable @next/next/no-img-element -- Supabase public post images use a runtime URL. */
import Link from "next/link";
import {useCallback,useEffect,useRef,useState} from "react";
import {useRouter} from "next/navigation";
import {createClient,isSupabaseConfigured} from "@/lib/supabase/client";
type Profile={username:string|null;display_name:string;avatar_url:string|null};
type Post={id:string;content:string;media_path:string|null;media_mime_type:string|null;created_at:string;post_likes:{count:number}[];post_comments:{count:number}[]};
const postMediaUrl=(path:string)=>createClient().storage.from("post-media").getPublicUrl(path).data.publicUrl;
const compact=(n:number|string)=>typeof n==="string"?n:n>=1e6?(n/1e6).toFixed(1)+"M":n>=1e3?(n/1e3).toFixed(1)+"K":String(n);
export default function CreatorStudioPage(){
 const router=useRouter();const [profile,setProfile]=useState<Profile|null>(null);const [posts,setPosts]=useState<Post[]>([]);
 const [stats,setStats]=useState<(number|string)[]>([0,0,0,0,0]);const [audienceHistory,setAudienceHistory]=useState<number[]>([0,0,0,0]);const [loading,setLoading]=useState(true);const [refreshing,setRefreshing]=useState(false);const [notice,setNotice]=useState("");const [postsError,setPostsError]=useState(false);
 const inFlight=useRef(false);const active=useRef(true);
 const loadDashboard=useCallback(async(quiet=false)=>{
  if(inFlight.current)return;inFlight.current=true;
  if(quiet)setRefreshing(true);else setLoading(true);
  try{
   if(!isSupabaseConfigured()){setNotice("Account service abhi connected nahi hai.");return;}
   const db=createClient();const {data:{user},error:authError}=await db.auth.getUser();
   if(!active.current)return;if(authError)throw authError;
   if(!user){router.replace("/login");return;}
   const [p,recent,followers,following,appreciations,comments]=await Promise.all([
    db.from("profiles").select("username,display_name,avatar_url").eq("id",user.id).maybeSingle(),
    db.from("posts").select("id,content,media_path,media_mime_type,created_at,post_likes(count),post_comments(count)",{count:"exact"}).eq("user_id",user.id).order("created_at",{ascending:false}).limit(20),
    db.from("follows").select("follower_id",{count:"exact",head:true}).eq("following_id",user.id),
    db.from("follows").select("following_id",{count:"exact",head:true}).eq("follower_id",user.id),
    db.from("post_likes").select("post_id,posts!inner(user_id)",{count:"exact",head:true}).eq("posts.user_id",user.id),
    db.from("post_comments").select("post_id,posts!inner(user_id)",{count:"exact",head:true}).eq("posts.user_id",user.id)
   ]);
   const now=Date.now();
   const weekQueries=await Promise.all([0,1,2,3].map(index=>{
    const start=new Date(now-(4-index)*7*24*60*60*1000).toISOString();
    const end=new Date(now-(3-index)*7*24*60*60*1000).toISOString();
    return db.from("follows").select("follower_id",{count:"exact",head:true}).eq("following_id",user.id).gte("created_at",start).lt("created_at",end);
   }));
   if(!active.current)return;
   if(p.error){setNotice("Profile details load nahi ho paaye. Refresh karke dobara try karo.");return;}
   if(!p.data){router.replace("/profile/setup");return;}
   setProfile(p.data as Profile);setPostsError(Boolean(recent.error));setPosts((recent.data??[]) as unknown as Post[]);
   setStats([recent.error?"—":recent.count??0,followers.error?"—":followers.count??0,following.error?"—":following.count??0,appreciations.error?"—":appreciations.count??0,comments.error?"—":comments.count??0]);
   const weekly=weekQueries.map(result=>result.error?-1:result.count??0);
   setAudienceHistory(weekly);
   setNotice(recent.error||followers.error||following.error||appreciations.error||comments.error||weekQueries.some(result=>result.error)?"Kuch creator statistics abhi load nahi ho paaye.":"");
  }catch{if(active.current)setNotice("Network issue ki wajah se Creator Studio refresh nahi ho saka.");}
  finally{inFlight.current=false;if(active.current){setLoading(false);setRefreshing(false);}}
 },[router]);
 useEffect(()=>{
  active.current=true;void Promise.resolve().then(()=>loadDashboard());
  const refreshOnReturn=()=>{if(document.visibilityState==="visible")void loadDashboard(true);};
  window.addEventListener("focus",refreshOnReturn);document.addEventListener("visibilitychange",refreshOnReturn);
  return()=>{active.current=false;window.removeEventListener("focus",refreshOnReturn);document.removeEventListener("visibilitychange",refreshOnReturn);};
 },[loadDashboard]);
 if(loading)return <main className="creator-studio-page"><p className="creator-studio-loading">Preparing your studio…</p></main>;
 return <main className="creator-studio-page">
  <header className="creator-studio-top"><Link className="brand" href="/"><span className="brand-mark">F</span><span>FutureNet <b>Social</b></span></Link><div className="creator-studio-header-actions"><button type="button" onClick={()=>void loadDashboard(true)} disabled={refreshing}>{refreshing?"Refreshing…":"Refresh data ↻"}</button><Link href="/profile">← Your profile</Link></div></header>
  <section className="creator-studio-heading"><span>FUTURENET FOR CREATORS</span><h1>Creator Studio.</h1><p>Your work, your audience, your progress — in one place.</p></section>
  {notice&&<p className="creator-studio-notice" role="status">{notice}</p>}
  {!profile&&notice&&<Link className="creator-studio-back" href="/profile">Return to your profile ↗</Link>}
  {profile&&<section className="creator-studio-identity"><div className="creator-studio-avatar" style={profile.avatar_url?{backgroundImage:'url("'+profile.avatar_url+'")'}:undefined}>{profile.avatar_url?null:profile.display_name.slice(0,1).toUpperCase()}</div><div><strong>{profile.display_name}</strong><span>@{profile.username??"member"}</span></div><Link href="/profile/setup">Edit profile ↗</Link></section>}
  {profile&&<>
  <section className="creator-studio-metrics"><article><span>Published posts</span><strong>{compact(stats[0])}</strong><small>All time</small></article><article><span>Followers</span><strong>{compact(stats[1])}</strong><small>Current audience</small></article><article><span>Following</span><strong>{compact(stats[2])}</strong><small>People you follow</small></article><article><span>Appreciations</span><strong>{compact(stats[3])}</strong><small>Across your posts</small></article><article><span>Comments</span><strong>{compact(stats[4])}</strong><small>Across your posts</small></article></section>
  <section className="creator-studio-section creator-studio-audience"><div className="creator-studio-section-head"><div><span>AUDIENCE GROWTH</span><h2>New followers · 28 days</h2></div><strong>{audienceHistory.some(n=>n<0)?"—":compact(audienceHistory.reduce((sum,n)=>sum+n,0))} new</strong></div><div className="creator-studio-growth" role="img" aria-label={"New followers over four weeks: "+audienceHistory.map((n,i)=>"week "+(i+1)+", "+(n<0?"unavailable":n)).join("; ")}>{audienceHistory.map((count,index)=><div className="creator-studio-growth-week" key={index}><strong>{compact(count<0?"—":count)}</strong><div className="creator-studio-growth-track"><span style={{height:Math.max(8,Math.max(0,count)/Math.max(...audienceHistory.map(n=>Math.max(0,n)),1)*100)+"%"}}/></div><small>Week {index+1}</small></div>)}</div><p className="creator-studio-growth-note">Based on follow dates saved in FutureNet. This is new followers, not total audience change.</p></section>
  <section className="creator-studio-section creator-studio-top-posts"><div className="creator-studio-section-head"><div><span>CONTENT INSIGHTS</span><h2>Top-performing posts</h2></div><small>Among your latest 20 posts · appreciations + comments</small></div>{postsError?<p className="creator-studio-growth-note">Engagement data is currently unavailable.</p>:posts.length===0?<p className="creator-studio-growth-note">Your first post will appear here when published.</p>:<div className="creator-studio-ranking">{[...posts].sort((a,b)=>((b.post_likes?.[0]?.count??0)+(b.post_comments?.[0]?.count??0))-((a.post_likes?.[0]?.count??0)+(a.post_comments?.[0]?.count??0))).slice(0,3).map((post,index)=>{const likes=post.post_likes?.[0]?.count??0;const comments=post.post_comments?.[0]?.count??0;const total=likes+comments;const max=Math.max(1,...posts.map(item=>(item.post_likes?.[0]?.count??0)+(item.post_comments?.[0]?.count??0)));return <article className="creator-studio-ranking-item" key={post.id}><div className="creator-studio-ranking-top"><b>#{index+1}</b><time>{new Date(post.created_at).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}</time><strong>{compact(total)} interactions</strong></div><p>{post.content||"Media post"}</p><div className="creator-studio-ranking-track"><span style={{width:(total/max*100)+"%"}}/></div><small>{compact(likes)} appreciations · {compact(comments)} comments</small></article>;})}</div>}</section>
  <section className="creator-studio-section"><div className="creator-studio-section-head"><div><span>YOUR CONTENT</span><h2>Recent posts</h2></div><Link href="/create">Create a post ↗</Link></div>
   {postsError?<div className="creator-studio-empty" role="alert"><strong>Posts could not be loaded.</strong><p>Please refresh the page and try again. Your posts have not been deleted.</p></div>:posts.length===0?<div className="creator-studio-empty"><strong>Your creator journey starts here.</strong><p>Share your first text post and it will appear here.</p><Link href="/create">Create a post ↗</Link></div>:<div className="creator-studio-posts">{posts.slice(0,5).map(post=><article key={post.id}><div><span>{new Date(post.created_at).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</span><p>{post.content}</p>{post.media_path&&<img className="creator-studio-media" src={postMediaUrl(post.media_path)} alt="Photo attached to your post" loading="lazy" decoding="async"/>}</div><div className="creator-studio-post-stats"><span>{post.post_likes?.[0]?.count??0} appreciations</span><span>{post.post_comments?.[0]?.count??0} comments</span></div></article>)}</div>}
  </section>
  <section className="creator-studio-tools"><div><span>CONTENT WORKFLOW</span><h2>Plan your next post.</h2><p>Keep content ideas, dates and progress organised in your private calendar.</p></div><Link href="/creator-studio/calendar">Open content calendar ↗</Link></section>
  <p className="creator-studio-footer">Only live database numbers are shown. Views, reach and earnings are not displayed until those systems exist.</p>
  </>}
 </main>;
}