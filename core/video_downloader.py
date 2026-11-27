import os
import re
import time
import subprocess
import yt_dlp

def get_platform_name(url: str) -> str:
    """Xác định tên nền tảng từ URL hỗ trợ đa nền tảng toàn diện."""
    url_lower = url.lower()
    if "tiktok.com" in url_lower:
        return "TikTok"
    elif "douyin.com" in url_lower or "iesdouyin.com" in url_lower:
        return "Douyin"
    elif "youtube.com" in url_lower or "youtu.be" in url_lower:
        return "YouTube"
    elif "facebook.com" in url_lower or "fb.watch" in url_lower or "fb.com" in url_lower:
        return "Facebook"
    elif "instagram.com" in url_lower:
        return "Instagram"
    elif "twitter.com" in url_lower or "x.com" in url_lower:
        return "Twitter / X"
    elif "threads.net" in url_lower or "threads.com" in url_lower:
        return "Threads"
    elif "bilibili.com" in url_lower or "b23.tv" in url_lower:
        return "Bilibili"
    elif "pinterest.com" in url_lower or "pin.it" in url_lower:
        return "Pinterest"
    elif "reddit.com" in url_lower or "redd.it" in url_lower:
        return "Reddit"
    elif "soundcloud.com" in url_lower:
        return "SoundCloud"
    elif "capcut.com" in url_lower:
        return "CapCut"
    elif "vimeo.com" in url_lower:
        return "Vimeo"
    elif "kuaishou.com" in url_lower or "kwai.com" in url_lower:
        return "Kuaishou / Kwai"
    elif "dailymotion.com" in url_lower or "dai.ly" in url_lower:
        return "Dailymotion"
    elif "twitch.tv" in url_lower:
        return "Twitch"
    elif "weibo.com" in url_lower or "weibo.cn" in url_lower:
        return "Weibo"
    elif "xiaohongshu.com" in url_lower or "xhslink.com" in url_lower:
        return "Tiểu Hồng Thư (Xiaohongshu)"
    else:
        return "Đa Nền Tảng (Trực Tuyến)"

def sanitize_downloader_error(err, url: str = "") -> str:
    """
    Chuẩn hóa thông báo lỗi sang tiếng Việt lịch sự, thân thiện và xóa sạch 100%
    dấu vết của các thư viện mã nguồn mở (yt-dlp, ffmpeg, github, CLI flags...).
    """
    err_str = str(err).strip()
    platform = get_platform_name(url) if url else ""
    err_lower = err_str.lower()

    if any(k in err_lower for k in ["empty media response", "login", "cookies", "not granting access", "private", "checkpoint", "authentication"]):
        if platform:
            return f"Không thể tải nội dung: Nội dung trên {platform} này được đặt ở chế độ riêng tư, giới hạn người xem hoặc yêu cầu đăng nhập tài khoản. Vui lòng thử một liên kết công khai khác."
        return "Không thể tải: Nội dung này đang ở chế độ riêng tư hoặc yêu cầu đăng nhập tài khoản. Vui lòng thử liên kết công khai khác."

    if any(k in err_lower for k in ["video unavailable", "not found", "404", "deleted", "this post is unavailable"]):
        return f"Không tìm thấy video/âm thanh trên {platform or 'nền tảng'}. Liên kết có thể đã bị xóa hoặc không còn tồn tại."

    if any(k in err_lower for k in ["unsupported url", "not a valid url", "invalid url"]):
        return "Đường dẫn không hợp lệ hoặc trang web không được hỗ trợ. Vui lòng kiểm tra lại liên kết video/âm thanh."

    if any(k in err_lower for k in ["network", "timeout", "connection", "timed out", "unreachable"]):
        return "Không thể kết nối tới máy chủ video tại thời điểm này. Vui lòng kiểm tra lại đường truyền mạng hoặc thử lại sau giây lát."

    # Lọc bỏ toàn bộ từ khóa kỹ thuật và thư viện mở
    clean = re.sub(r'ERROR:\s*\[.*?\]\s*', '', err_str)
    clean = re.sub(r'https?://\S+', '', clean)
    clean = re.sub(r'--[\w-]+', '', clean)
    clean = re.sub(r'\b(yt-dlp|youtube-dl|yt_dlp|ffmpeg|ffprobe|github|python|traceback|line \d+|in <module>)\b', '', clean, flags=re.IGNORECASE)
    clean = clean.strip(" :-\n\r\t")

    if not clean or len(clean) > 80:
        return f"Không thể tải từ liên kết {platform or 'này'}. Vui lòng kiểm tra liên kết có đang công khai và truy cập bình thường trên trình duyệt."

    return f"Không thể tải: {clean}"

def normalize_media_for_compatibility(filepath: str) -> str:
    """
    Kiểm tra và chuẩn hóa toàn diện cả Video và Audio sang chuẩn tương thích 100% mọi thiết bị:
    - Apple iOS (iPhone, iPad, Safari, QuickTime, Apple Photos, Files app):
      BẮT BUỘC Video Codec H.264 (avc1) + Định dạng pixel yuv420p + moov atom faststart.
    - Audio Codec AAC 192k stereo (cho video) hoặc MP3 320k (cho audio thuần).
    - Tự động nhận diện video vs audio thuần để tối ưu chuẩn xác.
    """
    if not os.path.exists(filepath):
        return filepath

    try:
        # Probe video codec and pixel format
        cmd_v = [
            'ffprobe', '-v', 'error',
            '-select_streams', 'v:0',
            '-show_entries', 'stream=codec_name,pix_fmt',
            '-of', 'default=noprint_wrappers=1:nokey=1',
            filepath
        ]
        res_v = subprocess.run(cmd_v, capture_output=True, text=True)
        v_lines = res_v.stdout.strip().splitlines()
        vcodec = v_lines[0].lower() if len(v_lines) > 0 else ""
        pix_fmt = v_lines[1].lower() if len(v_lines) > 1 else ""

        cmd_a = [
            'ffprobe', '-v', 'error',
            '-select_streams', 'a:0',
            '-show_entries', 'stream=codec_name',
            '-of', 'default=noprint_wrappers=1:nokey=1',
            filepath
        ]
        res_a = subprocess.run(cmd_a, capture_output=True, text=True)
        acodec = res_a.stdout.strip().lower()

        has_video = bool(vcodec)
        has_audio = bool(acodec)

        # Trường hợp 1: Tệp âm thanh thuần túy (SoundCloud, Podcast...)
        if not has_video and has_audio:
            if filepath.lower().endswith('.mp3'):
                return filepath
            mp3_out = os.path.splitext(filepath)[0] + ".mp3"
            cmd_a_only = ['ffmpeg', '-y', '-i', filepath, '-c:a', 'libmp3lame', '-b:a', '320k', mp3_out]
            res_conv = subprocess.run(cmd_a_only, capture_output=True)
            if res_conv.returncode == 0 and os.path.exists(mp3_out):
                return mp3_out
            return filepath

        # Trường hợp 2: Tệp Video
        needs_video_transcode = has_video and (vcodec not in ['h264', 'avc1'] or pix_fmt != 'yuv420p')
        needs_audio_transcode = has_audio and (acodec != 'aac')

        if not needs_video_transcode and not needs_audio_transcode:
            return filepath

        dir_name = os.path.dirname(filepath)
        file_name = os.path.basename(filepath)
        temp_output = os.path.join(dir_name, f"compat_{file_name}")

        cmd_fix = ['ffmpeg', '-y', '-i', filepath]
        if needs_video_transcode:
            cmd_fix.extend(['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'fast', '-crf', '20'])
        else:
            cmd_fix.extend(['-c:v', 'copy'])

        if needs_audio_transcode:
            cmd_fix.extend(['-c:a', 'aac', '-b:a', '192k'])
        else:
            cmd_fix.extend(['-c:a', 'copy'])

        cmd_fix.extend(['-movflags', '+faststart', temp_output])

        res = subprocess.run(cmd_fix, capture_output=True)
        if res.returncode == 0 and os.path.exists(temp_output):
            for _ in range(5):
                try:
                    os.replace(temp_output, filepath)
                    return filepath
                except Exception:
                    time.sleep(0.2)
            if os.path.exists(temp_output):
                return temp_output
    except Exception as e:
        print(f"Warning: normalize_media_for_compatibility error: {e}")

    return filepath

def normalize_audio_stream(filepath: str) -> str:
    """Tương thích ngược với các module cũ gọi normalize_audio_stream."""
    return normalize_media_for_compatibility(filepath)

def download_online_video(url: str, output_dir: str = "downloads", progress_callback = None) -> dict:
    """
    Tải video trực tuyến từ Facebook, TikTok, Instagram Reels.
    - Giữ nguyên 100% chất lượng gốc cao nhất (1080p, 2K, 4K).
    - Tải luồng video sạch không chứa logo/watermark của nền tảng (đặc biệt là TikTok).
    - Bảo toàn 100% âm thanh giọng nói và nhạc nền gốc.
    """
    os.makedirs(output_dir, exist_ok=True)
    platform = get_platform_name(url)

    def ydl_hook(d):
        if progress_callback and d.get('status') == 'downloading':
            total = d.get('total_bytes') or d.get('total_bytes_estimate') or 0
            downloaded = d.get('downloaded_bytes', 0)
            if total > 0:
                pct = downloaded / total
                progress_callback(pct, f"Đang tải {platform}... {int(pct * 100)}%")

    ydl_opts = {
        'outtmpl': os.path.join(output_dir, '%(title).60s_%(id)s.%(ext)s'),
        'merge_output_format': 'mp4',
        'noplaylist': True,
        'progress_hooks': [ydl_hook] if progress_callback else [],
        'quiet': True,
        'no_warnings': True,
        'retries': 3,
        'windowsfilenames': True,
        'restrictfilenames': True,
        'http_headers': {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9,vi;q=0.8',
            'Sec-Fetch-Mode': 'navigate'
        }
    }

    # Cấu hình tối ưu riêng cho từng nền tảng video & âm thanh
    if platform in ["TikTok", "Douyin"]:
        # TikTok & Douyin: Ưu tiên stream H.264/avc1 sạch không logo từ CDN và âm thanh gốc
        ydl_opts['format'] = 'bestvideo[vcodec^=avc1]+bestaudio[acodec^=mp4a]/bestvideo[vcodec^=h264]+bestaudio/best[vcodec^=avc1]/best[vcodec^=h264]/best[vcodec!=none][acodec!=none]/best'
        ydl_opts['extractor_args'] = {
            'tiktok': {
                'app_version': ['34.1.2']
            }
        }
    elif platform == "YouTube":
        # YouTube: Hỗ trợ cả Shorts và Video chuẩn lên tới 4K 60FPS
        ydl_opts['format'] = 'bestvideo[ext=mp4][vcodec^=avc1]+bestaudio[ext=m4a]/bestvideo[ext=mp4]+bestaudio[ext=m4a]/bestvideo+bestaudio/best[ext=mp4]/best'
    elif platform in ["Instagram", "Threads"]:
        ydl_opts['format'] = 'bestvideo[vcodec^=avc1][ext=mp4]+bestaudio[ext=m4a]/bestvideo[vcodec^=h264]+bestaudio/bestvideo+bestaudio/best[ext=mp4]/best'
        ydl_opts['http_headers']['Referer'] = 'https://www.instagram.com/'
    elif platform == "Facebook":
        ydl_opts['format'] = 'bestvideo[vcodec^=avc1][ext=mp4]+bestaudio[ext=m4a]/bestvideo[vcodec^=h264]+bestaudio/bestvideo+bestaudio/best[ext=mp4]/best'
    elif platform in ["Twitter / X", "X"]:
        ydl_opts['format'] = 'best[ext=mp4]/best'
        ydl_opts['http_headers']['Referer'] = 'https://x.com/'
    elif platform == "Bilibili":
        ydl_opts['format'] = 'bestvideo[vcodec^=avc1]+bestaudio/bestvideo+bestaudio/best[ext=mp4]/best'
        ydl_opts['http_headers']['Referer'] = 'https://www.bilibili.com/'
    elif platform == "SoundCloud":
        # SoundCloud: Âm thanh chất lượng cao
        ydl_opts['format'] = 'bestaudio/best'
    else:
        # Đa nền tảng (Pinterest, Reddit, CapCut, Vimeo, Kuaishou, Dailymotion... và 1.800+ web khác)
        ydl_opts['format'] = 'bestvideo[vcodec^=avc1][ext=mp4]+bestaudio[ext=m4a]/bestvideo[ext=mp4]+bestaudio/best[ext=mp4]/best'

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=True)
            # Lấy đường dẫn file đã tải về
            if 'requested_downloads' in info and len(info['requested_downloads']) > 0:
                filepath = info['requested_downloads'][0]['filepath']
            else:
                filepath = ydl.prepare_filename(info)
                if not os.path.exists(filepath):
                    base, _ = os.path.splitext(filepath)
                    filepath = base + ".mp4"

            # Chuẩn hóa toàn diện video & audio: Tương thích 100% Apple iOS (iPhone/iPad), Safari, Android, Windows
            filepath = normalize_media_for_compatibility(filepath)

            # Đảm bảo tên tệp 100% an toàn cho URL (loại bỏ triệt để #, ?, %, &, dấu cách, emoji gây lỗi .mp4.json trên iOS Safari)
            from urllib.parse import quote
            base_dir = os.path.dirname(filepath)
            raw_name = os.path.basename(filepath)
            name_stem, name_ext = os.path.splitext(raw_name)
            safe_stem = re.sub(r'[^a-zA-Z0-9._-]+', '_', name_stem).strip('._-') or f"media_{int(time.time())}"
            safe_name = f"{safe_stem}{name_ext.lower()}"
            safe_path = os.path.join(base_dir, safe_name)
            if safe_path != filepath:
                try:
                    if os.path.exists(safe_path):
                        os.remove(safe_path)
                    os.rename(filepath, safe_path)
                    filepath = safe_path
                except Exception:
                    pass

            title = info.get('title', 'Video')
            is_audio_only = filepath.lower().endswith(('.mp3', '.m4a', '.opus', '.wav', '.flac', '.ogg', '.aac', '.weba'))
            
            resolution = "Âm thanh MP3 (320kbps)" if is_audio_only else f"{info.get('width', 'N/A')}x{info.get('height', 'N/A')}"
            duration = info.get('duration', 0)
            thumbnail = info.get('thumbnail')

            # Tạo thumbnail cục bộ nếu thumbnail online không có hoặc chặn CORS
            thumb_filename = f"{os.path.splitext(os.path.basename(filepath))[0]}_thumb.jpg"
            thumb_path = os.path.join(output_dir, thumb_filename)
            if not os.path.exists(thumb_path) and not is_audio_only:
                try:
                    cmd_thumb = ['ffmpeg', '-y', '-ss', '00:00:01', '-i', filepath, '-vframes', '1', '-q:v', '2', thumb_path]
                    subprocess.run(cmd_thumb, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=5)
                except Exception:
                    pass

            # Xử lý tệp MP3 cho tải âm thanh
            if is_audio_only:
                audio_filename = os.path.basename(filepath)
                audio_path = filepath
            else:
                audio_filename = f"{os.path.splitext(os.path.basename(filepath))[0]}.mp3"
                audio_path = os.path.join(output_dir, audio_filename)
                if not os.path.exists(audio_path):
                    try:
                        cmd_mp3 = ['ffmpeg', '-y', '-i', filepath, '-vn', '-c:a', 'libmp3lame', '-q:a', '2', audio_path]
                        subprocess.run(cmd_mp3, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=8)
                    except Exception:
                        audio_path = None

            return {
                "file_path": filepath,
                "file_name": os.path.basename(filepath),
                "title": title,
                "platform": platform,
                "resolution": resolution,
                "duration": f"{int(duration // 60)}:{int(duration % 60):02d}" if duration else "N/A",
                "thumbnail_url": f"/downloads/{quote(thumb_filename)}" if os.path.exists(thumb_path) else thumbnail,
                "download_url": f"/downloads/{quote(os.path.basename(filepath))}",
                "audio_url": f"/downloads/{quote(audio_filename)}" if audio_path and os.path.exists(audio_path) else None
            }
    except Exception as e:
        clean_msg = sanitize_downloader_error(e, url)
        raise RuntimeError(clean_msg) from None

import zipfile
from datetime import datetime

def download_batch_videos(urls: list[str], output_dir: str = "downloads", progress_callback = None) -> dict:
    """
    Tải hàng loạt video từ danh sách đường link (TikTok, Facebook, Instagram Reels):
    - Tự động lọc các đường link hợp lệ, loại bỏ link trùng.
    - Tải tuần tự an toàn từng video, xử lý ngoại lệ độc lập để lỗi 1 link không làm ngắt tiến trình.
    - Đóng gói toàn bộ video tải thành công vào 1 file ZIP duy nhất để tải về 1-click.
    """
    os.makedirs(output_dir, exist_ok=True)
    clean_urls = []
    for u in urls:
        u_clean = u.strip()
        if u_clean and u_clean not in clean_urls and (u_clean.startswith("http://") or u_clean.startswith("https://")):
            clean_urls.append(u_clean)

    if not clean_urls:
        raise ValueError("Không tìm thấy đường link video hợp lệ nào trong danh sách. Vui lòng dán mỗi đường dẫn bắt đầu bằng http:// hoặc https:// trên một dòng.")

    total = len(clean_urls)
    results = []
    success_files = []

    for idx, url in enumerate(clean_urls):
        def single_cb(sub_pct, text):
            if progress_callback:
                overall_pct = (idx + sub_pct) / total
                progress_callback(overall_pct, f"[{idx+1}/{total}] {text}")

        try:
            res = download_online_video(url, output_dir=output_dir, progress_callback=single_cb)
            results.append({
                "url": url,
                "status": "success",
                "title": res["title"],
                "file_path": res["file_path"],
                "resolution": res["resolution"],
                "duration": res["duration"],
                "platform": res["platform"]
            })
            success_files.append(res["file_path"])
        except Exception as e:
            results.append({
                "url": url,
                "status": "error",
                "error": sanitize_downloader_error(e, url)
            })

    # Tạo tệp nén ZIP nếu có ít nhất 1 video tải thành công
    zip_path = None
    if success_files:
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        zip_name = f"Batch_Videos_{timestamp}.zip"
        zip_path = os.path.join(output_dir, zip_name)
        with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zf:
            for f in success_files:
                zf.write(f, os.path.basename(f))

    if progress_callback:
        progress_callback(1.0, f"Đã hoàn thành {len(success_files)}/{total} video!")

    return {
        "total": total,
        "success_count": len(success_files),
        "failed_count": total - len(success_files),
        "results": results,
        "files": success_files,
        "zip_path": zip_path,
        "zip_name": os.path.basename(zip_path) if zip_path else None,
        "zip_url": f"/downloads/{os.path.basename(zip_path)}" if zip_path else None
    }
