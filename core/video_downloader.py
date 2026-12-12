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
            '-show_entries', 'stream=codec_name,pix_fmt,height',
            '-of', 'default=noprint_wrappers=1',
            filepath
        ]
        res_v = subprocess.run(cmd_v, capture_output=True, text=True)
        v_meta = {}
        for line in res_v.stdout.strip().splitlines():
            if '=' in line:
                k, val = line.split('=', 1)
                v_meta[k.strip()] = val.strip().lower()
        vcodec = v_meta.get('codec_name', '')
        pix_fmt = v_meta.get('pix_fmt', '')
        raw_h = v_meta.get('height', '')
        v_height = int(raw_h) if raw_h.isdigit() else 0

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
        # Video > 1080p (2K/4K/8K, thường là VP9/AV1): giữ nguyên luồng gốc (-c:v copy) để không làm chậm/mất nét/tràn RAM
        is_high_res = v_height > 1080
        needs_video_transcode = has_video and not is_high_res and (vcodec not in ['h264', 'avc1'] or pix_fmt != 'yuv420p')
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

def _parse_time_to_seconds(value) -> float | None:
    """Chuyển đổi giá trị thời gian (giây, mm:ss hoặc hh:mm:ss) thành số giây (float)."""
    if value is None:
        return None
    if isinstance(value, (int, float)):
        return float(value) if value >= 0 else None
    text = str(value).strip()
    if not text:
        return None
    # Hỗ trợ dạng mm:ss hoặc hh:mm:ss
    if ':' in text:
        parts = text.split(':')
        if len(parts) not in (2, 3):
            raise ValueError(f"Định dạng thời gian không hợp lệ: '{text}'. Hãy nhập số giây (vd: 15) hoặc mm:ss (vd: 1:30).")
        try:
            nums = [float(p.strip()) for p in parts]
        except ValueError:
            raise ValueError(f"Định dạng thời gian không hợp lệ: '{text}'.")
        if any(n < 0 for n in nums):
            raise ValueError("Thời gian không được nhỏ hơn 0.")
        if len(nums) == 2:
            return nums[0] * 60 + nums[1]
        return nums[0] * 3600 + nums[1] * 60 + nums[2]
    # Hỗ trợ dạng số giây (vd: "15", "15.5", "15s")
    text_num = text.rstrip('sS').strip()
    try:
        sec = float(text_num)
    except ValueError:
        raise ValueError(f"Định dạng thời gian không hợp lệ: '{text}'. Hãy nhập số giây (vd: 15) hoặc mm:ss (vd: 1:30).")
    if sec < 0:
        raise ValueError("Thời gian không được nhỏ hơn 0.")
    return sec


def _format_range_tag(start_sec: float | None, end_sec: float | None) -> str:
    """Tạo hậu tố tên tệp an toàn cho đoạn cắt video."""
    if start_sec is None and end_sec is None:
        return ""
    s_part = f"{int(round(start_sec))}s" if start_sec is not None else "0s"
    e_part = f"{int(round(end_sec))}s" if end_sec is not None else "end"
    return f"_t{s_part}-{e_part}"


def _probe_actual_duration(filepath: str, fallback: float = 0) -> float:
    """Đọc thời lượng thực tế (giây) của tệp media sau khi tải/cắt."""
    try:
        cmd = [
            'ffprobe', '-v', 'error',
            '-show_entries', 'format=duration',
            '-of', 'default=noprint_wrappers=1:nokey=1',
            filepath
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, timeout=5)
        out = res.stdout.strip()
        if out:
            return float(out)
    except Exception:
        pass
    return float(fallback or 0)


def _format_quality_label(height: int) -> str:
    """Chuyển chiều cao video (px) thành nhãn độ phân giải dễ hiểu."""
    labels = {
        4320: "4320p (8K)",
        2160: "2160p (4K)",
        1440: "1440p (2K)",
        1080: "1080p (FHD)",
        720: "720p (HD)",
        480: "480p",
        360: "360p",
        240: "240p",
        144: "144p",
    }
    return labels.get(height, f"{height}p")


def _default_http_headers(platform: str) -> dict:
    """Trả về HTTP headers mặc định phù hợp với từng nền tảng."""
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9,vi;q=0.8',
        'Sec-Fetch-Mode': 'navigate'
    }
    if platform in ["Instagram", "Threads"]:
        headers['Referer'] = 'https://www.instagram.com/'
    elif platform in ["Twitter / X", "X"]:
        headers['Referer'] = 'https://x.com/'
    elif platform == "Bilibili":
        headers['Referer'] = 'https://www.bilibili.com/'
    return headers


def _build_format_selector(platform: str, quality: str = "best") -> str:
    """Tạo chuỗi chọn luồng tải tối ưu theo nền tảng và độ phân giải người dùng chọn."""
    q = str(quality or "best").strip().lower()
    if q == "audio" or platform == "SoundCloud":
        return 'bestaudio/best'

    # Khi người dùng chọn một độ phân giải cụ thể (vd: 2160, 1440, 1080, 720...)
    if q.endswith('p'):
        q = q[:-1]
    if q.isdigit():
        target_h = int(q)
        if target_h > 1080:
            # 2K/4K/8K (đặc biệt YouTube VP9/AV1): ưu tiên audio m4a/aac để ffmpeg -c copy vào MP4 không bị treo (tránh mux opus webm vào mp4)
            return (
                f'bestvideo[height<={target_h}][ext=mp4]+bestaudio[ext=m4a]/'
                f'bestvideo[height<={target_h}]+bestaudio[ext=m4a]/'
                f'bestvideo[height<={target_h}]+bestaudio/'
                f'best[height<={target_h}]/'
                'bestvideo+bestaudio[ext=m4a]/bestvideo+bestaudio/best'
            )
        return (
            f'bestvideo[height<={target_h}][vcodec^=avc1]+bestaudio[ext=m4a]/'
            f'bestvideo[height<={target_h}][ext=mp4]+bestaudio[ext=m4a]/'
            f'bestvideo[height<={target_h}]+bestaudio/'
            f'best[height<={target_h}][ext=mp4]/'
            f'best[height<={target_h}]/best'
        )

    # Mặc định "best": ưu tiên độ phân giải cao nhất thực tế
    if platform in ["TikTok", "Douyin"]:
        return 'bestvideo[vcodec^=avc1]+bestaudio[acodec^=mp4a]/bestvideo[vcodec^=h264]+bestaudio/best[vcodec^=avc1]/best[vcodec^=h264]/best[vcodec!=none][acodec!=none]/best'
    if platform == "YouTube":
        return 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/bestvideo+bestaudio[ext=m4a]/bestvideo+bestaudio/best[ext=mp4]/best'
    if platform in ["Instagram", "Threads", "Facebook"]:
        return 'bestvideo[vcodec^=avc1][ext=mp4]+bestaudio[ext=m4a]/bestvideo[vcodec^=h264]+bestaudio/bestvideo+bestaudio/best[ext=mp4]/best'
    if platform in ["Twitter / X", "X"]:
        return 'best[ext=mp4]/best'
    if platform == "Bilibili":
        return 'bestvideo+bestaudio/best[ext=mp4]/best'
    return 'bestvideo+bestaudio/best[ext=mp4]/best'


def _probe_actual_resolution(filepath: str, info: dict) -> str:
    """Đọc độ phân giải thực tế của tệp video sau khi tải."""
    try:
        cmd = [
            'ffprobe', '-v', 'error',
            '-select_streams', 'v:0',
            '-show_entries', 'stream=width,height',
            '-of', 'csv=s=x:p=0',
            filepath
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, timeout=5)
        out = res.stdout.strip()
        if out and 'x' in out:
            return out
    except Exception:
        pass
    w = info.get('width')
    h = info.get('height')
    if w and h:
        return f"{w}x{h}"
    return "N/A"


def _probe_seek_keyframe(video_url: str, target_sec: float, hdr_str: str = ""):
    """
    Tìm timestamp chính xác (PTS gốc) của keyframe đầu tiên mà bộ giải mã nhảy tới
    khi seek đến `target_sec`. Giúp cắt đồng thời cả hình và tiếng tại đúng keyframe đó
    để start_time=0.000s trên cả 2 luồng và không bị lệch tiếng ~1-2s.
    """
    if target_sec <= 0.05:
        return 0.0
    try:
        cmd_ff = ['ffmpeg', '-v', 'error']
        if hdr_str:
            cmd_ff.extend(['-headers', hdr_str])
        cmd_ff.extend([
            '-ss', str(target_sec), '-copyts', '-i', video_url,
            '-frames:v', '1', '-c', 'copy', '-f', 'nut', 'pipe:1'
        ])
        p_ff = subprocess.run(cmd_ff, capture_output=True, timeout=15)
        if p_ff.returncode != 0 or not p_ff.stdout:
            return None
        p_fp = subprocess.run(
            ['ffprobe', '-v', 'error', '-show_packets', '-show_entries', 'packet=pts_time',
             '-of', 'default=noprint_wrappers=1:nokey=1', '-'],
            input=p_ff.stdout, capture_output=True, timeout=10
        )
        lines = [ln.strip() for ln in p_fp.stdout.decode(errors='ignore').splitlines() if ln.strip()]
        if not lines:
            return None
        kf_pts = float(lines[0])
        if 0.0 <= kf_pts <= (target_sec + 1.0) and (target_sec - kf_pts) <= 15.0:
            return kf_pts
    except Exception:
        pass
    return None


def _resolve_aligned_trim_params(video_url: str, trim_start: float, hdr_str: str = ""):
    """
    Trả về `(video_ss, audio_ss, audio_itsoffset)` căn theo keyframe đầu tiên của video:
    - Video vẫn dùng `-ss trim_start` để bộ giải mã nhảy đúng keyframe `kf_pts` (tránh lỗi B-frame/ctts tụt về keyframe trước).
    - Audio seek về đúng `kf_pts` và bù `-itsoffset -(trim_start - kf_pts)` để hình và tiếng bắt đầu đồng thời tại 0.000s.
    """
    kf_pts = _probe_seek_keyframe(video_url, trim_start, hdr_str) if trim_start > 0.05 else 0.0
    if kf_pts is not None and kf_pts >= 0.0:
        offset = trim_start - kf_pts
        return trim_start, kf_pts, -offset
    return trim_start, trim_start, 0.0


def probe_video_info(url: str) -> dict:
    """
    Phân tích thông tin video và danh sách các độ phân giải có sẵn mà không tải tệp.
    Hỗ trợ phát hiện chính xác lên tới 2160p (4K) / 4320p (8K) trên YouTube và các nền tảng khác.
    """
    platform = get_platform_name(url)
    ydl_opts = {
        'noplaylist': True,
        'quiet': True,
        'no_warnings': True,
        'skip_download': True,
        'http_headers': _default_http_headers(platform),
    }
    if platform in ["TikTok", "Douyin"]:
        ydl_opts['extractor_args'] = {'tiktok': {'app_version': ['34.1.2']}}

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
            if not info:
                raise RuntimeError("Không lấy được thông tin từ liên kết này.")

            formats = info.get('formats') or []
            duration = info.get('duration') or 0

            # Tìm dung lượng luồng audio tốt nhất để ước lượng tổng dung lượng file
            best_audio_bytes = 0
            has_audio = False
            for f in formats:
                if f.get('acodec') and f.get('acodec') != 'none':
                    has_audio = True
                    sz = f.get('filesize') or f.get('filesize_approx') or 0
                    if (f.get('vcodec') in (None, 'none')) and sz > best_audio_bytes:
                        best_audio_bytes = sz

            by_height = {}
            for f in formats:
                vcodec = f.get('vcodec')
                if not vcodec or vcodec == 'none':
                    continue
                h = f.get('height')
                if not isinstance(h, int) or h < 144:
                    continue

                fps = int(round(f.get('fps') or 0))
                sz = f.get('filesize') or f.get('filesize_approx') or 0
                is_video_only = (f.get('acodec') in (None, 'none'))
                total_sz = (sz + best_audio_bytes) if (sz and is_video_only) else sz
                ext = f.get('ext') or 'mp4'
                tbr = f.get('tbr') or 0

                prev = by_height.get(h)
                # Ưu tiên bản có fps cao hơn hoặc bitrate/dung lượng tốt hơn ở cùng mức height
                if prev is None or fps > prev['fps'] or (fps == prev['fps'] and tbr > prev['tbr']):
                    by_height[h] = {
                        'height': h,
                        'label': _format_quality_label(h),
                        'fps': fps,
                        'ext': 'mp4',
                        'raw_ext': ext,
                        'filesize_mb': round(total_sz / (1024 * 1024), 1) if total_sz > 0 else None,
                        'tbr': tbr,
                    }

            qualities = [
                {
                    'value': str(item['height']),
                    'height': item['height'],
                    'label': item['label'],
                    'fps': item['fps'],
                    'ext': item['ext'],
                    'filesize_mb': item['filesize_mb'],
                }
                for item in sorted(by_height.values(), key=lambda x: x['height'], reverse=True)
            ]

            max_height = qualities[0]['height'] if qualities else (info.get('height') or 0)
            if not qualities and platform != "SoundCloud" and info.get('height'):
                h = int(info['height'])
                qualities.append({
                    'value': str(h),
                    'height': h,
                    'label': _format_quality_label(h),
                    'fps': int(round(info.get('fps') or 0)),
                    'ext': 'mp4',
                    'filesize_mb': None,
                })

            if has_audio or platform == "SoundCloud":
                qualities.append({
                    'value': 'audio',
                    'height': 0,
                    'label': 'Chỉ âm thanh (MP3)',
                    'fps': 0,
                    'ext': 'mp3',
                    'filesize_mb': round(best_audio_bytes / (1024 * 1024), 1) if best_audio_bytes > 0 else None,
                })

            return {
                'title': info.get('title', 'Video'),
                'platform': platform,
                'duration': f"{int(duration // 60)}:{int(duration % 60):02d}" if duration else "N/A",
                'duration_seconds': int(round(duration)) if duration else 0,
                'thumbnail_url': info.get('thumbnail'),
                'max_height': max_height,
                'max_label': _format_quality_label(max_height) if max_height else ("MP3" if platform == "SoundCloud" else "Gốc"),
                'qualities': qualities,
            }
    except Exception as e:
        clean_msg = sanitize_downloader_error(e, url)
        raise RuntimeError(clean_msg) from None


def download_online_video(url: str, output_dir: str = "downloads", progress_callback = None, quality: str = "best", start_time = None, end_time = None) -> dict:
    """
    Tải video trực tuyến từ YouTube, Facebook, TikTok, Instagram Reels...
    - Hỗ trợ chọn độ phân giải tùy ý lên tới tối đa của video (vd: 2160p 4K, 1440p 2K, 1080p, 720p...).
    - Hỗ trợ cắt đoạn tải theo khoảng thời gian (start_time -> end_time).
    - Tải luồng video sạch không chứa logo/watermark của nền tảng (đặc biệt là TikTok).
    - Bảo toàn 100% âm thanh giọng nói và nhạc nền gốc.
    """
    os.makedirs(output_dir, exist_ok=True)
    platform = get_platform_name(url)
    q_clean = str(quality or "best").strip().lower()
    if q_clean.endswith('p'):
        q_clean = q_clean[:-1]

    start_sec = _parse_time_to_seconds(start_time)
    end_sec = _parse_time_to_seconds(end_time)
    if start_sec is not None and end_sec is not None and end_sec <= start_sec:
        raise ValueError("Thời gian kết thúc phải lớn hơn thời gian bắt đầu!")

    q_suffix = f"_{q_clean}p" if q_clean.isdigit() else ("_audio" if q_clean == "audio" else "")
    r_suffix = _format_range_tag(start_sec, end_sec)

    def ydl_hook(d):
        if progress_callback and d.get('status') == 'downloading':
            total = d.get('total_bytes') or d.get('total_bytes_estimate') or 0
            downloaded = d.get('downloaded_bytes', 0)
            if total > 0:
                pct = downloaded / total
                progress_callback(pct, f"Đang tải {platform}... {int(pct * 100)}%")

    ydl_opts = {
        'outtmpl': os.path.join(output_dir, f'%(title).60s_%(id)s{q_suffix}{r_suffix}.%(ext)s'),
        'merge_output_format': 'mp4',
        'noplaylist': True,
        'progress_hooks': [ydl_hook] if progress_callback else [],
        'quiet': True,
        'no_warnings': True,
        'retries': 3,
        'windowsfilenames': True,
        'restrictfilenames': True,
        'http_headers': _default_http_headers(platform),
        'format': _build_format_selector(platform, q_clean),
    }

    is_trimmed = (start_sec is not None or end_sec is not None)
    trim_start = start_sec if start_sec is not None else 0.0
    trim_dur = (end_sec - trim_start) if end_sec is not None else None

    if platform in ["TikTok", "Douyin"]:
        ydl_opts['extractor_args'] = {
            'tiktok': {
                'app_version': ['34.1.2']
            }
        }

    def _headers_to_ffmpeg_arg(hdrs: dict) -> str:
        return "".join(f"{k}: {v}\r\n" for k, v in (hdrs or {}).items())

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            filepath = None
            info = None

            if is_trimmed:
                # Đồng bộ cắt hình & tiếng tại đúng timestamp keyframe gốc để start_time=0.000s trên cả 2 luồng
                # (tránh lệch ~1-2s do video lùi về keyframe trước đó trong khi audio lại cắt đúng trim_start)
                try:
                    info = ydl.extract_info(url, download=False)
                    raw_out = ydl.prepare_filename(info)
                    stem_out, _ = os.path.splitext(raw_out)
                    target_ext = '.m4a' if q_clean == 'audio' else '.mp4'
                    target_path = stem_out + target_ext

                    req_formats = info.get('requested_formats') or []
                    cmd_cut = ['ffmpeg', '-y', '-loglevel', 'error']

                    if q_clean == 'audio' and info.get('url'):
                        hdr_str = _headers_to_ffmpeg_arg(info.get('http_headers') or _default_http_headers(platform))
                        if hdr_str:
                            cmd_cut.extend(['-headers', hdr_str])
                        cmd_cut.extend(['-ss', str(trim_start), '-i', info['url']])
                        if trim_dur is not None:
                            cmd_cut.extend(['-t', str(trim_dur)])
                        cmd_cut.extend(['-vn', '-c:a', 'libmp3lame', '-b:a', '320k', stem_out + '.mp3'])
                        target_path = stem_out + '.mp3'
                    elif len(req_formats) >= 2:
                        hdr_v = _headers_to_ffmpeg_arg(req_formats[0].get('http_headers') or _default_http_headers(platform))
                        hdr_a = _headers_to_ffmpeg_arg(req_formats[1].get('http_headers') or _default_http_headers(platform))
                        v_ss, a_ss, a_offset = _resolve_aligned_trim_params(req_formats[0]['url'], trim_start, hdr_v)

                        if progress_callback:
                            progress_callback(0.25, f"Đang tải & cắt đồng bộ {platform}...")

                        if hdr_v:
                            cmd_cut.extend(['-headers', hdr_v])
                        cmd_cut.extend(['-ss', f"{v_ss:.6f}", '-i', req_formats[0]['url']])
                        if hdr_a:
                            cmd_cut.extend(['-headers', hdr_a])
                        cmd_cut.extend(['-ss', f"{a_ss:.6f}"])
                        if abs(a_offset) > 0.001:
                            cmd_cut.extend(['-itsoffset', f"{a_offset:.6f}"])
                        cmd_cut.extend(['-i', req_formats[1]['url']])
                        if trim_dur is not None:
                            cmd_cut.extend(['-t', f"{trim_dur:.6f}"])
                        cmd_cut.extend(['-map', '0:v:0', '-map', '1:a:0', '-c', 'copy', '-avoid_negative_ts', 'make_zero', '-movflags', '+faststart', target_path])
                    elif info.get('url'):
                        hdr_str = _headers_to_ffmpeg_arg(info.get('http_headers') or _default_http_headers(platform))
                        v_ss, a_ss, a_offset = _resolve_aligned_trim_params(info['url'], trim_start, hdr_str)

                        if progress_callback:
                            progress_callback(0.25, f"Đang tải & cắt đồng bộ {platform}...")

                        if abs(a_offset) > 0.02:
                            if hdr_str:
                                cmd_cut.extend(['-headers', hdr_str])
                            cmd_cut.extend(['-ss', f"{v_ss:.6f}", '-i', info['url']])
                            if hdr_str:
                                cmd_cut.extend(['-headers', hdr_str])
                            cmd_cut.extend(['-ss', f"{a_ss:.6f}", '-itsoffset', f"{a_offset:.6f}", '-i', info['url']])
                            if trim_dur is not None:
                                cmd_cut.extend(['-t', f"{trim_dur:.6f}"])
                            cmd_cut.extend(['-map', '0:v:0', '-map', '1:a:0?', '-c', 'copy', '-avoid_negative_ts', 'make_zero', '-movflags', '+faststart', target_path])
                        else:
                            if hdr_str:
                                cmd_cut.extend(['-headers', hdr_str])
                            cmd_cut.extend(['-ss', f"{v_ss:.6f}", '-i', info['url']])
                            if trim_dur is not None:
                                cmd_cut.extend(['-t', f"{trim_dur:.6f}"])
                            cmd_cut.extend(['-c', 'copy', '-avoid_negative_ts', 'make_zero', '-movflags', '+faststart', target_path])
                    else:
                        cmd_cut = None

                    if cmd_cut:
                        res_cut = subprocess.run(cmd_cut, capture_output=True, text=True)
                        if res_cut.returncode == 0 and os.path.exists(target_path) and os.path.getsize(target_path) > 1024:
                            filepath = target_path
                except Exception:
                    filepath = None

            if filepath is None:
                if is_trimmed:
                    from yt_dlp.utils import download_range_func
                    ydl_opts['download_ranges'] = download_range_func(
                        None,
                        [(trim_start, end_sec if end_sec is not None else float('inf'))]
                    )
                with yt_dlp.YoutubeDL(ydl_opts) as ydl_fb:
                    info = ydl_fb.extract_info(url, download=True)
                    if 'requested_downloads' in info and len(info['requested_downloads']) > 0:
                        filepath = info['requested_downloads'][0]['filepath']
                    else:
                        filepath = ydl_fb.prepare_filename(info)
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
            
            resolution = "Âm thanh MP3 (320kbps)" if is_audio_only else _probe_actual_resolution(filepath, info)
            duration = info.get('duration', 0)
            if start_sec is not None or end_sec is not None:
                fallback_dur = ((end_sec if end_sec is not None else duration) - (start_sec or 0)) if duration else 0
                duration = _probe_actual_duration(filepath, fallback=max(0, fallback_dur))
            thumbnail = info.get('thumbnail')

            # Tạo thumbnail cục bộ nếu thumbnail online không có hoặc chặn CORS
            thumb_filename = f"{os.path.splitext(os.path.basename(filepath))[0]}_thumb.jpg"
            thumb_path = os.path.join(output_dir, thumb_filename)
            if (is_trimmed or not os.path.exists(thumb_path)) and not is_audio_only:
                try:
                    cmd_thumb = ['ffmpeg', '-y', '-ss', '00:00:01', '-i', filepath, '-vframes', '1', '-q:v', '2', thumb_path]
                    subprocess.run(cmd_thumb, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=8)
                except Exception:
                    pass

            # Xử lý tệp MP3 cho tải âm thanh
            if is_audio_only:
                audio_filename = os.path.basename(filepath)
                audio_path = filepath
            else:
                audio_filename = f"{os.path.splitext(os.path.basename(filepath))[0]}.mp3"
                audio_path = os.path.join(output_dir, audio_filename)
                if is_trimmed or not os.path.exists(audio_path):
                    try:
                        cmd_mp3 = ['ffmpeg', '-y', '-i', filepath, '-vn', '-c:a', 'libmp3lame', '-q:a', '2', audio_path]
                        subprocess.run(cmd_mp3, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=120)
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
