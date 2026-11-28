'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertCircle, ArrowUpRight, BarChart3, CheckCircle2, Clapperboard,
  Clock3, ExternalLink, Eye, FileText, Film, History, LayoutDashboard,
  ListVideo, MessageCircle, Play, Plus, RefreshCcw, Settings, Share2,
  Sparkles, Upload, Users, Video, WandSparkles, Youtube
} from 'lucide-react';

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '');
function apiFetch(path: string, init: RequestInit = {}) {
  const method = (init.method || 'GET').toUpperCase();
  const headers = new Headers(init.headers);
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) headers.set('X-Studio-Request', '1');
  return fetch(`${API_BASE}${path}`, { ...init, headers, credentials: 'include' });
}
const navItems = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'studio', label: 'AI Video Studio', icon: WandSparkles },
  { id: 'shorts', label: 'My Shorts', icon: Film },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'activity', label: 'Activity history', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

type YouTubeStatus = {
  configured: boolean;
  connected: boolean;
  message: string;
};
type DashboardData = {
  channel: {
    channel_id: string;
    channel_title: string;
    channel_thumbnail?: string;
    subscriber_count: number;
    subscriber_count_hidden: boolean;
    channel_total_views: number;
    channel_total_uploads: number;
    total_channel_shorts: number;
    shorts_count_is_complete: boolean;
    shorts_count_note: string;
  };
  shorts: {
    lifetime: Record<string, number>;
    recent: Record<string, number>;
    recent_days: number;
    daily: Array<{ date: string; views: number; engaged_views: number }>;
    top_videos: Array<{
      video_id: string;
      title?: string;
      thumbnail?: string;
      youtube_url?: string;
      published_at?: string;
      analytics_views: number;
      engaged_views: number;
      likes?: number;
      comments?: number;
      shares?: number;
      watch_time_minutes?: number;
    }>;
    shorts_in_top_report: number;
    top_shorts_may_be_capped: boolean;
    metric_note: string;
  };
  recent_uploads: Array<{
    video_id: string;
    title: string;
    thumbnail?: string;
    published_at?: string;
    views: number;
    likes: number;
    comments: number;
    youtube_url: string;
  }>;
  personal_studio: {
    projects_created: number;
    shorts_uploaded_via_studio: number;
  };
};
type Project = {
  id: number;
  title: string;
  status: string;
  word_count: number;
  estimated_seconds: number;
  created_at: string;
};
type ActivityEvent = {
  id: number;
  event_type: string;
  title: string;
  reference_id?: string;
  created_at: string;
};
type Capabilities = {
  ffmpeg: { available: boolean; path?: string | null; ffprobe_available?: boolean };
  local_language_model: { configured: boolean; model?: string | null; base_url?: string };
  image_workflow: { configured: boolean; endpoint_configured: boolean; checkpoint_configured?: boolean };
  voice?: { configured: boolean; piper_available?: boolean; model_configured?: boolean };
  render_ready?: boolean;
  paid_ai_services_enabled: boolean;
};
type RenderJob = {
  id: number;
  project_id: number;
  status: 'queued' | 'running' | 'completed' | 'failed';
  progress: number;
  current_step: string;
  error_message?: string | null;
};

const fmt = (value?: number | null) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Number(value || 0));
const dateLabel = (value?: string) => value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Date unavailable';

export default function Home() {
  const [activePage, setActivePage] = useState('overview');
  const [authState, setAuthState] = useState<{ password_required: boolean; authenticated: boolean } | null>(null);
  const [loginPassword, setLoginPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [youtubeStatus, setYoutubeStatus] = useState<YouTubeStatus | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [connectLoading, setConnectLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [script, setScript] = useState('');
  const [style, setStyle] = useState('Storytelling');
  const [characterName, setCharacterName] = useState('');
  const [characterAppearance, setCharacterAppearance] = useState('');
  const [characterClothing, setCharacterClothing] = useState('');
  const [characterIdentifiers, setCharacterIdentifiers] = useState('');
  const [planning, setPlanning] = useState(false);
  const [useLocalAI, setUseLocalAI] = useState<boolean | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDescription, setUploadDescription] = useState('');
  const [uploadTags, setUploadTags] = useState('');
  const [uploadMadeForKids, setUploadMadeForKids] = useState('');
  const [uploadPrivacy, setUploadPrivacy] = useState('private');
  const [uploading, setUploading] = useState(false);
  const [plan, setPlan] = useState<any>(null);
  const [renderJob, setRenderJob] = useState<RenderJob | null>(null);
  const [rendering, setRendering] = useState(false);
  const words = script.trim() ? script.trim().split(/\s+/).length : 0;

  const loadStatus = useCallback(async () => {
    const response = await apiFetch('/api/youtube/status', { cache: 'no-store' });
    if (!response.ok) throw new Error('Could not read YouTube connection status. Make sure the backend is running.');
    const data = await response.json();
    setYoutubeStatus(data);
    return data as YouTubeStatus;
  }, []);

  const loadProjects = useCallback(async () => {
    const response = await apiFetch('/api/projects', { cache: 'no-store' });
    if (response.ok) {
      const data = await response.json();
      setProjects(data.projects || []);
    }
  }, []);

  const loadActivity = useCallback(async () => {
    const response = await apiFetch('/api/activity', { cache: 'no-store' });
    if (response.ok) {
      const data = await response.json();
      setEvents(data.events || []);
    }
  }, []);

  const loadCapabilities = useCallback(async () => {
    const response = await apiFetch('/api/studio/capabilities', { cache: 'no-store' });
    if (response.ok) {
      const data = await response.json();
      setCapabilities(data);
      setUseLocalAI(current => current === null ? Boolean(data.local_language_model?.configured) : current);
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    const response = await apiFetch('/api/youtube/dashboard?days=28', { cache: 'no-store' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || 'Unable to load YouTube analytics.');
    setDashboard(data);
  }, []);

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    setError('');
    try {
      const authResponse = await apiFetch('/api/auth/status', { cache: 'no-store' });
      const auth = await authResponse.json();
      setAuthState(auth);
      if (auth.password_required && !auth.authenticated) {
        setDashboard(null);
        setPageLoading(false);
        return;
      }
      const status = await loadStatus();
      await Promise.all([loadProjects(), loadActivity(), loadCapabilities()]);
      if (status.connected) await loadDashboard();
      else setDashboard(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not refresh creator data.');
    } finally {
      setRefreshing(false);
      setPageLoading(false);
    }
  }, [loadStatus, loadProjects, loadActivity, loadCapabilities, loadDashboard]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('youtube') === 'connected') setNotice('YouTube channel connected. Your creator dashboard is ready to refresh.');
    if (params.get('youtube') === 'denied') setError('YouTube connection was cancelled.');
    refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    if (!renderJob || renderJob.status === 'completed' || renderJob.status === 'failed') return;
    const timer = window.setInterval(async () => {
      try {
        const response = await apiFetch(`/api/render-jobs/${renderJob.id}`, { cache: 'no-store' });
        if (!response.ok) return;
        const data = await response.json();
        setRenderJob(data.job);
        if (data.job.status === 'completed') {
          setNotice('Your vertical MP4 is ready to download.');
          await Promise.all([loadProjects(), loadActivity()]);
        } else if (data.job.status === 'failed') {
          setError(data.job.error_message || 'Local video rendering failed.');
        }
      } catch {
        // Keep the last known render status and retry on the next poll.
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [renderJob?.id, renderJob?.status, loadProjects, loadActivity]);


  async function loginToStudio(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginBusy(true);
    setLoginError('');
    try {
      const response = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: loginPassword }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Studio login failed.');
      setLoginPassword('');
      setAuthState(data);
      await refreshAll();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Could not sign in.');
    } finally {
      setLoginBusy(false);
    }
  }

  async function connectYouTube() {
    setConnectLoading(true);
    setError('');
    try {
      const response = await apiFetch('/api/youtube/connect', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'YouTube connection is not configured yet.');
      window.location.href = data.authorization_url;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start YouTube connection.');
      setConnectLoading(false);
    }
  }

  async function disconnectYouTube() {
    if (!window.confirm('Remove this studio’s saved YouTube connection?')) return;
    try {
      const response = await apiFetch('/api/youtube/disconnect', { method: 'POST' });
      if (!response.ok) throw new Error('Could not remove the YouTube connection.');
      setDashboard(null);
      await loadStatus();
      setNotice('YouTube connection removed from this studio.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Disconnect failed.');
    }
  }

  async function openProject(project: Project) {
    setError('');
    setNotice('');
    try {
      const response = await apiFetch(`/api/projects/${project.id}`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Could not open this saved project.');
      const savedPlan = data.storyboard || {};
      const character = savedPlan.characters?.[0];
      setTitle(data.title || project.title);
      setUploadTitle(data.title || project.title);
      setScript(data.script || '');
      setStyle(savedPlan.style || 'Storytelling');
      setCharacterName(character?.name || '');
      setCharacterAppearance(character?.appearance || '');
      setCharacterClothing(character?.clothing || '');
      setCharacterIdentifiers(character?.identifiers || '');
      setUseLocalAI(savedPlan.director_mode === 'ollama_local_ai');
      setPlan({ ...savedPlan, project_id: data.id, project_title: data.title || project.title });
      setRenderJob(null);
      setNotice('Saved script and storyboard loaded. You can review it or queue another render.');
      setActivePage('studio');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open the saved project.');
    }
  }

  async function createStoryboard() {
    if (!title.trim() || script.trim().length < 20) {
      setError('Add a project title and paste a script of at least 20 characters.');
      return;
    }
    setPlanning(true);
    setError('');
    setNotice('');
    setPlan(null);
    setRenderJob(null);
    try {
      const response = await apiFetch('/api/projects/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          script,
          style: style.toLowerCase(),
          aspect_ratio: '9:16',
          use_local_ai: Boolean(useLocalAI),
          characters: characterName.trim() ? [{
            name: characterName.trim(),
            appearance: characterAppearance || 'Appearance details to be completed',
            clothing: characterClothing,
            identifiers: characterIdentifiers,
          }] : [],
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail?.[0]?.msg || data.detail || 'Could not create the storyboard.');
      setPlan(data);
      setUploadTitle(title);
      setNotice(data.director_mode === 'ollama_local_ai' ? 'Your local AI generated the storyboard and saved it to your studio.' : 'Storyboard saved. This is a rule-based preview; enable Local AI in the form after configuring Ollama.');
      await loadProjects();
      await loadActivity();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach the studio backend.');
    } finally {
      setPlanning(false);
    }
  }

  async function queueRender() {
    if (!plan?.project_id) return;
    setRendering(true);
    setError('');
    try {
      const response = await apiFetch(`/api/projects/${plan.project_id}/render`, { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Could not queue the local render job.');
      setRenderJob(data.job);
      setNotice('Local AI image, narration and video-render job queued.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not queue the video render.');
    } finally {
      setRendering(false);
    }
  }

  async function uploadShort() {
    if (!uploadFile || !uploadTitle.trim() || !uploadMadeForKids) {
      setError('Choose a finished video, enter its title, and declare its audience.');
      return;
    }
    if (uploadPrivacy === 'public' && !window.confirm('Publish this Short publicly on your YouTube channel now?')) return;
    setUploading(true);
    setError('');
    setNotice('');
    try {
      const form = new FormData();
      form.append('file', uploadFile);
      form.append('title', uploadTitle.trim());
      form.append('description', uploadDescription);
      form.append('tags', uploadTags);
      form.append('made_for_kids', uploadMadeForKids);
      form.append('tags', uploadTags);
      form.append('privacy_status', uploadPrivacy);
      form.append('made_for_kids', uploadMadeForKids);
      const response = await apiFetch('/api/youtube/upload', { method: 'POST', body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'YouTube upload failed.');
      setNotice(`Uploaded to YouTube: ${data.title}`);
      setUploadFile(null);
      setUploadTitle('');
      setUploadDescription('');
      setUploadTags('');
      setUploadMadeForKids('');
      await Promise.all([loadDashboard(), loadActivity()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  async function uploadRenderedShort(jobId: number) {
    const titleToUse = uploadTitle.trim() || title.trim();
    if (!titleToUse || !uploadMadeForKids) {
      setError('Enter a YouTube title and declare whether the video is made for kids.');
      return;
    }
    if (!youtubeStatus?.connected) {
      setError('Connect your YouTube channel before publishing this rendered Short.');
      return;
    }
    if (uploadPrivacy === 'public' && !window.confirm('Publish this AI-rendered Short publicly on your YouTube channel now?')) return;
    setUploading(true);
    setError('');
    setNotice('');
    try {
      const form = new FormData();
      form.append('title', titleToUse);
      form.append('description', uploadDescription);
      form.append('tags', uploadTags);
      form.append('privacy_status', uploadPrivacy);
      form.append('made_for_kids', uploadMadeForKids);
      const response = await apiFetch(`/api/youtube/upload-render/${jobId}`, { method: 'POST', body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Could not upload the rendered Short.');
      setNotice(`Published to YouTube: ${data.title}`);
      await Promise.all([loadDashboard(), loadActivity()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not publish the rendered Short.');
    } finally {
      setUploading(false);
    }
  }

  const activeLabel = navItems.find(item => item.id === activePage)?.label || 'Overview';
  const dailyMax = useMemo(() => Math.max(1, ...(dashboard?.shorts.daily || []).map(item => item.views)), [dashboard]);

  function MetricCard({ label, value, sub, icon: Icon }: { label: string; value: string; sub: string; icon: any }) {
    return <div className="metric-card"><div className="metric-top"><span>{label}</span><i><Icon size={17}/></i></div><strong>{value}</strong><small>{sub}</small></div>;
  }

  function ChannelConnectCard() {
    return <section className="panel channel-panel">
      <div className="panel-heading"><div><span className="eyebrow">CHANNEL CONNECTION</span><h2>Your YouTube channel</h2></div><span className={youtubeStatus?.connected ? 'state-pill good' : 'state-pill'}>{youtubeStatus?.connected ? 'Connected' : 'Not connected'}</span></div>
      {youtubeStatus?.connected && dashboard ? <div className="channel-summary">
        {dashboard.channel.channel_thumbnail ? <img className="channel-avatar" src={dashboard.channel.channel_thumbnail} alt="YouTube channel"/> : <div className="channel-avatar fallback">Y</div>}
        <div className="channel-name"><b>{dashboard.channel.channel_title}</b><small>{fmt(dashboard.channel.channel_total_uploads)} total channel uploads</small></div>
        <a className="text-link" href={`https://www.youtube.com/channel/${dashboard.channel.channel_id}`} target="_blank" rel="noreferrer">Open channel <ExternalLink size={13}/></a>
      </div> : <div className="connect-empty">
        <div className="youtube-mark"><Youtube size={25}/></div>
        <div><b>Connect your channel to see real data</b><p>Views, subscribers, Shorts performance and recent uploads will appear here after you approve Google access.</p></div>
        <button className="primary-btn" onClick={connectYouTube} disabled={connectLoading}>{connectLoading ? 'Opening Google…' : 'Connect YouTube'} <ArrowUpRight size={15}/></button>
      </div>}
      {youtubeStatus && !youtubeStatus.configured && <p className="setup-note"><AlertCircle size={14}/>{youtubeStatus.message} Add Google OAuth settings to the backend first.</p>}
      {youtubeStatus?.connected && <div className="channel-footer"><span><CheckCircle2 size={14}/> Secure OAuth connection</span><button className="text-button" onClick={disconnectYouTube}>Disconnect</button></div>}
    </section>;
  }

  function RecentUploads() {
    const uploads = dashboard?.recent_uploads || [];
    return <section className="panel">
      <div className="panel-heading"><div><span className="eyebrow">CHANNEL CONTENT</span><h2>Latest uploads</h2></div><button className="text-button" onClick={() => setActivePage('shorts')}>View all <ArrowUpRight size={13}/></button></div>
      {uploads.length ? <div className="upload-list">{uploads.slice(0, 5).map(video => <div className="upload-row" key={video.video_id}>
        {video.thumbnail ? <img src={video.thumbnail} alt="" /> : <div className="video-placeholder"><Play size={17}/></div>}
        <div className="upload-title"><b>{video.title}</b><small>{dateLabel(video.published_at)}</small></div>
        <div className="upload-views"><b>{fmt(video.views)}</b><small>views</small></div>
        <a href={video.youtube_url} target="_blank" rel="noreferrer" aria-label="Open video"><ExternalLink size={15}/></a>
      </div>)}</div> : <div className="empty-inline"><ListVideo size={22}/><span>{youtubeStatus?.connected ? 'No recent uploads were returned.' : 'Connect YouTube to list your latest uploads.'}</span></div>}
    </section>;
  }

  function OverviewPage() {
    const d = dashboard;
    return <>
      <div className="welcome-row"><div><span className="eyebrow"><Sparkles size={13}/> YOUR PERSONAL CREATOR WORKSPACE</span><h1>Welcome back, Yasir.</h1><p>Your YouTube performance and AI video production, together in one place.</p></div><button className="primary-btn" onClick={() => setActivePage('studio')}><Plus size={16}/> Create a Short</button></div>
      <div className="metric-grid">
        <MetricCard label="SHORTS ON CHANNEL" value={d ? fmt(d.channel.total_channel_shorts) : '—'} sub={d ? (d.channel.shorts_count_is_complete ? 'Metadata scan complete' : 'At least this many identified') : 'Connect YouTube for channel totals'} icon={Film}/>
        <MetricCard label="SHORTS UPLOADED VIA STUDIO" value={fmt(d?.personal_studio.shorts_uploaded_via_studio)} sub="Tracked uploads from this platform" icon={Upload}/>
        <MetricCard label="CHANNEL TOTAL VIEWS" value={d ? fmt(d.channel.channel_total_views) : '—'} sub="All channel content" icon={Eye}/>
        <MetricCard label="SUBSCRIBERS" value={d ? (d.channel.subscriber_count_hidden ? 'Hidden' : fmt(d.channel.subscriber_count)) : '—'} sub="Current channel count" icon={Users}/>
        <MetricCard label="SHORTS VIEWS · ALL TIME" value={d ? fmt(d.shorts.lifetime.views) : '—'} sub="YouTube Analytics · Shorts" icon={Play}/>
        <MetricCard label="SHORTS ENGAGED VIEWS" value={d ? fmt(d.shorts.lifetime.engagedViews) : '—'} sub="Viewers watched past first frame" icon={Activity}/>
      </div>
      {!youtubeStatus?.connected && <ChannelConnectCard/>}
      {youtubeStatus?.connected && !d && <section className="panel"><div className="empty-inline"><RefreshCcw size={18}/> Channel connected. Refresh to load YouTube analytics.</div><button className="secondary-btn" onClick={refreshAll}>Refresh data</button></section>}
      {d && <div className="overview-grid">
        <div className="overview-main">
          <section className="panel trend-panel">
            <div className="panel-heading"><div><span className="eyebrow">SHORTS PERFORMANCE</span><h2>Views over the last 28 days</h2></div><span className="subtle-label">YouTube Analytics</span></div>
            <div className="trend-summary"><strong>{fmt(d.shorts.recent.views)}</strong><span>Shorts views</span><strong>{fmt(d.shorts.recent.engagedViews)}</strong><span>Engaged views</span></div>
            <div className="bar-chart">{d.shorts.daily.slice(-28).map((day, index) => <div className="bar-slot" key={day.date + index} title={`${day.date}: ${fmt(day.views)} views`}><i style={{ height: `${Math.max(4, (day.views / dailyMax) * 100)}%` }}/><small>{index % 4 === 0 ? day.date?.slice(5) : ''}</small></div>)}</div>
            <p className="metric-note">{d.shorts.metric_note}</p>
          </section>
          <RecentUploads/>
        </div>
        <div className="overview-side">
          <ChannelConnectCard/>
          <section className="panel quick-panel"><div className="panel-heading"><div><span className="eyebrow">YOUR WORKSPACE</span><h2>Studio activity</h2></div></div>
            <div className="quick-stat"><span>Projects created</span><b>{fmt(d.personal_studio.projects_created)}</b></div>
            <div className="quick-stat"><span>Shorts published from studio</span><b>{fmt(d.personal_studio.shorts_uploaded_via_studio)}</b></div>
            <div className="quick-stat"><span>Total channel uploads</span><b>{fmt(d.channel.channel_total_uploads)}</b></div>
            <div className="quick-stat"><span>Shorts identified on channel</span><b>{fmt(d.channel.total_channel_shorts)}</b></div>
            <p className="metric-note">{d.channel.shorts_count_note}</p>
            <button className="secondary-btn full" onClick={() => setActivePage('activity')}>Open activity history</button>
          </section>
        </div>
      </div>}
      <div className="bottom-grid">
        <section className="panel"><div className="panel-heading"><div><span className="eyebrow">RECENT WORK</span><h2>My AI projects</h2></div><button className="text-button" onClick={() => setActivePage('activity')}>Activity <ArrowUpRight size={13}/></button></div>
          {projects.length ? projects.slice(0, 4).map(project => <div className="project-row" key={project.id}><span className="project-icon"><FileText size={17}/></span><div><b>{project.title}</b><small>{project.word_count} words · {project.estimated_seconds}s storyboard · {dateLabel(project.created_at)}</small></div><button className="text-button project-open" onClick={() => openProject(project)}>Open <ArrowUpRight size={13}/></button></div>) : <div className="empty-inline"><FileText size={20}/>Your saved scripts and storyboards will appear here.</div>}
        </section>
        <section className="panel"><div className="panel-heading"><div><span className="eyebrow">CREATION PIPELINE</span><h2>AI production readiness</h2></div></div>
          <CapabilityLine label="Local video rendering (FFmpeg)" ready={!!capabilities?.ffmpeg.available}/>
          <CapabilityLine label="Local script AI (Ollama)" ready={!!capabilities?.local_language_model.configured}/>
          <CapabilityLine label="Local visual workflow" ready={!!capabilities?.image_workflow.configured}/>
          <p className="metric-note">No paid AI provider is enabled. The current storyboard is a rule-based draft, not a finished video.</p>
        </section>
      </div>
    </>;
  }

  function CapabilityLine({ label, ready }: { label: string; ready: boolean }) {
    return <div className="capability-line"><span>{label}</span><b className={ready ? 'ready-text' : 'pending-text'}>{ready ? 'Detected' : 'Not configured'}</b></div>;
  }

  function StudioPage() {
    return <div className="page-stack">
      <div className="page-intro"><span className="eyebrow"><WandSparkles size={13}/> AI VIDEO PRODUCTION</span><h1>Create a YouTube Short</h1><p>Give your AI director a script and character reference. It will prepare a vertical scene-by-scene production plan.</p></div>
      <div className="studio-layout">
        <section className="panel form-panel">
          <div className="panel-heading"><div><span className="eyebrow">STEP 01 · SCRIPT INPUT</span><h2>Your next Short</h2></div><span className="state-pill good">9:16 Vertical</span></div>
          <label>PROJECT TITLE</label><input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. KAAL — The Price of Greed"/>
          <div className="field-grid"><div><label>VIDEO STYLE</label><select value={style} onChange={e => setStyle(e.target.value)}><option>Storytelling</option><option>Entertainment</option><option>Documentary</option><option>Educational</option><option>Explainer</option></select></div><div><label>OUTPUT FORMAT</label><div className="format-box"><Film size={16}/> YouTube Short · 9:16</div></div></div>
          <div className="character-box"><div className="panel-heading"><div><h3>Recurring character</h3><p>Use the same character description across all scene prompts.</p></div><Users size={17}/></div>
            <label>CHARACTER NAME</label><input value={characterName} onChange={e => setCharacterName(e.target.value)} placeholder="e.g. KAAL"/>
            <label>FACE & APPEARANCE</label><textarea className="small-textarea" value={characterAppearance} onChange={e => setCharacterAppearance(e.target.value)} placeholder="Face, hairstyle, age appearance, body build..."/>
            <label>PERMANENT CLOTHING</label><input value={characterClothing} onChange={e => setCharacterClothing(e.target.value)} placeholder="Black royal coat with gold trim"/>
            <label>UNIQUE IDENTIFIERS</label><input value={characterIdentifiers} onChange={e => setCharacterIdentifiers(e.target.value)} placeholder="Scar over left eyebrow, silver ring"/>
          </div>
          <div className="local-ai-toggle">
            <label className="toggle-line"><input type="checkbox" checked={Boolean(useLocalAI)} disabled={!capabilities?.local_language_model.configured} onChange={event => setUseLocalAI(event.target.checked)}/><span><b>Use my local AI director (Ollama)</b><small>{capabilities?.local_language_model.configured ? `Model detected: ${capabilities.local_language_model.model}. Runs on your configured machine; no paid AI API.` : 'Not configured. Install Ollama, download a model, then set OLLAMA_MODEL in the backend environment.'}</small></span></label>
            {!capabilities?.local_language_model.configured && <small className="local-ai-help">Until a local model is configured, the storyboard uses basic rule-based planning.</small>}
          </div>
          <label>COMPLETE SCRIPT</label><textarea className="script-input" value={script} onChange={e => setScript(e.target.value)} placeholder="Paste your full YouTube Shorts script here..."/>
          <div className="script-meta"><span>{fmt(words)} words</span><span>Suggested duration: up to 3 minutes</span></div>
          <button className="primary-btn wide" disabled={planning} onClick={createStoryboard}><WandSparkles size={16}/>{planning ? 'Building storyboard…' : 'Save script & build storyboard'}<ArrowUpRight size={15}/></button>
          {notice && activePage === 'studio' && <div className="inline-success"><CheckCircle2 size={15}/>{notice}</div>}
          {error && <div className="inline-error"><AlertCircle size={15}/>{error}</div>}
        </section>
        <aside className="panel pipeline-panel"><span className="eyebrow">AUTOMATION PIPELINE</span><h2>From script to screen</h2>
          <PipelineStep number="01" title="Script director" detail="Split story into scenes and visual instructions" active/>
          <PipelineStep number="02" title="Character reference" detail="Preserve recurring character appearance"/>
          <PipelineStep number="03" title="AI scene images" detail="ComfyUI creates vertical scene stills"/>
          <PipelineStep number="04" title="Voice-over" detail="Piper generates narration from each scene"/>
          <PipelineStep number="05" title="Auto edit & render" detail="FFmpeg assembles MP4 and burns captions"/>
          <PipelineStep number="06" title="YouTube upload" detail="Upload a finished MP4 after channel approval"/>
          <div className="pipeline-warning"><AlertCircle size={15}/> Local rendering needs your ComfyUI, Piper, FFmpeg and worker setup. Full-motion AI clips, music/SFX and exact image-reference character locking are still pending.</div>
        </aside>
      </div>
      {plan && <section className="panel storyboard-panel"><div className="panel-heading"><div><span className="eyebrow">SAVED PROJECT #{plan.project_id}</span><h2>{plan.project_title} · {plan.scenes.length} scenes</h2></div><span className="state-pill">{plan.total_estimated_duration_seconds}s estimated</span></div><p className="metric-note">{plan.message}</p>
        <div className="render-action-panel">
          <div><b>Generate the video on your own machine</b><small>Uses ComfyUI for scene images, Piper for voice and FFmpeg for a vertical MP4. No paid AI provider is used.</small></div>
          {capabilities?.render_ready ? <button className="primary-btn" disabled={rendering || renderJob?.status === 'queued' || renderJob?.status === 'running'} onClick={queueRender}>{rendering ? 'Queueing…' : 'Generate & render MP4'} <Video size={15}/></button> : <span className="state-pill">Local tools not ready</span>}
        </div>
        {!capabilities?.render_ready && <p className="metric-note">To enable video rendering, install FFmpeg/ffprobe, ComfyUI with a checkpoint model, and Piper with a voice model. Start the local worker using python -m worker.run in the backend folder.</p>}
        {renderJob && <div className="render-job-card">
          <div className="render-job-heading"><b>Render job #{renderJob.id}</b><span className={renderJob.status === 'completed' ? 'state-pill good' : 'state-pill'}>{renderJob.status}</span></div>
          <div className="render-progress"><i style={{width: `${Math.max(0, Math.min(100, renderJob.progress))}%`}}/></div>
          <div className="render-job-meta"><span>{renderJob.current_step}</span><b>{renderJob.progress}%</b></div>
          {renderJob.status === 'completed' && <div className="render-publish">
            <a className="secondary-btn" href={`${API_BASE}/api/render-jobs/${renderJob.id}/download`}>Download final MP4 <Upload size={15}/></a>
            {youtubeStatus?.connected ? <form className="render-publish-form" onSubmit={event => { event.preventDefault(); void uploadRenderedShort(renderJob.id); }}>
              <b>Publish this rendered video to YouTube</b>
              <label>YOUTUBE TITLE</label><input value={uploadTitle || title} onChange={event => setUploadTitle(event.target.value)} maxLength={100} required/>
              <label>DESCRIPTION (OPTIONAL)</label><textarea value={uploadDescription} onChange={event => setUploadDescription(event.target.value)} placeholder="Add a description..."/>
              <label>TAGS (COMMA SEPARATED)</label><input value={uploadTags} onChange={event => setUploadTags(event.target.value)} placeholder="story, entertainment, shorts"/>
              <div className="upload-inputs">
                <div><label>PRIVACY</label><select value={uploadPrivacy} onChange={event => setUploadPrivacy(event.target.value)}><option value="private">Private (recommended)</option><option value="unlisted">Unlisted</option><option value="public">Public</option></select></div>
                <div><label>MADE FOR KIDS?</label><select value={uploadMadeForKids} onChange={event => setUploadMadeForKids(event.target.value)} required><option value="">Select audience…</option><option value="false">No, not made for kids</option><option value="true">Yes, made for kids</option></select></div>
              </div>
              <button className="primary-btn" type="submit" disabled={uploading}>{uploading ? 'Uploading to YouTube…' : 'Upload rendered Short'} <Youtube size={15}/></button>
              <small className="metric-note">Private is the default. Public publishing asks for confirmation. YouTube upload uses your connected Google account.</small>
            </form> : <div className="inline-error"><Youtube size={15}/>Connect YouTube in the dashboard before uploading this render.</div>}
          </div>}
          {renderJob.status === 'failed' && <p className="inline-error"><AlertCircle size={14}/>{renderJob.error_message || 'Rendering failed. Check local tool configuration.'}</p>}
        </div>}
        {plan.shorts_duration_check !== 'within_3_minutes' && <div className="inline-error"><AlertCircle size={15}/>This storyboard is estimated above 3 minutes. Shorten or split the script into multiple Shorts.</div>}
        <div className="scene-grid">{plan.scenes.map((scene: any) => <article className="scene-card" key={scene.scene_number}><div className="scene-top"><b>SCENE {String(scene.scene_number).padStart(2, '0')}</b><span>{scene.estimated_duration_seconds}s</span></div><p>{scene.source_text}</p><small>CAMERA</small><span>{scene.camera_direction}</span><small>VISUAL PROMPT</small><span>{scene.visual_prompt}</span><small>VOICE / CAPTION</small><span>{scene.caption_text}</span></article>)}</div>
      </section>}
    </div>;
  }

  function ShortsPage() {
    const shorts = dashboard?.shorts.top_videos || [];
    return <div className="page-stack"><div className="page-intro"><span className="eyebrow"><Film size={13}/> PUBLISHED CONTENT</span><h1>My Shorts</h1><p>Short-form videos identified in YouTube Analytics, plus Shorts published directly through this studio.</p></div>
      <div className="metric-grid three">
        <MetricCard label="SHORTS ON CHANNEL" value={fmt(dashboard?.channel.total_channel_shorts)} sub={dashboard?.channel.shorts_count_is_complete ? 'Metadata scan complete' : 'At least this many identified'} icon={Film}/>
        <MetricCard label="UPLOADED VIA THIS STUDIO" value={fmt(dashboard?.personal_studio.shorts_uploaded_via_studio)} sub="Tracked uploads from this platform" icon={Upload}/>
        <MetricCard label="SHORTS IN TOP REPORT" value={fmt(dashboard?.shorts.shorts_in_top_report)} sub="Top-performing videos returned by Analytics (max 200)" icon={ListVideo}/>
      </div>
      {dashboard?.channel.shorts_count_note && <p className="metric-note">{dashboard.channel.shorts_count_note}</p>}
      {!youtubeStatus?.connected ? <ChannelConnectCard/> : <>
        <section className="panel upload-panel"><div className="panel-heading"><div><span className="eyebrow">PUBLISH A FINISHED VIDEO</span><h2>Upload a Short to YouTube</h2></div><span className="state-pill good">Manual approval</span></div>
          <form className="upload-form" onSubmit={event => { event.preventDefault(); void uploadShort(); }}>
            <div className="upload-inputs"><div><label>VIDEO TITLE</label><input value={uploadTitle} onChange={event => setUploadTitle(event.target.value)} maxLength={100} placeholder="Enter your Short title"/></div>
              <div><label>PRIVACY</label><select value={uploadPrivacy} onChange={event => setUploadPrivacy(event.target.value)}><option value="private">Private (recommended)</option><option value="unlisted">Unlisted</option><option value="public">Public</option></select></div></div>
            <label>FINISHED VIDEO FILE</label><input type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm" onChange={event => setUploadFile(event.target.files?.[0] || null)}/>
            <label>DESCRIPTION (OPTIONAL)</label><textarea value={uploadDescription} onChange={event => setUploadDescription(event.target.value)} placeholder="Add a YouTube description..."/>
            <label>TAGS (COMMA SEPARATED)</label><input value={uploadTags} onChange={event => setUploadTags(event.target.value)} placeholder="story, entertainment, shorts"/>
            <label>MADE FOR KIDS?</label><select value={uploadMadeForKids} onChange={event => setUploadMadeForKids(event.target.value)} required><option value="">Select audience…</option><option value="false">No, not made for kids</option><option value="true">Yes, made for kids</option></select>
            <button className="primary-btn" type="submit" disabled={uploading || !uploadFile || !uploadMadeForKids}>{uploading ? 'Uploading to YouTube…' : 'Upload Short'} <Upload size={15}/></button>
            <p className="metric-note">Only a finished vertical video up to 3 minutes is accepted. Public publishing asks for confirmation; default privacy is Private. A third-party Content ID claim can block Shorts over 1 minute worldwide.</p>
          </form>
        </section>
        <section className="panel"><div className="panel-heading"><div><span className="eyebrow">YOUR CONTENT</span><h2>Top Shorts by performance</h2></div></div>
        {shorts.length ? <div className="shorts-grid">{shorts.map(video => <article className="short-card" key={video.video_id}>{video.thumbnail ? <img src={video.thumbnail} alt=""/> : <div className="video-placeholder"><Play size={24}/></div>}<div className="short-card-body"><b>{video.title || video.video_id}</b><div className="short-metrics"><span><Eye size={13}/>{fmt(video.analytics_views)}</span><span><Activity size={13}/>{fmt(video.engaged_views)}</span><span><MessageCircle size={13}/>{fmt(video.analytics_comments || 0)}</span><span><Share2 size={13}/>{fmt(video.shares || 0)}</span></div><a className="text-link" href={video.youtube_url} target="_blank" rel="noreferrer">Open Short <ExternalLink size={13}/></a></div></article>)}</div> : <div className="empty-inline"><ListVideo size={22}/>No Shorts rows returned by YouTube Analytics for this channel yet.</div>}
        {dashboard?.shorts.top_shorts_may_be_capped && <p className="metric-note">YouTube Analytics returned the maximum 200 top videos. This list may not include every Short on the channel.</p>}
        </section>
      </>}
      {notice && activePage === 'shorts' && <div className="inline-success"><CheckCircle2 size={15}/>{notice}</div>}
      <RecentUploads/>
    </div>;
  }

  function AnalyticsPage() {
    const d = dashboard;
    return <div className="page-stack"><div className="page-intro"><span className="eyebrow"><BarChart3 size={13}/> CHANNEL INSIGHTS</span><h1>YouTube Analytics</h1><p>Performance metrics from your connected channel, with Shorts separated from other content.</p></div>
      {!youtubeStatus?.connected ? <ChannelConnectCard/> : d ? <>
        <div className="metric-grid">
          <MetricCard label="SHORTS VIEWS · LIFETIME" value={fmt(d.shorts.lifetime.views)} sub="Starts and replays" icon={Eye}/>
          <MetricCard label="ENGAGED VIEWS · LIFETIME" value={fmt(d.shorts.lifetime.engagedViews)} sub="Views past first frame" icon={Activity}/>
          <MetricCard label="SHORTS VIEWS · 28 DAYS" value={fmt(d.shorts.recent.views)} sub="Recent period" icon={Play}/>
          <MetricCard label="LIKES · 28 DAYS" value={fmt(d.shorts.recent.likes)} sub="Shorts content only" icon={CheckCircle2}/>
          <MetricCard label="COMMENTS · 28 DAYS" value={fmt(d.shorts.recent.comments)} sub="Shorts content only" icon={MessageCircle}/>
        </div>
        <section className="panel trend-panel"><div className="panel-heading"><div><span className="eyebrow">DAILY SHORTS VIEWS</span><h2>Last 28 days</h2></div><span className="state-pill good">Live API data</span></div>
          <div className="bar-chart large">{d.shorts.daily.slice(-28).map((day, index) => <div className="bar-slot" key={day.date + index} title={`${day.date}: ${fmt(day.views)} views`}><i style={{ height: `${Math.max(3, (day.views / dailyMax) * 100)}%` }}/><small>{index % 3 === 0 ? day.date?.slice(5) : ''}</small></div>)}</div>
          <p className="metric-note">{d.shorts.metric_note}</p>
        </section>
      </> : <div className="panel empty-inline"><RefreshCcw size={18}/>Refresh the dashboard to load Analytics.</div>}
    </div>;
  }

  function ActivityPage() {
    return <div className="page-stack"><div className="page-intro"><span className="eyebrow"><History size={13}/> CREATOR LOG</span><h1>Activity history</h1><p>Your saved scripts, storyboards and uploads made through this personal studio.</p></div>
      <section className="panel activity-panel">{events.length ? events.map(event => <div className="activity-row" key={event.id}><span className="activity-icon">{event.event_type === 'youtube_short_uploaded' ? <Youtube size={17}/> : event.event_type.startsWith('render_') ? <Video size={17}/> : <FileText size={17}/>}</span><div><b>{event.title}</b><small>{event.event_type === 'youtube_short_uploaded' ? 'Short uploaded to YouTube' : event.event_type === 'render_queued' ? 'Local video render queued' : event.event_type === 'render_completed' ? 'Final MP4 rendered and saved' : event.event_type === 'render_failed' ? 'Local video render failed' : 'Script and storyboard saved'} · {dateLabel(event.created_at)}</small></div>{event.reference_id && <span className="event-ref">#{event.reference_id}</span>}</div>) : <div className="empty-inline"><History size={22}/>Activity will appear here after you create a storyboard or upload a Short.</div>}</section>
      <section className="panel"><div className="panel-heading"><div><span className="eyebrow">SAVED PROJECTS</span><h2>My scripts & storyboards</h2></div></div>{projects.length ? projects.map(project => <div className="project-row" key={project.id}><span className="project-icon"><FileText size={17}/></span><div><b>{project.title}</b><small>{project.word_count} words · {project.estimated_seconds}s storyboard · {dateLabel(project.created_at)}</small></div><button className="text-button project-open" onClick={() => openProject(project)}>Open <ArrowUpRight size={13}/></button></div>) : <div className="empty-inline">No saved projects yet.</div>}</section>
    </div>;
  }

  async function logoutStudio() {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
      setAuthState({ password_required: true, authenticated: false });
      setDashboard(null);
      setProjects([]);
      setEvents([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign out.');
    }
  }

  function SettingsPage() {
    return <div className="page-stack"><div className="page-intro"><span className="eyebrow"><Settings size={13}/> PERSONAL CONFIGURATION</span><h1>Settings</h1><p>Control your creator account connection and local AI tools.</p></div>
      <ChannelConnectCard/>
      <section className="panel settings-panel"><div className="panel-heading"><div><span className="eyebrow">LOCAL PRODUCTION</span><h2>AI tools detected by the backend</h2></div></div>
        <CapabilityLine label="FFmpeg video rendering" ready={!!capabilities?.ffmpeg.available}/>
        <CapabilityLine label="Ollama local language model" ready={!!capabilities?.local_language_model.configured}/>
        <CapabilityLine label="ComfyUI image workflow" ready={!!capabilities?.image_workflow.configured}/>
        <div className="privacy-note"><CheckCircle2 size={16}/><div><b>No paid AI provider is enabled.</b><p>Google OAuth is used only for your YouTube account. AI generation providers will remain off until you explicitly choose and approve them.</p></div></div>
      </section>
      <section className="panel"><div className="panel-heading"><div><span className="eyebrow">CONNECTION RULES</span><h2>Data and privacy</h2></div></div><p className="setting-copy">YouTube tokens are encrypted on the backend using your private encryption key. Your scripts and activity are stored in the local studio database. Set a strong STUDIO_ACCESS_PASSWORD and STUDIO_SESSION_SECRET before exposing the backend to the internet.</p><button className="secondary-btn" onClick={logoutStudio}>Sign out of Creator Studio</button></section>
    </div>;
  }

  if (authState?.password_required && !authState.authenticated) return <main className="login-screen">
    <section className="login-card">
      <div className="brand-icon"><Clapperboard size={23}/></div>
      <span className="eyebrow">PRIVATE CREATOR WORKSPACE</span>
      <h1>Welcome back, Yasir.</h1>
      <p>This personal studio is password-protected. Enter your private access password to continue.</p>
      <form onSubmit={loginToStudio}>
        <label>STUDIO PASSWORD</label>
        <input type="password" value={loginPassword} onChange={event => setLoginPassword(event.target.value)} autoComplete="current-password" required placeholder="Enter your password"/>
        {loginError && <div className="inline-error"><AlertCircle size={14}/>{loginError}</div>}
        <button className="primary-btn wide" type="submit" disabled={loginBusy}>{loginBusy ? 'Signing in…' : 'Open my Creator Studio'} <ArrowUpRight size={15}/></button>
      </form>
      <small>Your YouTube credentials and creator activity stay on your private backend.</small>
    </section>
  </main>;

  if (pageLoading) return <main className="loading-screen"><div className="brand-icon"><Clapperboard size={22}/></div><b>Loading your Creator Studio…</b></main>;

  return <main className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-icon"><Clapperboard size={21}/></div><div><b>FRAMEFORGE</b><small>CREATOR STUDIO</small></div></div>
      <div className="workspace-card"><span className="avatar">Y</span><div><b>Yasir's workspace</b><small>Personal YouTube studio</small></div></div>
      <span className="nav-caption">CREATOR WORKSPACE</span>
      <nav className="side-nav">{navItems.map(item => <button key={item.id} className={activePage === item.id ? 'nav-item active' : 'nav-item'} onClick={() => { setActivePage(item.id); setError(''); }}><item.icon size={17}/><span>{item.label}</span>{item.id === 'shorts' && <em>{dashboard?.personal_studio.shorts_uploaded_via_studio || ''}</em>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="connection-card"><span className={youtubeStatus?.connected ? 'connection-dot on' : 'connection-dot'}/><div><b>{youtubeStatus?.connected ? 'YouTube connected' : 'YouTube not connected'}</b><small>{youtubeStatus?.connected ? 'Analytics available' : 'Connect to sync channel data'}</small></div></div><div className="profile-row"><span className="avatar">Y</span><div><b>Yasir</b><small>Studio owner</small></div><Settings size={15}/></div></div>
    </aside>
    <section className="main-area">
      <header className="topbar"><div className="breadcrumb">Creator Studio <span>/</span> {activeLabel}</div><div className="top-actions"><span className="system-status"><i/> Private workspace</span><button className="icon-button" title="Refresh YouTube and activity data" onClick={refreshAll} disabled={refreshing}><RefreshCcw size={16} className={refreshing ? 'spin' : ''}/></button></div></header>
      <div className="content-area">
        {error && <div className="global-alert"><AlertCircle size={15}/>{error}<button onClick={() => setError('')}>Dismiss</button></div>}
        {notice && activePage !== 'studio' && <div className="global-success"><CheckCircle2 size={15}/>{notice}<button onClick={() => setNotice('')}>Dismiss</button></div>}
        {activePage === 'overview' && <OverviewPage/>}
        {activePage === 'studio' && <StudioPage/>}
        {activePage === 'shorts' && <ShortsPage/>}
        {activePage === 'analytics' && <AnalyticsPage/>}
        {activePage === 'activity' && <ActivityPage/>}
        {activePage === 'settings' && <SettingsPage/>}
        <footer className="footer-row"><span><ShieldIcon/> Your private creator workspace</span><span>FRAMEFORGE STUDIO <b>·</b> PERSONAL EDITION</span></footer>
      </div>
    </section>
  </main>;
}

function PipelineStep({ number, title, detail, active = false }: { number: string; title: string; detail: string; active?: boolean }) {
  return <div className={active ? 'pipeline-step active' : 'pipeline-step'}><span>{number}</span><div><b>{title}</b><small>{detail}</small></div><i>{active ? 'READY' : 'NEXT'}</i></div>;
}

function ShieldIcon() {
  return <CheckCircle2 size={14}/>;
}
