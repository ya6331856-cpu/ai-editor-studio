"use client";
import Link from "next/link";
import {useCallback,useEffect,useState} from "react";
import {createClient,isSupabaseConfigured} from "@/lib/supabase/client";
type Profile={display_name:string;username:string|null;avatar_url:string|null};
type Post={id:string;user_id:string;content:string;created_at:string;profiles:Profile|null;post_likes:{count:number}[];post_comments:{count:number}[]};
const initials=(s:string)=>s.trim().split(/\s+/).slice(0,2).map(x=>x[0]?.toUpperCase()??"").join("")||"FN";
const ago=(v:string)=>{const m=Math.max(0,Math.floor((Date.now()-new Date(v).getTime())/60000));return m<1?"Just now":m<60?m+"m ago":m<1440?Math.floor(m/60)+"h ago":Math.floor(m/1440)+"d ago"};
export default function ExplorePage(){
 const [query,setQuery]=useState(""),[posts,setPosts]=useState<Post[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState("");
 const load=useCallback(async(term:string)=>{setLoading(true);setError("");if(!isSupabaseConfigured()){setPosts([]);setError("Explore ko load karne ke liye account service configure hona zaroori hai.");setLoading(false);return;}
  const db=createClient();let request=db.from("posts").select("id,user_id,content,created_at,profiles!posts_user_id_fkey(display_name,username,avatar_url),post_likes(count),post_comments(count)").order("created_at",{ascending:false}).limit(50);
  if(term.trim())request=request.ilike("content","%"+term.trim().replace(/[%_]/g,"\\$&")+"%");
  const {data,error:loadError}=await request;if(loadError){setError("Posts abhi load nahi ho paaye. Thodi der baad try karo.");setPosts([]);}else setPosts((data??[]) as unknown as Post[]);setLoading(false);
 },[]);
 useEffect(()=>{let cancelled=false;async function initialLoad(){await Promise.resolve();if(!isSupabaseConfigured()){if(!cancelled){setError("Explore ko load karne ke liye account service configure hona zaroori hai.");setLoading(false);}return;}const db=createClient();const {data,error:loadError}=await db.from("posts").select("id,user_id,content,created_at,profiles!posts_user_id_fkey(display_name,username,avatar_url),post_likes(count),post_comments(count)").order("created_at",{ascending:false}).limit(50);if(cancelled)return;if(loadError){setError("Posts abhi load nahi ho paaye. Thodi der baad try karo.");setPosts([]);}else setPosts((data??[]) as unknown as Post[]);setLoading(false);}void initialLoad();return()=>{cancelled=true};},[]);
 return <main className="discovery-page">
  <header className="discovery-top"><Link className="brand" href="/"><span className="brand-mark">F</span><span>FutureNet <b>Social</b></span></Link><nav className="route-nav" aria-label="Main navigation"><Link href="/">Home</Link><Link href="/explore">Explore</Link><Link href="/create">Create</Link><Link href="/messages">Messages</Link><Link href="/profile">Profile</Link></nav></header>
  <section className="discovery-hero"><span className="discovery-kicker">DISCOVER FUTURENET</span><h1>Find ideas.<br/>Find your people.</h1><p>Explore public posts and conversations shared by the FutureNet community.</p>
   <form className="discovery-search" onSubmit={e=>{e.preventDefault();void load(query);}}><span>⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search words in public posts…" aria-label="Search public posts"/><button type="submit">Search</button></form>
   <div className="discovery-chips"><button onClick={()=>{setQuery("");void load("");}}>Latest posts</button><span>Public community</span><span>Text posts</span></div>
  </section>
  <section className="discovery-results"><div className="discovery-section-head"><div><span>COMMUNITY FEED</span><h2>{query.trim()?"Search results":"Explore posts"}</h2></div><small>{loading?"Loading…":posts.length+" posts"}</small></div>
   {error&&<p className="discovery-error" role="status">{error}</p>}
   {loading?<div className="discovery-empty">Finding conversations…</div>:posts.length===0?<div className="discovery-empty"><strong>No posts found yet.</strong><p>Try another word, or be the first to share something with the community.</p><Link href="/create">Create a post ↗</Link></div>:<div className="discovery-post-list">{posts.map(post=>{const name=post.profiles?.display_name??"FutureNet member";return <article className="discovery-post" key={post.id}><div className="discovery-post-author"><div className="discovery-avatar" style={post.profiles?.avatar_url?{backgroundImage:'url("'+post.profiles.avatar_url+'")'}:undefined}>{post.profiles?.avatar_url?null:initials(name)}</div><div><strong>{post.profiles?.username?<Link href={"/u/"+post.profiles.username}>{name}</Link>:name}</strong><span>{post.profiles?.username?"@"+post.profiles.username:"@member"} · {ago(post.created_at)}</span></div></div><p>{post.content}</p><footer><span>{post.post_likes?.[0]?.count??0} appreciations</span><span>{post.post_comments?.[0]?.count??0} comments</span><Link href="/">Join conversation ↗</Link></footer></article>})}</div>}
  </section><p className="discovery-footer">FutureNet Social · Discover what the community is sharing.</p>
 </main>;
}