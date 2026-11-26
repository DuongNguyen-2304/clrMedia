import os
import cv2
import subprocess
import numpy as np
import time
import inspect
import threading
import uuid
import gc
from core.image_inpaint import inpaint_image
from core.upscaler import calculate_aspect_dims

def get_video_info(video_path: str):
    """Lấy thông tin cơ bản của video: fps, width, height, total_frames."""
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise ValueError(f"Khong the mo video: {video_path}")
    
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    cap.release()
    
    return {
        "fps": fps,
        "width": width,
        "height": height,
        "total_frames": total_frames
    }

def extract_first_frame(video_path: str, output_image_path: str) -> str:
    """Trích xuất khung hình đầu tiên để người dùng vẽ mask watermark."""
    cap = cv2.VideoCapture(video_path)
    success, frame = cap.read()
    cap.release()
    if not success:
        raise ValueError("Khong the doc frame dau tien cua video.")
    
    cv2.imwrite(output_image_path, frame)
    return output_image_path

def remove_video_watermark_delogo(video_path: str, x: int, y: int, w: int, h: int, output_path: str) -> str:
    """
    Xóa watermark cố định bằng bộ lọc FFmpeg delogo nội suy cực nhanh.
    Tự động kết hợp bộ lọc phá vỡ dấu ấn ẩn SynthID và tẩy sạch siêu dữ liệu.
    Bảo toàn 100% âm thanh gốc và tốc độ đạt hàng trăm fps.
    """
    from core.steganography_disruptor import get_anti_synthid_video_filter
    anti_steg = get_anti_synthid_video_filter(fps_60=False)
    cmd = [
        "ffmpeg", "-y",
        "-i", video_path,
        "-filter_complex", f"delogo=x={x}:y={y}:w={w}:h={h}:show=0,{anti_steg}",
        "-c:a", "copy",
        "-map_metadata", "-1",
        "-fflags", "+bitexact",
        output_path
    ]
    subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True)
    return output_path

def process_video_frame_by_frame(
    video_path: str,
    mask: np.ndarray,
    output_path: str,
    upscaler = None,
    target_4k: bool = False,
    interpolate_60fps: bool = False,
    removal_method: str = "auto",
    frame_stride: int = 1,
    progress_callback = None
) -> str:
    """
    Xử lý watermark trên từng khung hình của video theo mask tùy chỉnh của người dùng,
    kết hợp upscale lên 4K, nội suy mượt mà 60 FPS (Motion Interpolation) và ghép lại âm thanh gốc tự động.
    Bảo toàn 100% tỷ lệ khung hình (Aspect Ratio), không làm méo video ngang hay dọc.
    """
    info = get_video_info(video_path)
    fps = info["fps"]
    total_frames = info["total_frames"]
    orig_w, orig_h = info["width"], info["height"]
    
    cap = cv2.VideoCapture(video_path)
    
    # Tạo thư mục tạm lưu các frames đã xử lý với UUID định danh duy nhất (chống xung đột WinError 32)
    temp_dir = os.path.join(os.path.dirname(output_path), "temp_video_proc")
    os.makedirs(temp_dir, exist_ok=True)
    unique_job_id = uuid.uuid4().hex[:10]
    temp_video_no_audio = os.path.join(temp_dir, f"no_audio_{unique_job_id}.mp4")
    
    # Tính toán kích thước chuẩn, bảo toàn tuyệt đối tỷ lệ hình ảnh
    out_w, out_h = calculate_aspect_dims(orig_w, orig_h, target_4k=target_4k)
    print(f"[VideoProcess] Kich thuoc goc: {orig_w}x{orig_h} -> Kich thuoc xuat: {out_w}x{out_h} (4K: {target_4k})")
        
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    out = cv2.VideoWriter(temp_video_no_audio, fourcc, fps, (out_w, out_h))
    
    # Chuẩn hóa kích thước mask khớp với kích thước frame gốc
    if mask is not None and (mask.shape[1] != orig_w or mask.shape[0] != orig_h):
        mask = cv2.resize(mask, (orig_w, orig_h), interpolation=cv2.INTER_NEAREST)

    has_mask = mask is not None and np.any(mask > 0)
    roi_coords = None
    if has_mask:
        y_indices, x_indices = np.where(mask > 0)
        y1, y2 = max(0, y_indices.min() - 4), min(orig_h, y_indices.max() + 5)
        x1, x2 = max(0, x_indices.min() - 4), min(orig_w, x_indices.max() + 5)
        roi_coords = (y1, y2, x1, x2)

    prev_clean_patch = None
    prev_raw_patch = None
    prev_inpainted_roi = None
    prev_raw_roi = None

    def report_progress(pct, stage_text="", cur_frame=0, tot_frames=0, eta_sec=0, speed_fps=0.0):
        if not progress_callback:
            return
        try:
            sig = inspect.signature(progress_callback)
            num_params = len(sig.parameters)
            if num_params >= 6:
                progress_callback(pct, stage_text, cur_frame, tot_frames, eta_sec, speed_fps)
            elif num_params == 5:
                progress_callback(pct, stage_text, cur_frame, tot_frames, eta_sec)
            elif num_params == 2:
                progress_callback(pct, stage_text)
            else:
                progress_callback(pct)
        except Exception:
            try:
                progress_callback(pct)
            except Exception:
                pass

    # Phân bổ tỷ trọng tiến trình khoa học (0% - 100%):
    # - Inpaint frames: 5% -> 65% (nếu 60fps) hoặc 5% -> 85% (nếu chuẩn)
    # - FFmpeg encoding & audio mux: 65%/85% -> 95%
    # - Normalization iOS: 95% -> 100%
    frame_weight = 0.60 if interpolate_60fps else 0.80
    ffmpeg_weight = 0.28 if interpolate_60fps else 0.08
    t_start_loop = time.time()

    frame_idx = 0
    while True:
        ret, frame = cap.read()
        if not ret:
            break
            
        # 1. Inpaint xóa watermark bằng AI LaMA + Keyframe Sampling (Stride) + Temporal Optical Flow
        if has_mask:
            if roi_coords is not None:
                y1, y2, x1, x2 = roi_coords
                pad = 48
                py1, py2 = max(0, y1 - pad), min(orig_h, y2 + pad)
                px1, px2 = max(0, x1 - pad), min(orig_w, x2 + pad)
                patch_img = frame[py1:py2, px1:px2]
                patch_mask = mask[py1:py2, px1:px2]

                is_keyframe = (frame_idx % frame_stride == 0) or (prev_clean_patch is None)

                if is_keyframe:
                    clean_patch = inpaint_image(patch_img, patch_mask, method=removal_method)
                    frame_inpainted = frame.copy()
                    frame_inpainted[py1:py2, px1:px2] = clean_patch

                    curr_clean_roi = frame_inpainted[y1:y2, x1:x2]
                    curr_raw_roi = frame[y1:y2, x1:x2]

                    if prev_inpainted_roi is not None and prev_raw_roi is not None:
                        motion_diff = float(np.mean(cv2.absdiff(curr_raw_roi, prev_raw_roi)))
                        if motion_diff < 12.0: # Nền tĩnh hoặc ít chuyển động -> Làm mượt chống nhấp nháy
                            smoothed_roi = cv2.addWeighted(curr_clean_roi, 0.45, prev_inpainted_roi, 0.55, 0)
                            frame_inpainted[y1:y2, x1:x2] = smoothed_roi
                            curr_clean_roi = smoothed_roi
                            clean_patch = frame_inpainted[py1:py2, px1:px2].copy()

                    prev_clean_patch = clean_patch.copy()
                    prev_raw_patch = patch_img.copy()
                    prev_inpainted_roi = curr_clean_roi.copy()
                    prev_raw_roi = curr_raw_roi.copy()
                else:
                    # Non-keyframe: Lan truyền từ keyframe gần nhất (Motion-Compensated Optical Flow)
                    curr_raw_roi = frame[y1:y2, x1:x2]
                    motion_diff = float(np.mean(cv2.absdiff(curr_raw_roi, prev_raw_roi))) if prev_raw_roi is not None else 0.0

                    if motion_diff < 10.0:
                        # Nền tĩnh: Giữ nguyên vùng đã inpaint trước đó (triệt tiêu 100% rung nháy)
                        clean_patch = prev_clean_patch.copy()
                        unmasked_area = (patch_mask == 0)
                        clean_patch[unmasked_area] = patch_img[unmasked_area]
                    else:
                        # Có chuyển động: Tính toán Optical Flow để warp patch từ keyframe sang frame hiện tại
                        try:
                            prev_gray = cv2.cvtColor(prev_raw_patch, cv2.COLOR_BGR2GRAY)
                            curr_gray = cv2.cvtColor(patch_img, cv2.COLOR_BGR2GRAY)
                            flow = cv2.calcOpticalFlowFarneback(prev_gray, curr_gray, None, 0.5, 3, 15, 3, 5, 1.2, 0)
                            hp, wp = flow.shape[:2]
                            fx, fy = np.meshgrid(np.arange(wp), np.arange(hp))
                            map_x = (fx + flow[..., 0]).astype(np.float32)
                            map_y = (fy + flow[..., 1]).astype(np.float32)
                            warped = cv2.remap(prev_clean_patch, map_x, map_y, interpolation=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
                            unmasked_area = (patch_mask == 0)
                            warped[unmasked_area] = patch_img[unmasked_area]
                            clean_patch = warped
                        except Exception:
                            clean_patch = inpaint_image(patch_img, patch_mask, method=removal_method)

                    frame_inpainted = frame.copy()
                    frame_inpainted[py1:py2, px1:px2] = clean_patch
            else:
                frame_inpainted = inpaint_image(frame, mask, method=removal_method)
        else:
            frame_inpainted = frame
            
        # 2. Upscale hoặc resize giữ nguyên tỷ lệ
        if target_4k:
            if upscaler is not None:
                frame_out = upscaler.upscale_to_4k(frame_inpainted, target_4k=True, target_dims=(out_w, out_h))
            else:
                frame_out = cv2.resize(frame_inpainted, (out_w, out_h), interpolation=cv2.INTER_LANCZOS4)
        else:
            if (frame_inpainted.shape[1], frame_inpainted.shape[0]) != (out_w, out_h):
                frame_out = cv2.resize(frame_inpainted, (out_w, out_h), interpolation=cv2.INTER_LANCZOS4)
            else:
                frame_out = frame_inpainted
            
        out.write(frame_out)
        frame_idx += 1
        
        # Tính toán tốc độ xử lý và thời gian còn lại (ETA)
        elapsed = time.time() - t_start_loop
        speed = frame_idx / max(elapsed, 0.001)
        frames_left = max(0, total_frames - frame_idx)
        frames_eta = frames_left / max(speed, 0.1)
        ffmpeg_est_sec = max(3.0, (total_frames / max(fps, 1.0)) * (1.2 if interpolate_60fps else 0.15))
        total_eta = int(frames_eta + ffmpeg_est_sec)

        calc_pct = 0.05 + frame_weight * (frame_idx / max(total_frames, 1))
        calc_pct = min(calc_pct, 0.05 + frame_weight - 0.01)

        stage_desc = f"Đang xóa watermark AI ({frame_idx}/{total_frames} khung hình)"
        report_progress(calc_pct, stage_desc, frame_idx, total_frames, total_eta, round(speed, 1))
            
    cap.release()
    out.release()
    del out
    del cap
    gc.collect()
    time.sleep(0.3) # Đảm bảo Windows giải phóng handle tệp trước khi FFmpeg đọc
    
    # 3. Sử dụng FFmpeg ghép lại audio gốc, nội suy mượt mà 60 FPS và làm sạch toàn bộ metadata
    base_mux_pct = 0.05 + frame_weight
    target_mux_pct = 0.94
    ffmpeg_est_sec = max(3.0, (total_frames / max(fps, 1.0)) * (1.2 if interpolate_60fps else 0.15))

    ffmpeg_done = threading.Event()
    def ffmpeg_progress_updater():
        t0 = time.time()
        stage_title = "Đang nội suy chuyển động 60 FPS & ghép âm thanh..." if interpolate_60fps else "Đang ghép nối âm thanh gốc và cấu hình luồng..."
        while not ffmpeg_done.wait(0.4):
            el = time.time() - t0
            ratio = min(el / max(ffmpeg_est_sec, 0.1), 0.95)
            curr_pct = base_mux_pct + (target_mux_pct - base_mux_pct) * ratio
            rem_s = max(1, int(ffmpeg_est_sec - el))
            report_progress(curr_pct, stage_title, total_frames, total_frames, rem_s, 0.0)

    ticker = threading.Thread(target=ffmpeg_progress_updater, daemon=True)
    ticker.start()

    cmd = [
        "ffmpeg", "-y",
        "-i", temp_video_no_audio,
        "-i", video_path
    ]
    
    # Tự động kết hợp bộ lọc đa tầng phá vỡ thủy vân số ẩn (Anti-SynthID / Steganography Disruptor):
    # - Phase-Shift & Lanczos Resampling
    # - Dynamic Range LSB Dither & Vi hạt điện ảnh (Cinematic Micro-Grain)
    # - Bảo toàn 100% độ nét chi tiết
    from core.steganography_disruptor import get_anti_synthid_video_filter
    anti_synthid_filter = get_anti_synthid_video_filter(fps_60=interpolate_60fps)
    cmd.extend(["-filter:v", anti_synthid_filter])
        
    cmd.extend([
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18",
        "-map", "0:v:0",
        "-map", "1:a:0?",             # Lấy audio từ video gốc nếu có
        "-c:a", "aac",
        "-map_metadata", "-1",        # Tẩy sạch toàn bộ metadata
        "-fflags", "+bitexact",
        "-movflags", "+faststart",     # Tối ưu chuẩn phát trực tiếp và tương thích tuyệt đối iOS
        output_path
    ])
    try:
        subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True)
    finally:
        ffmpeg_done.set()
        ticker.join(timeout=1.0)
    
    # Dọn dẹp file tạm an toàn trên Windows (bọc try-except tuyệt đối, không bao giờ quăng lỗi WinError 32 ra ngoài)
    if os.path.exists(temp_video_no_audio):
        for _ in range(5):
            try:
                os.remove(temp_video_no_audio)
                break
            except Exception:
                time.sleep(0.3)
        
    return output_path
