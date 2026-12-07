"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type Profile = { id:string; username:string|null; display_name:string; bio:string; avatar_url:string|null; website_url:string|null };
type Post = { id:string; content:string; media_path:string|null; media_mime_type:string|null; created_at:string; post_likes:{count:number}[]; post_comments:{count:number}[] };
type Connection = { id:string; username:string|null; display_name:string; avatar_url:string|null };
type FollowRow = { profiles:Connection|null };

function initials(name:string){return name.trim().split(/\s+/).slice(0,2).map(x=>x[0]?.toUpperCase()??"").join("")||"FN";}
function timeAgo(value:string){const seconds=Math.max(0,Math.floor((Date.now()-new Date(value).getTime())/1000));return seconds<60?"just now":seconds<3600?`${Math.floor(seconds/60)}m ago`:seconds<86400?`${Math.floor(seconds/3600)}h ago`:`${Math.floor(seconds/86400)}d ago`;}

export default function PublicProfilePage(){
 const params=useParams<{username:string}>();
 const username=(params.username??"").toLowerCase();
 const [profile,setProfile]=useState<Profile|null>(null),[posts,setPosts]=useState<Post[]>([]);
 const [postCount,setPostCount]=useState<number|string>(0),[viewerId,setViewerId]=useState(""),[isFollowing,setIsFollowing]=useState(false);
 const [followers,setFollowers]=useState<number|string>(0),[following,setFollowing]=useState<number|string>(0);
 const [listType,setListType]=useState<"followers"|"following"|null>(null),[connections,setConnections]=useState<Connection[]>([]),[listLoading,setListLoading]=useState(false);
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const configured=isSupabaseConfigured(),supabase=useMemo(()=>configured?createClient():null,[configured]);

 const profileId=profile?.id;
 useEffect(()=>{if(!supabase||!profileId||!viewerId||viewerId===profileId)return;let active=true;const refresh=async()=>{const {data,error}=await supabase.from("follows").select("follower_id").eq("follower_id",viewerId).eq("following_id",profileId).maybeSingle();if(active&&!error)setIsFollowing(Boolean(data));};const onFocus=()=>void refresh();window.addEventListener("focus",onFocus);document.addEventListener("visibilitychange",onFocus);return()=>{active=false;window.removeEventListener("focus",onFocus);document.removeEventListener("visibilitychange",onFocus);};},[supabase,profileId,viewerId]);

 useEffect(()=>{let active=true;async function load(){
  if(!supabase){setLoading(false);setNotice("Profile service abhi connected nahi hai.");return;}
  const [{data:auth},{data:found,error}]=await Promise.all([
   supabase.auth.getUser(),
   supabase.from("profiles").select("id,username,display_name,bio,avatar_url,website_url").eq("username",username).maybeSingle()
  ]);
  if(!active)return;
  if(auth.user)setViewerId(auth.user.id);
  if(error){setNotice("Profile load nahi ho paayi. Internet check karke dobara try karo.");setProfile(null);setLoading(false);return;}
  if(!found){setProfile(null);setLoading(false);return;}
  setProfile(found as Profile);
  const [postResult,followerResult,followingResult]=await Promise.all([
   supabase.from("posts").select("id,content,media_path,media_mime_type,created_at,post_likes(count),post_comments(count)",{count:"exact"}).eq("user_id",found.id).order("created_at",{ascending:false}).limit(50),
   supabase.from("follows").select("follower_id",{count:"exact",head:true}).eq("following_id",found.id),
   supabase.from("follows").select("following_id",{count:"exact",head:true}).eq("follower_id",found.id)
  ]);
  if(!active)return;
  if(postResult.error)setNotice("Posts load nahi ho sake.");
  if(followerResult.error||followingResult.error)setNotice("Kuch connection statistics load nahi ho sake.");
  setPosts((postResult.data??[]) as unknown as Post[]);setPostCount(postResult.error?"—":postResult.count??0);
  setFollowers(followerResult.error?"—":followerResult.count??0);setFollowing(followingResult.error?"—":followingResult.count??0);
  if(auth.user&&auth.user.id!==found.id){
   const {data:follow}=await supabase.from("follows").select("follower_id").eq("follower_id",auth.user.id).eq("following_id",found.id).maybeSingle();
   if(active)setIsFollowing(Boolean(follow));
  }
  if(active)setLoading(false);
 }void load();return()=>{active=false};},[supabase,username]);

 async function loadConnections(type:"followers"|"following"){
  if(!supabase||!profile)return;
  setListType(type);setListLoading(true);setConnections([]);
  const column=type==="followers"?"follower_id":"following_id";
  const relation=type==="followers"?"profiles!follows_follower_id_fkey":"profiles!follows_following_id_fkey";
  const {data,error}=await supabase.from("follows").select(`${column}, ${relation}(id,username,display_name,avatar_url)`).eq(type==="followers"?"following_id":"follower_id",profile.id).order("created_at",{ascending:false}).limit(100);
  if(error){setNotice("Connection list load nahi ho saki.");setListLoading(false);return;}
  setConnections(((data??[]) as unknown as FollowRow[]).map(row=>row.profiles).filter((item):item is Connection=>Boolean(item)));
  setListLoading(false);
 }

 async function toggleFollow(){
  if(!supabase||!profile)return;
  if(!viewerId){setNotice("Follow karne ke liye pehle sign in karo.");return;}
  if(viewerId===profile.id)return;
  setBusy(true);setNotice("");
  try{
   const result=isFollowing
    ?await supabase.from("follows").delete().eq("follower_id",viewerId).eq("following_id",profile.id)
    :await supabase.from("follows").insert({follower_id:viewerId,following_id:profile.id});
   if(result.error)setNotice("Follow status update nahi hua. Dobara try karo.");
   else{setIsFollowing(!isFollowing);setFollowers(value=>typeof value==="number"?Math.max(0,value+(isFollowing?-1:1)):value);}
  }catch{setNotice("Network issue ki wajah se status update nahi hua. Dobara try karo.");}
  finally{setBusy(false);}
 }

 if(loading)return <main className="public-profile-page"><div className="public-profile-card"><p>Profile load ho rahi hai…</p></div></main>;
 if(!profile)return <main className="public-profile-page"><div className="public-profile-card profile-not-found"><Link className="brand auth-brand" href="/"><span className="brand-mark">F</span><span>FutureNet <b>Social</b></span></Link><h1>{notice?"Profile load nahi ho paayi.":"Profile nahi mili."}</h1><p>{notice||"Username check karo ya FutureNet feed par wapas jao."}</p><Link className="primary-button" href="/">Back to home ↗</Link></div></main>;

 const ownProfile=viewerId===profile.id;
 const website=profile.website_url&&/^https?:\/\//i.test(profile.website_url)?profile.website_url:null;
 return <main className="public-profile-page">
  <div className="public-profile-wrap">
   <header className="public-profile-top"><Link className="brand" href="/"><span className="brand-mark">F</span><span>FutureNet <b>Social</b></span></Link><Link className="header-auth-link" href="/">Home feed</Link></header>
   <section className="public-profile-card">
    <div className="public-profile-cover"><span>FUTURENET COMMUNITY</span></div>
    <div className="public-profile-main">
     <div className="public-profile-avatar" style={profile.avatar_url?{backgroundImage:`url("${profile.avatar_url}")`}:undefined}>{profile.avatar_url?null:initials(profile.display_name)}</div>
     <div className="public-profile-actions">{ownProfile?<Link className="profile-edit-button" href="/profile/setup">Edit profile ↗</Link>:<button className="profile-edit-button" onClick={()=>void toggleFollow()} disabled={busy}>{busy?"Please wait…":isFollowing?"Following ✓":"Follow +"}</button>}</div>
     <h1>{profile.display_name}</h1><p className="public-profile-username">@{profile.username}</p>
     {profile.bio&&<p className="public-profile-bio">{profile.bio}</p>}
     {website&&<a className="public-profile-website" href={website} target="_blank" rel="noreferrer">{website}</a>}
     <div className="public-profile-stats"><div><strong>{postCount}</strong><span>Posts</span></div><button type="button" onClick={()=>void loadConnections("followers")}><strong>{followers}</strong><span>Followers</span></button><button type="button" onClick={()=>void loadConnections("following")}><strong>{following}</strong><span>Following</span></button></div>
     {notice&&<p className="inline-notice" role="status">{notice}</p>}
    </div>
   </section>
   {listType&&<section className="connections-panel" aria-label={listType}><div className="connections-heading"><h2>{listType==="followers"?"Followers":"Following"}</h2><button type="button" onClick={()=>setListType(null)} aria-label="Close list">×</button></div>{listLoading?<p className="connections-empty">Loading…</p>:connections.length===0?<p className="connections-empty">Abhi yahan koi nahi hai.</p>:connections.map(person=><Link className="connection-row" href={person.username? `/u/${person.username}` : "#"} key={person.id} onClick={()=>setListType(null)}><div className="connection-avatar" style={person.avatar_url?{backgroundImage:`url("${person.avatar_url}")`}:undefined}>{person.avatar_url?null:initials(person.display_name)}</div><div><strong>{person.display_name}</strong><span>@{person.username??"member"}</span></div><span className="connection-arrow">↗</span></Link>)}</section>}
   <section className="public-profile-posts"><div className="feed-heading"><h2>Posts</h2><span>Latest from @{profile.username}</span></div>
    {posts.length===0?<div className="post card empty-feed"><div className="empty-feed-icon">✦</div><h2>No posts yet.</h2><p>Jab yahan posts share hongi, sab yahin dikhenगी.</p></div>:posts.map(post=><article className="post card public-user-post" key={post.id}><div className="post-header"><div className="avatar violet" style={profile.avatar_url?{backgroundImage:`url("${profile.avatar_url}")`}:undefined}>{profile.avatar_url?null:initials(profile.display_name)}</div><div className="post-author"><strong>{profile.display_name}</strong><span>@{profile.username} · {timeAgo(post.created_at)}</span></div></div><p className="post-copy">{post.content}</p>{post.media_path&&supabase&&(
      <div className="post-media">
       <img src={supabase.storage.from("post-media").getPublicUrl(post.media_path).data.publicUrl} alt={`Photo shared by ${profile.display_name}`} loading="lazy" decoding="async"/>
      </div>
     )}<div className="post-stats"><span>{post.post_likes?.[0]?.count??0} appreciations</span><span>{post.post_comments?.[0]?.count??0} comments</span></div></article>)}
   </section>
   <p className="public-profile-footer">FutureNet Social · A better space to be social.</p>
  </div>
 </main>;
}
