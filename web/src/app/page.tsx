"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatCount, navigation } from "@/lib/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type Profile={display_name:string;username:string|null;avatar_url:string|null};
type Post={id:string;user_id:string;content:string;media_path:string|null;media_mime_type:string|null;created_at:string;profiles:Profile|null;post_likes:{count:number}[];post_comments:{count:number}[]};
type Comment={id:string;content:string;created_at:string;profiles:Profile|null};
const trends=[{name:"BuildInPublic",posts:"New ideas"},{name:"CreatorTips",posts:"Creator community"},{name:"DesignEveryday",posts:"Design inspiration"}];
const initials=(name:string)=>name.trim().split(/\s+/).slice(0,2).map(x=>x[0]?.toUpperCase()??"").join("")||"FN";
const ago=(date:string)=>{const s=Math.max(0,Math.floor((Date.now()-new Date(date).getTime())/1000));return s<60?"just now":s<3600?`${Math.floor(s/60)}m ago`:s<86400?`${Math.floor(s/3600)}h ago`:`${Math.floor(s/86400)}d ago`;};

export default function HomePage(){
 const [posts,setPosts]=useState<Post[]>([]),[draft,setDraft]=useState("");
 const feedRefreshTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const [userId,setUserId]=useState(""),[profile,setProfile]=useState<Profile|null>(null),[likes,setLikes]=useState<string[]>([]),[followingIds,setFollowingIds]=useState<string[]>([]),[feedMode,setFeedMode]=useState<"for-you"|"following">("for-you"),[unreadNotifications,setUnreadNotifications]=useState(0);
 const [comments,setComments]=useState<Record<string,Comment[]>>({}),[commentText,setCommentText]=useState<Record<string,string>>({});
 const [openComments,setOpenComments]=useState<string[]>([]),[search,setSearch]=useState(""),[notice,setNotice]=useState("");
 const [openPostMenu,setOpenPostMenu]=useState<string|null>(null),[deletingPost,setDeletingPost]=useState<string|null>(null);
 const [loading,setLoading]=useState(true),[publishing,setPublishing]=useState(false),[commenting,setCommenting]=useState("");
 const configured=isSupabaseConfigured(),supabase=useMemo(()=>configured?createClient():null,[configured]);
 const loadFeed=useCallback(async()=>{
  if(!supabase){setLoading(false);return;}
  const {data:{user}}=await supabase.auth.getUser();
  let followedIds:string[]=[];
  if(user){
   const {data:follows,error:followError}=await supabase.from("follows").select("following_id").eq("follower_id",user.id);
   if(followError)setNotice("Following list refresh nahi ho saki.");
   else followedIds=(follows??[]).map(row=>row.following_id);
  }
  setUserId(user?.id??"");
  setFollowingIds(followedIds);
  const baseQuery=supabase.from("posts").select("id,user_id,content,media_path,media_mime_type,created_at,profiles!posts_user_id_fkey(display_name,username,avatar_url),post_likes(count),post_comments(count)").order("created_at",{ascending:false}).limit(40);
  const followedQuery=user&&[...followedIds,user.id].length
   ?supabase.from("posts").select("id,user_id,content,media_path,media_mime_type,created_at,profiles!posts_user_id_fkey(display_name,username,avatar_url),post_likes(count),post_comments(count)").in("user_id",[...new Set([...followedIds,user.id])]).order("created_at",{ascending:false}).limit(40)
   :Promise.resolve({data:[],error:null});
  const [{data,error},{data:followedData,error:followedError}]=await Promise.all([baseQuery,followedQuery]);
  if(error){setNotice("Feed load nahi ho saka. Database setup check karo.");setLoading(false);return;}
  if(followedError)setNotice("Following posts ka latest data load nahi ho saka.");
  const merged=new Map<string,Post>();
  for(const post of [...((data??[]) as unknown as Post[]),...((followedData??[]) as unknown as Post[])])merged.set(post.id,post);
  let rows=[...merged.values()].sort((a,b)=>new Date(b.created_at).getTime()-new Date(a.created_at).getTime());
  const requestedPostId=new URLSearchParams(window.location.search).get("post");
  if(requestedPostId&&!rows.some(post=>post.id===requestedPostId)){
   const {data:targetPost}=await supabase.from("posts").select("id,user_id,content,media_path,media_mime_type,created_at,profiles!posts_user_id_fkey(display_name,username,avatar_url),post_likes(count),post_comments(count)").eq("id",requestedPostId).maybeSingle();
   if(targetPost)rows=[targetPost as unknown as Post,...rows];
  }
  setPosts(rows);setLoading(false);
 },[supabase]);
 const refreshOpenComments=useCallback(async()=>{
  if(!supabase||!openComments.length)return;
  const results=await Promise.all(openComments.map(async id=>{
   const {data,error}=await supabase.from("post_comments").select("id,content,created_at,profiles!post_comments_user_id_fkey(display_name,username,avatar_url)").eq("post_id",id).order("created_at",{ascending:true}).limit(100);
   return error?null:[id,(data??[]) as unknown as Comment[]] as const;
  }));
  setComments(old=>{const next={...old};for(const result of results)if(result)next[result[0]]=result[1];return next;});
 },[supabase,openComments]);
 useEffect(()=>{let activeEffect=true;async function init(){
  if(!supabase){setLoading(false);return;}
  const {data:{user}}=await supabase.auth.getUser();if(!activeEffect)return;
  if(user){setUserId(user.id);
   const [{data:p},{data:l},{data:follows}]=await Promise.all([
    supabase.from("profiles").select("display_name,username,avatar_url").eq("id",user.id).maybeSingle(),
    supabase.from("post_likes").select("post_id").eq("user_id",user.id),
    supabase.from("follows").select("following_id").eq("follower_id",user.id)
   ]);
   if(activeEffect&&p)setProfile(p as Profile);if(activeEffect)setLikes((l??[]).map(x=>x.post_id));if(activeEffect)setFollowingIds((follows??[]).map(x=>x.following_id));
  }
  if(activeEffect)await loadFeed();
 }void init();return()=>{activeEffect=false};},[supabase,loadFeed]);

 useEffect(()=>{
  if(!supabase||!userId)return;
  let active=true;
  const refreshUnread=async()=>{
   const {count,error}=await supabase.from("notifications").select("id",{count:"exact",head:true}).eq("recipient_id",userId).is("read_at",null);
   if(active&&!error)setUnreadNotifications(count??0);
  };
  void refreshUnread();
  const refreshOnReturn=()=>{if(document.visibilityState==="visible")void refreshUnread();};
  window.addEventListener("focus",refreshOnReturn);
  document.addEventListener("visibilitychange",refreshOnReturn);
  const channel=supabase.channel("notifications:"+userId,{config:{private:true}})
   .on("postgres_changes",{event:"*",schema:"public",table:"notifications",filter:"recipient_id=eq."+userId},()=>{void refreshUnread();})
   .subscribe();
  return()=>{active=false;window.removeEventListener("focus",refreshOnReturn);document.removeEventListener("visibilitychange",refreshOnReturn);void supabase.removeChannel(channel);};
 },[supabase,userId]);

 useEffect(()=>{
  if(!supabase)return;
  const scheduleFeedRefresh=()=>{
   if(feedRefreshTimer.current)clearTimeout(feedRefreshTimer.current);
   feedRefreshTimer.current=setTimeout(()=>{void loadFeed();void refreshOpenComments();},250);
  };
  const channel=supabase.channel("feed-live")
   .on("postgres_changes",{event:"*",schema:"public",table:"posts"},scheduleFeedRefresh)
   .on("postgres_changes",{event:"*",schema:"public",table:"post_likes"},scheduleFeedRefresh)
   .on("postgres_changes",{event:"*",schema:"public",table:"post_comments"},scheduleFeedRefresh)
   .subscribe();
  return()=>{
   if(feedRefreshTimer.current)clearTimeout(feedRefreshTimer.current);
   void supabase.removeChannel(channel);
  };
 },[supabase,loadFeed,refreshOpenComments]);

 useEffect(()=>{
  if(loading||!posts.length)return;
  const requestedPostId=new URLSearchParams(window.location.search).get("post");
  if(!requestedPostId)return;
  const target=document.getElementById("post-"+requestedPostId);
  if(target){target.scrollIntoView({behavior:"smooth",block:"center"});target.classList.add("notification-target");}
 },[loading,posts]);
 const filtered=useMemo(()=>trends.filter(t=>t.name.toLowerCase().includes(search.toLowerCase())),[search]);
 const visiblePosts=useMemo(()=>{const ordered=[...posts].sort((a,b)=>{const aFollowed=followingIds.includes(a.user_id),bFollowed=followingIds.includes(b.user_id);return Number(bFollowed)-Number(aFollowed)||new Date(b.created_at).getTime()-new Date(a.created_at).getTime();});return feedMode==="following"?ordered.filter(post=>post.user_id===userId||followingIds.includes(post.user_id)):ordered;},[posts,followingIds,feedMode,userId]);
 async function publish(){
  const content=draft.trim();if(!content)return;
  if(!supabase||!userId){setNotice("Post share karne ke liye pehle sign in karo.");return;}
  setPublishing(true);const {error}=await supabase.from("posts").insert({user_id:userId,content});
  if(error)setNotice("Post publish nahi hui. Profile setup complete karke dobara try karo.");
  else{setDraft("");setNotice("Post FutureNet par publish ho gayi.");await loadFeed();}
  setPublishing(false);
 }

 async function sharePost(id:string,content:string){
  const url=window.location.origin+"/?post="+encodeURIComponent(id);
  try{
   if(navigator.share){
    await navigator.share({title:"FutureNet Social",text:content.slice(0,180),url});
    setNotice("Share action complete.");
   }else if(navigator.clipboard?.writeText){
    await navigator.clipboard.writeText(url);
    setNotice("Post link copied.");
   }else setNotice("Is browser mein sharing available nahi hai.");
  }catch(caught){
   if(caught instanceof Error&&caught.name==="AbortError")return;
   setNotice("Post link share nahi ho saka. Dobara try karo.");
  }
 }
 async function deletePost(post:Post){
  if(!supabase||post.user_id!==userId||deletingPost)return;
  const confirmed=window.confirm("Delete this post? This cannot be undone.");
  if(!confirmed)return;
  setDeletingPost(post.id);setNotice("");
  const {error}=await supabase.from("posts").delete().eq("id",post.id).eq("user_id",userId);
  if(error){setNotice("Post delete nahi hui. Dobara try karo.");setDeletingPost(null);return;}
  setPosts(current=>current.filter(item=>item.id!==post.id));
  setOpenPostMenu(null);
  if(post.media_path){
   const {error:cleanupError}=await supabase.storage.from("post-media").remove([post.media_path]);
   setNotice(cleanupError?"Post delete ho gayi, lekin photo file cleanup nahi ho saka.":"Post deleted.");
  }else setNotice("Post deleted.");
  setDeletingPost(null);
 }

 async function toggleLike(id:string){
  if(!supabase||!userId){setNotice("Appreciate karne ke liye sign in karo.");return;}
  const wasLiked=likes.includes(id);setLikes(old=>wasLiked?old.filter(x=>x!==id):[...old,id]);
  const result=wasLiked?await supabase.from("post_likes").delete().eq("post_id",id).eq("user_id",userId):await supabase.from("post_likes").insert({post_id:id,user_id:userId});
  if(result.error){setLikes(old=>wasLiked?[...old,id]:old.filter(x=>x!==id));setNotice("Like update nahi hua.");}else await loadFeed();
 }
 async function showComments(id:string){
  const opened=openComments.includes(id);setOpenComments(old=>opened?old.filter(x=>x!==id):[...old,id]);
  if(opened||!supabase||comments[id])return;
  const {data,error}=await supabase.from("post_comments").select("id,content,created_at,profiles!post_comments_user_id_fkey(display_name,username,avatar_url)").eq("post_id",id).order("created_at",{ascending:true}).limit(100);
  if(error){setNotice("Comments load nahi ho sake.");return;}setComments(old=>({...old,[id]:(data??[]) as unknown as Comment[]}));
 }
 async function sendComment(id:string){
  const content=(commentText[id]??"").trim();if(!content)return;
  if(!supabase||!userId){setNotice("Comment karne ke liye sign in karo.");return;}
  setCommenting(id);const {error}=await supabase.from("post_comments").insert({post_id:id,user_id:userId,content});
  if(error)setNotice("Comment publish nahi hua.");
  else{setCommentText(old=>({...old,[id]:""}));const {data}=await supabase.from("post_comments").select("id,content,created_at,profiles!post_comments_user_id_fkey(display_name,username,avatar_url)").eq("post_id",id).order("created_at",{ascending:true}).limit(100);setComments(old=>({...old,[id]:(data??[]) as unknown as Comment[]}));await loadFeed();}
  setCommenting("");
 }
 return <main className="app-shell">
  <header className="mobile-header"><Link className="brand" href="/"><span className="brand-mark">F</span><span>FutureNet <b>Social</b></span></Link><div className="mobile-header-actions"><Link className="header-auth-link" href={userId?"/profile":"/login"}>{userId?"Profile":"Sign in"}</Link><Link className="icon-button" href="/messages" aria-label="Open messages">✉</Link><Link className="icon-button" href={userId?"/notifications":"/login"} aria-label="Open notifications">♧{unreadNotifications>0&&<span className="notification-count">{unreadNotifications>99?"99+":unreadNotifications}</span>}</Link></div></header>
  <aside className="sidebar"><Link className="brand desktop-brand" href="/"><span className="brand-mark">F</span><span>FutureNet <b>Social</b></span></Link><div className="sidebar-label">YOUR SPACE</div><nav className="main-nav" aria-label="Main navigation">{navigation.map(item=>item.label==="Profile"?<Link key={item.label} className="nav-item" href={userId?"/profile":"/login"}><span className="nav-icon">{item.icon}</span>{item.label}</Link>:<Link key={item.label} className="nav-item" href={item.href}><span className="nav-icon">{item.icon}</span>{item.label}</Link>)}</nav><div className="sidebar-bottom"><Link className="mini-profile" href={userId?"/profile":"/login"}><div className="avatar mint" style={profile?.avatar_url?{backgroundImage:`url("${profile.avatar_url}")`}:undefined}>{profile?.avatar_url?null:initials(profile?.display_name??"Your profile")}</div><div><strong>{profile?.display_name??"Your profile"}</strong><span>{profile?.username?"@"+profile.username:userId?"Complete your profile":"Sign in to get started"}</span></div><span className="more">↗</span></Link><p className="sidebar-foot">A better space to be social.</p></div></aside>
  <section className="main-column"><div className="topline"><div><span className="eyebrow">YOUR COMMUNITY</span><h1>Your feed</h1><p className="home-subtitle">A place for ideas, creators and conversations.</p></div><div className="top-actions"><span className="preview-pill">EARLY ACCESS</span><Link className="header-auth-link" href={userId?"/profile/setup":"/login"}>{userId?"Profile":"Sign in"}</Link><Link className="icon-button" href={userId?"/notifications":"/login"} aria-label="Notifications">♧{unreadNotifications>0&&<span className="notification-count">{unreadNotifications>99?"99+":unreadNotifications}</span>}</Link></div></div>
   <section className="home-welcome"><div className="home-welcome-copy"><span className="home-welcome-kicker">WELCOME TO FUTURENET</span><h2>Good ideas deserve<br/>a place to grow.</h2><p>Discover people, share what matters, and build something together.</p></div><Link href="/explore" className="home-welcome-link">Explore creators <span>↗</span></Link><div className="home-welcome-art" aria-hidden="true"><span>F</span><i>✦</i><b>+</b></div></section>
   <div className="composer card"><div className="avatar mint" style={profile?.avatar_url?{backgroundImage:`url("${profile.avatar_url}")`}:undefined}>{profile?.avatar_url?null:initials(profile?.display_name??"Your profile")}</div><div className="composer-content"><label className="sr-only" htmlFor="post-draft">Write a post</label><textarea id="post-draft" value={draft} onChange={e=>setDraft(e.target.value.slice(0,2000))} placeholder={userId?"What would you like to share?":"Sign in to share your first post…"} rows={2} maxLength={2000}/><div className="composer-footer"><div className="composer-tools"><Link href="/create">▧ <small>Add photo</small></Link><span>▷ <small>Video (soon)</small></span></div><button className="primary-button" onClick={()=>void publish()} disabled={publishing||!draft.trim()}>{publishing?"Publishing…":"Share post"} <span>↗</span></button></div></div></div>
   {notice&&<p className="inline-notice" role="status">{notice}</p>}<div className="feed-heading"><h2>{feedMode==="following"?"Following":"For you"}</h2><button className="text-button" onClick={()=>{setLoading(true);void loadFeed()}}>Refresh feed ↻</button></div><div className="feed-filter" role="group" aria-label="Choose feed"><button type="button" className={feedMode==="for-you"?"active":""} onClick={()=>setFeedMode("for-you")}>For You</button><button type="button" className={feedMode==="following"?"active":""} onClick={()=>setFeedMode("following")}>Following</button></div>
   <div className="feed-list">{loading?<div className="post card"><p className="post-copy">Loading FutureNet feed…</p></div>:visiblePosts.length===0?<div className="post card empty-feed"><div className="empty-feed-icon">✦</div><h2>{feedMode==="following"?(followingIds.length===0?"You are not following anyone yet":"No posts from followed creators yet"):"Be the first to post."}</h2><p>{feedMode==="following"?"Explore creators and follow them to see their posts here.":"FutureNet ka real feed ready hai. Sign in karke apni pehli post share karo."}</p><Link className="primary-button empty-feed-link" href={feedMode==="following"?"/explore":userId?"/profile/setup":"/login"}>{feedMode==="following"?"Discover creators":userId?"Complete your profile":"Sign in to get started"} ↗</Link></div>:visiblePosts.map(post=>{
    const name=post.profiles?.display_name??"FutureNet member",liked=likes.includes(post.id),likeCount=post.post_likes?.[0]?.count??0,commentCount=post.post_comments?.[0]?.count??0;
    return <article id={"post-"+post.id} className="post card" key={post.id}><div className="post-header"><div className="avatar violet" style={post.profiles?.avatar_url?{backgroundImage:`url("${post.profiles.avatar_url}")`}:undefined}>{post.profiles?.avatar_url?null:initials(name)}</div><div className="post-author"><strong>{post.profiles?.username?<Link href={`/u/${post.profiles.username}`}>{name}</Link>:name}</strong><span>{post.profiles?.username?"@"+post.profiles.username:"@member"} · {ago(post.created_at)}</span></div>{post.user_id===userId&&<div className="post-menu-wrap"><button type="button" className="more-button" aria-label="Post options" aria-expanded={openPostMenu===post.id} onClick={()=>setOpenPostMenu(openPostMenu===post.id?null:post.id)}>···</button>{openPostMenu===post.id&&<div className="post-menu"><button type="button" onClick={()=>void deletePost(post)} disabled={deletingPost===post.id}>{deletingPost===post.id?"Deleting…":"Delete post"}</button></div>}</div>}</div><p className="post-copy">{post.content}</p>{post.media_path&&supabase&&(
     <div className="post-media">
      <img src={supabase.storage.from("post-media").getPublicUrl(post.media_path).data.publicUrl} alt={`Photo shared by ${name}`} loading="lazy" decoding="async"/>
     </div>
    )}<div className="post-stats"><span>{formatCount(likeCount)} appreciations</span><span>{formatCount(commentCount)} comments</span></div><div className="post-actions"><button className={liked?"post-action selected":"post-action"} onClick={()=>void toggleLike(post.id)}><span>{liked?"♥":"♡"}</span> Appreciate</button><button className="post-action" onClick={()=>void showComments(post.id)}><span>◯</span> Comment</button><button className="post-action" onClick={()=>void sharePost(post.id,post.content)}><span>↗</span> Share</button></div>
    {openComments.includes(post.id)&&<div className="comments-panel">{(comments[post.id]??[]).map(comment=><div className="comment-row" key={comment.id}><strong>{comment.profiles?.display_name??"Member"}</strong><span>{comment.content}</span></div>)}<div className="comment-compose"><input aria-label="Write a comment" value={commentText[post.id]??""} onChange={e=>setCommentText(old=>({...old,[post.id]:e.target.value.slice(0,1000)}))} placeholder={userId?"Write a comment…":"Sign in to comment"}/><button onClick={()=>void sendComment(post.id)} disabled={commenting===post.id||!(commentText[post.id]??"").trim()}>{commenting===post.id?"…":"Send"}</button></div></div>}</article>;
   })}</div><p className="demo-caption">FutureNet Social · Real text posts, appreciations and comments</p>
  </section>
  <aside className="right-column"><div className="search-box"><span>⌕</span><input aria-label="Search trends" placeholder="Search FutureNet" value={search} onChange={e=>setSearch(e.target.value)}/></div><section className="side-card ai-card"><div className="ai-orb">✦</div><span className="eyebrow">YOUR AI COMPANION</span><h2>Big ideas, less busywork.</h2><p>Your personal assistant will help plan content, prepare posts, and keep your creative work moving.</p><Link className="ai-button" href="/assistant">Meet your AI assistant <span>↗</span></Link><span className="coming-label">COMING IN A FUTURE STAGE</span></section><section className="side-card trends-card" id="explore"><div className="side-title"><h2>What&apos;s happening</h2><span>↗</span></div>{filtered.length?filtered.map((trend,i)=><button className="trend-row" key={trend.name} onClick={()=>setNotice(`Explore topic: #${trend.name} — topic discovery is next.`)}><span className="trend-number">0{i+1}</span><span><strong>#{trend.name}</strong><small>{trend.posts}</small></span><span className="trend-arrow">↗</span></button>):<p className="empty-search">No matching topics yet.</p>}<button className="show-more" onClick={()=>setSearch("")}>Show all topics</button></section><section className="side-card creator-card"><div className="creator-icon">▧</div><div><strong>Creator space</strong><p>Tools for your next big idea.</p></div><Link aria-label="Open creator studio" href="/creator-studio">↗</Link></section><footer className="right-footer">About · Guidelines · Privacy · Help<br/>© 2026 FutureNet Labs</footer></aside>
  <nav className="mobile-nav" aria-label="Mobile navigation">{navigation.map(item=>item.label==="Profile"?<Link key={item.label} className="mobile-nav-item" href={userId?"/profile":"/login"}><span>{item.icon}</span><small>{item.label}</small></Link>:<Link key={item.label} className="mobile-nav-item" href={item.href}><span>{item.icon}</span><small>{item.label}</small></Link>)}</nav>
 </main>;
}
