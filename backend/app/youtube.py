import hashlib
import hmac
import json
import os
import re
import shutil
import subprocess
import tempfile
import secrets
import time
from datetime import date, timedelta
from pathlib import Path
from typing import Any

from cryptography.fernet import Fernet, InvalidToken
from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import RedirectResponse
from google.auth.transport.requests import Request as GoogleRequest
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from googleapiclient.http import MediaFileUpload

from .storage import get_render_job, project_counts, record_youtube_upload, render_directory

router = APIRouter(prefix="/api/youtube", tags=["YouTube"])
SCOPES = [
    "https://www.googleapis.com/auth/youtube.readonly",
    "https://www.googleapis.com/auth/yt-analytics.readonly",
    "https://www.googleapis.com/auth/youtube.upload",
]
GOOGLE_AUTH_URI = "https://accounts.google.com/o/oauth2/auth"
GOOGLE_TOKEN_URI = "https://oauth2.googleapis.com/token"
def _config() -> dict[str, str]:
    return {
        "client_id": os.getenv("GOOGLE_CLIENT_ID", "").strip(),
        "client_secret": os.getenv("GOOGLE_CLIENT_SECRET", "").strip(),
        "redirect_uri": os.getenv("GOOGLE_REDIRECT_URI", "").strip(),
        "encryption_key": os.getenv("YOUTUBE_TOKEN_ENCRYPTION_KEY", "").strip(),
    }


def _configured() -> bool:
    cfg = _config()
    return all(cfg.values())


def _token_path() -> Path:
    configured = os.getenv("YOUTUBE_TOKEN_FILE")
    path = Path(configured) if configured else Path(__file__).resolve().parent.parent / "data" / "youtube-token.enc"
    path.parent.mkdir(parents=True, exist_ok=True)
    return path


def _fernet() -> Fernet:
    key = _config()["encryption_key"]
    if not key:
        raise HTTPException(status_code=503, detail="YouTube secure token storage is not configured.")
    try:
        return Fernet(key.encode("utf-8"))
    except Exception as exc:
        raise HTTPException(status_code=500, detail="YOUTUBE_TOKEN_ENCRYPTION_KEY is invalid.") from exc


def _build_flow(state: str | None = None) -> Flow:
    cfg = _config()
    if not _configured():
        raise HTTPException(
            status_code=503,
            detail="YouTube connection is not configured yet. Add the Google OAuth settings and encryption key to the backend environment.",
        )
    client_config = {
        "web": {
            "client_id": cfg["client_id"],
            "client_secret": cfg["client_secret"],
            "redirect_uris": [cfg["redirect_uri"]],
            "auth_uri": GOOGLE_AUTH_URI,
            "token_uri": GOOGLE_TOKEN_URI,
        }
    }
    return Flow.from_client_config(
        client_config,
        scopes=SCOPES,
        state=state,
        redirect_uri=cfg["redirect_uri"],
    )


def _new_oauth_state() -> str:
    issued_at = str(int(time.time()))
    nonce = secrets.token_urlsafe(24)
    payload = f"{issued_at}.{nonce}"
    signature = hmac.new(
        _config()["encryption_key"].encode("utf-8"),
        payload.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return f"{payload}.{signature}"


def _valid_oauth_state(state: str | None) -> bool:
    if not state:
        return False
    try:
        issued_at, nonce, signature = state.split(".", 2)
        timestamp = int(issued_at)
    except (ValueError, TypeError):
        return False
    if not nonce or time.time() - timestamp > 600 or timestamp > time.time() + 60:
        return False
    payload = f"{issued_at}.{nonce}"
    expected = hmac.new(
        _config()["encryption_key"].encode("utf-8"),
        payload.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(signature, expected)


def _save_credentials(credentials: Credentials) -> None:
    token_path = _token_path()
    encrypted = _fernet().encrypt(credentials.to_json().encode("utf-8"))
    token_path.write_bytes(encrypted)
    try:
        token_path.chmod(0o600)
    except OSError:
        pass


def _load_credentials() -> Credentials | None:
    token_path = _token_path()
    if not token_path.exists():
        return None
    try:
        decrypted = _fernet().decrypt(token_path.read_bytes())
        info = json.loads(decrypted.decode("utf-8"))
        credentials = Credentials.from_authorized_user_info(info, scopes=SCOPES)
        if credentials.expired and credentials.refresh_token:
            credentials.refresh(GoogleRequest())
            _save_credentials(credentials)
        if not credentials.valid:
            return None
        return credentials
    except (InvalidToken, ValueError, KeyError, OSError, json.JSONDecodeError):
        return None


def _google_services() -> tuple[Any, Any]:
    credentials = _load_credentials()
    if not credentials:
        raise HTTPException(status_code=401, detail="Connect your YouTube channel first.")
    youtube = build("youtube", "v3", credentials=credentials, cache_discovery=False)
    analytics = build("youtubeAnalytics", "v2", credentials=credentials, cache_discovery=False)
    return youtube, analytics


def _rows_by_header(response: dict[str, Any]) -> list[dict[str, Any]]:
    headers = [item.get("name") for item in response.get("columnHeaders", [])]
    return [dict(zip(headers, row)) for row in response.get("rows", [])]


@router.get("/status")
def youtube_status():
    cfg = _config()
    token_connected = _token_path().exists() and bool(cfg["encryption_key"])
    connected = bool(_load_credentials()) if token_connected else False
    return {
        "configured": _configured(),
        "connected": connected,
        "needs_google_oauth_setup": not _configured(),
        "message": (
            "YouTube channel connected."
            if connected
            else "Add Google OAuth environment settings, then connect your channel."
            if not _configured()
            else "Connect your YouTube channel to load private analytics and upload videos."
        ),
        "scopes_requested": ["channel read", "YouTube Analytics read", "video upload"],
    }


@router.get("/connect")
def youtube_connect():
    state = _new_oauth_state()
    flow = _build_flow(state=state)
    authorization_url, _ = flow.authorization_url(
        access_type="offline",
        include_granted_scopes="true",
        prompt="consent",
        state=state,
    )
    return {"authorization_url": authorization_url}


@router.get("/oauth/callback")
def youtube_oauth_callback(code: str | None = None, state: str | None = None, error: str | None = None):
    frontend_url = os.getenv("WEB_APP_URL", "http://localhost:3000").rstrip("/")
    if error:
        return RedirectResponse(f"{frontend_url}/?youtube=denied")
    if not code or not _valid_oauth_state(state):
        raise HTTPException(status_code=400, detail="YouTube authorization state is missing, expired, or invalid. Start Connect YouTube again.")
    flow = _build_flow(state=state)
    try:
        flow.fetch_token(code=code)
        credentials = flow.credentials
        if not credentials.refresh_token:
            raise HTTPException(status_code=400, detail="Google did not return a refresh token. Disconnect the app from Google Account permissions, then connect again.")
        _save_credentials(credentials)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=400, detail="YouTube authorization could not be completed. Check the OAuth redirect URI and Google consent setup.") from exc
    return RedirectResponse(f"{frontend_url}/?youtube=connected")


@router.post("/disconnect")
def youtube_disconnect():
    token_path = _token_path()
    if token_path.exists():
        token_path.unlink()
    return {"connected": False, "message": "Local YouTube connection removed. You can also revoke this app in your Google Account permissions."}


def _get_channel_summary(youtube: Any) -> dict[str, Any]:
    response = youtube.channels().list(part="snippet,statistics,contentDetails", mine=True).execute()
    items = response.get("items", [])
    if not items:
        raise HTTPException(status_code=404, detail="No YouTube channel was found for the connected Google account.")
    channel = items[0]
    statistics = channel.get("statistics", {})
    related = channel.get("contentDetails", {}).get("relatedPlaylists", {})
    uploads_playlist = related.get("uploads")
    upload_count = 0
    if uploads_playlist:
        playlist = youtube.playlistItems().list(
            part="id",
            playlistId=uploads_playlist,
            maxResults=1,
        ).execute()
        upload_count = int(playlist.get("pageInfo", {}).get("totalResults", 0))
    return {
        "channel_id": channel.get("id"),
        "channel_title": channel.get("snippet", {}).get("title", "YouTube channel"),
        "channel_thumbnail": channel.get("snippet", {}).get("thumbnails", {}).get("default", {}).get("url"),
        "subscriber_count": int(statistics.get("subscriberCount", 0)),
        "subscriber_count_hidden": bool(statistics.get("hiddenSubscriberCount", False)),
        "channel_total_views": int(statistics.get("viewCount", 0)),
        "channel_total_uploads": upload_count,
        "uploads_playlist_id": uploads_playlist,
    }


_short_count_cache: dict[str, tuple[float, dict[str, Any]]] = {}
_SHORTS_CACHE_TTL_SECONDS = 1800


def _parse_youtube_duration(value: str) -> float | None:
    match = re.fullmatch(
        r"P(?:(?P<days>\d+(?:\.\d+)?)D)?T(?:(?P<hours>\d+(?:\.\d+)?)H)?(?:(?P<minutes>\d+(?:\.\d+)?)M)?(?:(?P<seconds>\d+(?:\.\d+)?)S)?",
        value or "",
    )
    if not match:
        return None
    parts = {key: float(number or 0) for key, number in match.groupdict().items()}
    return parts["days"] * 86400 + parts["hours"] * 3600 + parts["minutes"] * 60 + parts["seconds"]


def _video_is_standard_short(video: dict[str, Any]) -> tuple[bool | None, str]:
    snippet = video.get("snippet", {})
    published_at = str(snippet.get("publishedAt") or "")
    published_date = published_at[:10]
    if not published_date:
        return None, "publish_date_unavailable"
    if published_date < "2020-09-01":
        return False, "outside_standard_shorts_period"

    details = video.get("fileDetails")
    streams = (details or {}).get("videoStreams", [])
    if not streams:
        return None, "file_dimensions_unavailable"

    try:
        stream = max(streams, key=lambda item: int(item.get("widthPixels", 0)) * int(item.get("heightPixels", 0)))
        width = int(stream.get("widthPixels") or 0)
        height = int(stream.get("heightPixels") or 0)
        rotation = str(stream.get("rotation") or "none")
        if rotation in {"clockwise", "counterClockwise"}:
            width, height = height, width
        if width <= 0 or height <= 0:
            return None, "file_dimensions_unavailable"
        duration_seconds = float(details.get("durationMs") or 0) / 1000
        if duration_seconds <= 0:
            duration_seconds = _parse_youtube_duration(video.get("contentDetails", {}).get("duration", "")) or 0
        if duration_seconds <= 0:
            return None, "file_duration_unavailable"
    except (TypeError, ValueError, AttributeError):
        return None, "file_metadata_invalid"

    three_minute_start = os.getenv("YOUTUBE_SHORTS_THREE_MINUTE_START_DATE", "2024-10-15").strip()
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", three_minute_start):
        three_minute_start = "2024-10-15"
    maximum_duration = 60 if published_date < three_minute_start else 180
    is_square_or_vertical = width <= height
    is_short = is_square_or_vertical and duration_seconds <= maximum_duration
    return is_short, "identified_by_uploaded_dimensions_and_duration"


def _count_channel_shorts(youtube: Any, playlist_id: str | None) -> dict[str, Any]:
    if not playlist_id:
        return {
            "total_channel_shorts": 0,
            "shorts_count_is_complete": False,
            "shorts_scan_count": 0,
            "shorts_scan_limit": 0,
            "shorts_metadata_unavailable": 0,
            "shorts_count_note": "The uploads playlist is not available, so the channel Shorts count cannot be identified.",
        }

    three_minute_start = os.getenv("YOUTUBE_SHORTS_THREE_MINUTE_START_DATE", "2024-10-15").strip()
    cache_key = f"{playlist_id}:{three_minute_start}"
    cached = _short_count_cache.get(cache_key)
    if cached and time.monotonic() - cached[0] < _SHORTS_CACHE_TTL_SECONDS:
        return dict(cached[1])

    scan_limit = max(50, min(int(os.getenv("YOUTUBE_SHORTS_SCAN_LIMIT", "5000")), 50000))
    video_ids: list[str] = []
    page_token = None
    scan_complete = True
    while True:
        params = {
            "part": "contentDetails",
            "playlistId": playlist_id,
            "maxResults": 50,
        }
        if page_token:
            params["pageToken"] = page_token
        response = youtube.playlistItems().list(**params).execute()
        for item in response.get("items", []):
            video_id = item.get("contentDetails", {}).get("videoId")
            if video_id:
                video_ids.append(video_id)
        page_token = response.get("nextPageToken")
        if not page_token:
            break
        if len(video_ids) >= scan_limit:
            scan_complete = False
            video_ids = video_ids[:scan_limit]
            break

    shorts_count = 0
    metadata_unavailable = 0
    for offset in range(0, len(video_ids), 50):
        batch = video_ids[offset:offset + 50]
        response = youtube.videos().list(
            part="snippet,contentDetails,fileDetails",
            id=",".join(batch),
        ).execute()
        returned = {item.get("id"): item for item in response.get("items", [])}
        metadata_unavailable += max(0, len(batch) - len(returned))
        for video_id in batch:
            video = returned.get(video_id)
            if not video:
                continue
            classification, _reason = _video_is_standard_short(video)
            if classification is None:
                metadata_unavailable += 1
            elif classification:
                shorts_count += 1

    is_complete = scan_complete and metadata_unavailable == 0
    result = {
        "total_channel_shorts": shorts_count,
        "shorts_count_is_complete": is_complete,
        "shorts_scan_count": len(video_ids),
        "shorts_scan_limit": scan_limit,
        "shorts_metadata_unavailable": metadata_unavailable,
        "shorts_count_note": (
            "Complete metadata scan using standard-channel Shorts duration and aspect-ratio rules. Official Artist Channels can use a different effective date."
            if is_complete
            else "At least this many Shorts were identified. Some upload metadata was unavailable or the scan reached its limit. Official Artist Channels can use a different effective date."
        ),
    }
    _short_count_cache[cache_key] = (time.monotonic(), dict(result))
    return result


def _recent_uploads(youtube: Any, playlist_id: str | None) -> list[dict[str, Any]]:
    if not playlist_id:
        return []
    playlist = youtube.playlistItems().list(
        part="contentDetails",
        playlistId=playlist_id,
        maxResults=12,
    ).execute()
    ids = [
        item.get("contentDetails", {}).get("videoId")
        for item in playlist.get("items", [])
        if item.get("contentDetails", {}).get("videoId")
    ]
    if not ids:
        return []
    response = youtube.videos().list(
        part="snippet,statistics,contentDetails,status",
        id=",".join(ids),
    ).execute()
    videos = []
    for item in response.get("items", []):
        snippet = item.get("snippet", {})
        stats = item.get("statistics", {})
        videos.append({
            "video_id": item.get("id"),
            "title": snippet.get("title", "Untitled video"),
            "published_at": snippet.get("publishedAt"),
            "thumbnail": snippet.get("thumbnails", {}).get("medium", {}).get("url")
                or snippet.get("thumbnails", {}).get("default", {}).get("url"),
            "views": int(stats.get("viewCount", 0)),
            "likes": int(stats.get("likeCount", 0)),
            "comments": int(stats.get("commentCount", 0)),
            "privacy_status": item.get("status", {}).get("privacyStatus"),
            "duration": item.get("contentDetails", {}).get("duration"),
            "youtube_url": f"https://www.youtube.com/watch?v={item.get('id')}",
        })
    videos.sort(key=lambda item: item.get("published_at") or "", reverse=True)
    return videos


def _shorts_analytics(analytics: Any, days: int) -> dict[str, Any]:
    today = date.today()
    start_date = today - timedelta(days=days - 1)
    metrics = "views,engagedViews,likes,comments,shares,estimatedMinutesWatched"
    all_time = analytics.reports().query(
        ids="channel==MINE",
        startDate="2019-01-01",
        endDate=today.isoformat(),
        metrics="views,engagedViews,estimatedMinutesWatched",
        dimensions="creatorContentType",
    ).execute()
    all_time_rows = _rows_by_header(all_time)
    shorts_all_time = next((row for row in all_time_rows if row.get("creatorContentType") == "SHORTS"), {})
    recent = analytics.reports().query(
        ids="channel==MINE",
        startDate=start_date.isoformat(),
        endDate=today.isoformat(),
        metrics="views,engagedViews,likes,comments,shares,estimatedMinutesWatched",
        dimensions="day,creatorContentType",
    ).execute()
    recent_rows = [row for row in _rows_by_header(recent) if row.get("creatorContentType") == "SHORTS"]
    recent_totals: dict[str, int | float] = {
        key: sum(float(row.get(key) or 0) for row in recent_rows)
        for key in ["views", "engagedViews", "likes", "comments", "shares", "estimatedMinutesWatched"]
    }
    daily = [
        {
            "date": row.get("day"),
            "views": int(float(row.get("views") or 0)),
            "engaged_views": int(float(row.get("engagedViews") or 0)),
        }
        for row in recent_rows
    ]
    top = analytics.reports().query(
        ids="channel==MINE",
        startDate="2019-01-01",
        endDate=today.isoformat(),
        metrics=metrics + ",averageViewDuration",
        dimensions="video,creatorContentType",
        sort="-views",
        maxResults=200,
    ).execute()
    short_videos = [
        row for row in _rows_by_header(top)
        if row.get("creatorContentType") == "SHORTS"
    ]
    return {
        "lifetime": {key: float(shorts_all_time.get(key) or 0) for key in ["views", "engagedViews", "likes", "comments", "shares", "estimatedMinutesWatched"]},
        "recent": recent_totals,
        "daily": daily,
        "recent_days": days,
        "top_shorts_analytics_rows": short_videos,
        "top_shorts_limit": 200,
        "top_shorts_may_be_capped": len(short_videos) >= 200,
        "metric_note": "Since March 31, 2025, Shorts views count starts and replays; engaged views preserve the previous engaged-view definition.",
    }


@router.get("/dashboard")
def youtube_dashboard(days: int = Query(default=28, ge=7, le=365)):
    youtube, analytics = _google_services()
    try:
        channel = _get_channel_summary(youtube)
        shorts_count = _count_channel_shorts(youtube, channel.get("uploads_playlist_id"))
        channel.update(shorts_count)
        shorts = _shorts_analytics(analytics, days)
        analytics_rows = shorts.pop("top_shorts_analytics_rows", [])
        short_ids = [str(row.get("video")) for row in analytics_rows if row.get("video")]
        details_by_id: dict[str, dict[str, Any]] = {}
        for offset in range(0, len(short_ids), 50):
            batch_ids = short_ids[offset:offset + 50]
            if not batch_ids:
                continue
            detail_response = youtube.videos().list(
                part="snippet,statistics,contentDetails,status",
                id=",".join(batch_ids),
            ).execute()
            for item in detail_response.get("items", []):
                snippet = item.get("snippet", {})
                stats = item.get("statistics", {})
                details_by_id[item.get("id")] = {
                    "video_id": item.get("id"),
                    "title": snippet.get("title", "Untitled Short"),
                    "published_at": snippet.get("publishedAt"),
                    "thumbnail": snippet.get("thumbnails", {}).get("medium", {}).get("url")
                        or snippet.get("thumbnails", {}).get("default", {}).get("url"),
                    "youtube_url": f"https://www.youtube.com/shorts/{item.get('id')}",
                    "channel_views": int(stats.get("viewCount", 0)),
                    "likes": int(stats.get("likeCount", 0)),
                    "comments": int(stats.get("commentCount", 0)),
                    "duration": item.get("contentDetails", {}).get("duration"),
                    "privacy_status": item.get("status", {}).get("privacyStatus"),
                }
        shorts["top_videos"] = [
            {
                **details_by_id.get(str(row.get("video")), {"video_id": str(row.get("video"))}),
                "analytics_views": int(float(row.get("views") or 0)),
                "engaged_views": int(float(row.get("engagedViews") or 0)),
                "analytics_likes": int(float(row.get("likes") or 0)),
                "analytics_comments": int(float(row.get("comments") or 0)),
                "shares": int(float(row.get("shares") or 0)),
                "watch_time_minutes": float(row.get("estimatedMinutesWatched") or 0),
                "average_view_duration": float(row.get("averageViewDuration") or 0),
            }
            for row in analytics_rows
        ]
        shorts["shorts_in_top_report"] = len(analytics_rows)
        uploads = _recent_uploads(youtube, channel.get("uploads_playlist_id"))
        local_counts = project_counts()
        return {
            "connected": True,
            "channel": channel,
            "shorts": shorts,
            "recent_uploads": uploads,
            "personal_studio": local_counts,
            "refreshed_at": date.today().isoformat(),
        }
    except HttpError as exc:
        raise HTTPException(status_code=502, detail="YouTube returned an error while loading channel analytics. Check API access and try again.") from exc


def _validate_vertical_short_video(video_path: Path) -> dict[str, Any]:
    configured = os.getenv("FFPROBE_COMMAND", "ffprobe").strip()
    executable = shutil.which(configured) or (configured if Path(configured).expanduser().is_file() else None)
    if not executable:
        raise HTTPException(status_code=503, detail="FFprobe is required to verify that the upload is a vertical Short. Install FFmpeg/FFprobe first.")
    try:
        result = subprocess.run(
            [
                executable,
                "-v", "error",
                "-show_entries", "stream=codec_type,width,height",
                "-show_entries", "format=duration",
                "-of", "json",
                str(video_path),
            ],
            capture_output=True,
            text=True,
            timeout=30,
            check=False,
        )
        if result.returncode != 0:
            raise HTTPException(status_code=422, detail="FFprobe could not read this video file.")
        probe = json.loads(result.stdout or "{}")
        video_stream = next((stream for stream in probe.get("streams", []) if stream.get("codec_type") == "video"), None)
        if not video_stream:
            raise HTTPException(status_code=422, detail="The file does not contain a video stream.")
        width = int(video_stream.get("width") or 0)
        height = int(video_stream.get("height") or 0)
        duration = float(probe.get("format", {}).get("duration") or 0)
        if width <= 0 or height <= width:
            raise HTTPException(status_code=422, detail="This upload must be portrait/vertical (height greater than width) to be counted as a Short.")
        if duration <= 0 or duration > 180:
            raise HTTPException(status_code=422, detail=f"This studio currently accepts Shorts up to 180 seconds. Detected duration: {duration:.1f} seconds.")
        return {"width": width, "height": height, "duration_seconds": duration}
    except HTTPException:
        raise
    except (ValueError, KeyError, OSError, subprocess.TimeoutExpired, json.JSONDecodeError) as exc:
        raise HTTPException(status_code=422, detail="Could not validate the selected video. Export a standard vertical MP4 and try again.") from exc

def _upload_video_path(
    video_path: Path,
    *,
    mimetype: str,
    title: str,
    description: str,
    tags: str,
    privacy_status: str,
    made_for_kids: str,
) -> dict[str, Any]:
    if privacy_status not in {"private", "unlisted", "public"}:
        raise HTTPException(status_code=422, detail="Privacy must be private, unlisted, or public.")
    if made_for_kids not in {"true", "false"}:
        raise HTTPException(status_code=422, detail="Choose whether this video is made for kids.")
    if not title.strip() or len(title.strip()) > 100:
        raise HTTPException(status_code=422, detail="The video title must contain 1–100 characters.")
    if len(description) > 5000:
        raise HTTPException(status_code=422, detail="The description cannot exceed 5,000 characters.")
    if not video_path.is_file() or video_path.stat().st_size <= 0:
        raise HTTPException(status_code=400, detail="The selected video file is empty or missing.")
    if video_path.stat().st_size > 512 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="This personal studio upload limit is 512 MB.")

    video_info = _validate_vertical_short_video(video_path)
    youtube, _ = _google_services()
    tag_list = list(dict.fromkeys(item.strip() for item in re.split(r"[,;\n]", tags or "") if item.strip()))
    if len(tag_list) > 30 or sum(len(item) for item in tag_list) + max(0, len(tag_list) - 1) > 500:
        raise HTTPException(status_code=422, detail="Use at most 30 tags and keep their combined length under 500 characters.")
    body = {
        "snippet": {
            "title": title.strip(),
            "description": description,
            "categoryId": "22",
            **({"tags": tag_list} if tag_list else {}),
        },
        "status": {
            "privacyStatus": privacy_status,
            "selfDeclaredMadeForKids": made_for_kids == "true",
        },
    }
    media = MediaFileUpload(
        str(video_path),
        mimetype=mimetype,
        chunksize=8 * 1024 * 1024,
        resumable=True,
    )
    try:
        result = youtube.videos().insert(part="snippet,status", body=body, media_body=media).execute()
    except HttpError as exc:
        raise HTTPException(status_code=502, detail="YouTube could not publish this video. Check channel upload permissions and API quota.") from exc
    video_id = result.get("id")
    if not video_id:
        raise HTTPException(status_code=502, detail="YouTube did not return a video ID after upload.")
    record_youtube_upload(video_id, title.strip(), privacy_status)
    _short_count_cache.clear()
    return {
        "uploaded": True,
        "video_id": video_id,
        "title": title.strip(),
        "privacy_status": privacy_status,
        "video": video_info,
        "youtube_url": f"https://www.youtube.com/shorts/{video_id}",
        "message": "Video uploaded. YouTube may take some time to finish processing it.",
    }


@router.post("/upload")
async def youtube_upload(
    file: UploadFile = File(...),
    title: str = Form(..., min_length=1, max_length=100),
    description: str = Form(default="", max_length=5000),
    tags: str = Form(default="", max_length=1000),
    privacy_status: str = Form(default="private"),
    made_for_kids: str = Form(default=""),
):
    if file.content_type not in {"video/mp4", "video/quicktime", "video/webm"}:
        raise HTTPException(status_code=415, detail="Upload a supported video file (MP4, MOV, or WebM).")

    maximum_bytes = 512 * 1024 * 1024
    suffix = Path(file.filename or "short.mp4").suffix or ".mp4"
    temporary_path: Path | None = None
    total_bytes = 0
    try:
        with tempfile.NamedTemporaryFile(prefix="creator-short-", suffix=suffix, delete=False) as temporary:
            temporary_path = Path(temporary.name)
            while True:
                chunk = await file.read(8 * 1024 * 1024)
                if not chunk:
                    break
                total_bytes += len(chunk)
                if total_bytes > maximum_bytes:
                    raise HTTPException(status_code=413, detail="This personal studio upload limit is 512 MB.")
                temporary.write(chunk)

        if total_bytes == 0:
            raise HTTPException(status_code=400, detail="The selected video file is empty.")
        return _upload_video_path(
            temporary_path,
            mimetype=file.content_type,
            title=title,
            description=description,
            tags=tags,
            privacy_status=privacy_status,
            made_for_kids=made_for_kids,
        )
    finally:
        if temporary_path:
            temporary_path.unlink(missing_ok=True)
        await file.close()


@router.post("/upload-render/{job_id}")
def youtube_upload_render(
    job_id: int,
    title: str = Form(..., min_length=1, max_length=100),
    description: str = Form(default="", max_length=5000),
    tags: str = Form(default="", max_length=1000),
    privacy_status: str = Form(default="private"),
    made_for_kids: str = Form(default=""),
):
    job = get_render_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Render job not found.")
    if job.get("status") != "completed" or not job.get("output_path"):
        raise HTTPException(status_code=409, detail="The rendered video is not ready yet.")
    root = render_directory()
    video_path = Path(job["output_path"]).resolve()
    if root not in video_path.parents or not video_path.is_file():
        raise HTTPException(status_code=404, detail="The rendered video file is missing or outside the private render folder.")
    return _upload_video_path(
        video_path,
        mimetype="video/mp4",
        title=title,
        description=description,
        tags=tags,
        privacy_status=privacy_status,
        made_for_kids=made_for_kids,
    )
