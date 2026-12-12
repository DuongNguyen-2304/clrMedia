import os
import sys
import time
import subprocess
import cv2
import numpy as np
import gradio as gr
from core.metadata_cleaner import clean_image_metadata, clean_video_metadata
from core.image_inpaint import inpaint_image
from core.video_inpaint import extract_first_frame, process_video_frame_by_frame, get_video_info
from core.upscaler import Upscaler4K
from core.watermark_presets import (
    generate_preset_mask,
    auto_detect_watermark_in_roi,
    overlay_mask_on_image,
    detect_watermark_auto,
    detect_watermark_in_box
)
from core.video_downloader import (
    download_online_video,
    download_batch_videos,
    probe_video_info,
    sanitize_downloader_error,
    normalize_media_for_compatibility
)

# Khởi tạo thư mục xuất dữ liệu
OUTPUT_DIR = os.path.abspath("outputs")
TEMP_DIR = os.path.abspath("temp_cache")
DOWNLOAD_DIR = os.path.abspath("downloads")
os.makedirs(OUTPUT_DIR, exist_ok=True)
os.makedirs(TEMP_DIR, exist_ok=True)
os.makedirs(DOWNLOAD_DIR, exist_ok=True)

# Khởi tạo Upscaler
print("Dang khoi tao bo cong cu AI Upscaler 4K...")
upscaler = Upscaler4K(use_gpu=True)

# ==================== HÀM TRỢ GIÚP MASK & PREVIEW ====================
def extract_user_mask(editor_data, h, w):
    """Trích xuất mask nhị phân từ các lớp vẽ của người dùng trong ImageEditor."""
    mask = np.zeros((h, w), dtype=np.uint8)
    if editor_data is not None:
        layers = editor_data.get("layers", [])
        if layers and len(layers) > 0:
            for layer in layers:
                if layer is not None:
                    if layer.shape[:2] != (h, w):
                        layer_resized = cv2.resize(layer, (w, h), interpolation=cv2.INTER_NEAREST)
                    else:
                        layer_resized = layer

                    if layer_resized.shape[2] == 4:
                        mask = np.maximum(mask, layer_resized[:, :, 3])
                    else:
                        gray = cv2.cvtColor(layer_resized[:, :, :3], cv2.COLOR_RGB2GRAY)
                        mask = np.maximum(mask, gray)
    return mask

def build_combined_mask(editor_data, preset_type, pos_x, pos_y, size_px, aspect_ratio, curvature, padding_px, h, w):
    """
    Kết hợp giữa mặt nạ từ mẫu watermark toán học sắc nét và nét vẽ tay của người dùng.
    """
    combined_mask = np.zeros((h, w), dtype=np.uint8)

    # 1. Tạo mask từ mẫu có sẵn
    if preset_type and "Tự do" not in preset_type:
        preset_m = generate_preset_mask(
            h=h, w=w,
            preset_type=preset_type,
            pos_x_pct=float(pos_x),
            pos_y_pct=float(pos_y),
            size_px=int(size_px),
            aspect_ratio=float(aspect_ratio),
            curvature=float(curvature),
            padding_px=int(padding_px)
        )
        combined_mask = np.maximum(combined_mask, preset_m)

    # 2. Gộp thêm nét vẽ thủ công từ editor
    user_drawn = extract_user_mask(editor_data, h, w)
    combined_mask = np.maximum(combined_mask, user_drawn)

    return combined_mask

def preview_watermark_position(editor_data, preset_type, pos_x, pos_y, size_px, aspect_ratio, curvature, padding_px):
    """Hiển thị vị trí watermark đã chọn trực quan bằng lớp phủ màu đỏ sắc nét + viền vàng trên ảnh."""
    if editor_data is None:
        return None, "⚠️ Vui lòng tải ảnh hoặc trích xuất frame video trước!"
    bg = editor_data.get("background")
    if bg is None:
        return None, "⚠️ Chưa có dữ liệu ảnh/khung hình gốc."

    img_rgb = bg[:, :, :3]
    h, w = img_rgb.shape[:2]
    mask = build_combined_mask(editor_data, preset_type, pos_x, pos_y, size_px, aspect_ratio, curvature, padding_px, h, w)
    
    if not np.any(mask > 10):
        return img_rgb, "ℹ️ Hãy chọn một mẫu watermark hoặc dùng cọ vẽ lên ảnh."

    preview_img = overlay_mask_on_image(img_rgb, mask)
    cx = int(w * (pos_x / 100.0))
    cy = int(h * (pos_y / 100.0))
    return preview_img, f"🎯 Đang căn chỉnh '{preset_type}' tại tọa độ ({cx}px, {cy}px) | Kích thước: {size_px}px."

def on_click_to_place(evt: gr.SelectData, editor_data, preset_type, size_px, aspect_ratio, curvature, padding_px):
    """
    Khi người dùng CLICK TRỰC TIẾP vào ảnh/video, lập tức di chuyển tâm watermark đến vị trí click!
    """
    if editor_data is None:
        return 85.0, 85.0, None, "⚠️ Chưa có ảnh để định vị."
    bg = editor_data.get("background")
    if bg is None:
        return 85.0, 85.0, None, "⚠️ Chưa có ảnh."

    img_rgb = bg[:, :, :3]
    h, w = img_rgb.shape[:2]

    # Tọa độ click
    click_x, click_y = evt.index[0], evt.index[1]
    new_x_pct = round((click_x / w) * 100.0, 1)
    new_y_pct = round((click_y / h) * 100.0, 1)

    # Tạo mask và render preview mới
    mask = generate_preset_mask(
        h=h, w=w,
        preset_type=preset_type,
        pos_x_pct=new_x_pct,
        pos_y_pct=new_y_pct,
        size_px=int(size_px),
        aspect_ratio=float(aspect_ratio),
        curvature=float(curvature),
        padding_px=int(padding_px)
    )
    preview_img = overlay_mask_on_image(img_rgb, mask)
    msg = f"📍 Đã đặt tâm Watermark chính xác tại vị trí bạn vừa click: ({click_x}px, {click_y}px)!"

    return new_x_pct, new_y_pct, preview_img, msg

def on_auto_detect(editor_data, preset_type, aspect_ratio, curvature, padding_px):
    """
    Tự động phát hiện watermark trong vùng người dùng khoanh chọn (Bounding Box).
    """
    if editor_data is None:
        return 85.0, 85.0, 45, None, "⚠️ Vui lòng tải ảnh lên trước!"
    bg = editor_data.get("background")
    if bg is None:
        return 85.0, 85.0, 45, None, "⚠️ Chưa có ảnh."

    img_rgb = bg[:, :, :3]
    h, w = img_rgb.shape[:2]
    user_mask = extract_user_mask(editor_data, h, w)

    pos_x, pos_y, radius, detected_mask, status = auto_detect_watermark_in_roi(
        image_rgb=img_rgb,
        user_mask=user_mask,
        preset_type=preset_type,
        aspect_ratio=float(aspect_ratio),
        curvature=float(curvature),
        padding_px=int(padding_px)
    )

    if pos_x is None:
        return 85.0, 85.0, 45, img_rgb, status

    preview_img = overlay_mask_on_image(img_rgb, detected_mask)
    return pos_x, pos_y, radius, preview_img, status

# ==================== PIPELINE XỬ LÝ ẢNH ====================
def process_image(editor_data, preset_type, pos_x, pos_y, size_px, aspect_ratio, curvature, padding_px, do_clean_metadata, do_upscale_4k, dilation_val, algo_choice="💎 Phục hồi Lossless (Reverse Alpha Blending - Giữ 100% gốc, khuyên dùng cho Gemini/Veo)", progress=gr.Progress()):
    if editor_data is None:
        return None, None, "⚠️ Vui lòng tải ảnh lên trước!"

    progress(0.1, desc="Đang phân tích ảnh và lớp watermark...")
    
    bg = editor_data.get("background")
    if bg is None:
        return None, None, "⚠️ Không tìm thấy dữ liệu ảnh gốc."

    image_rgb = bg[:, :, :3]
    h, w = image_rgb.shape[:2]
    image_bgr = cv2.cvtColor(image_rgb, cv2.COLOR_BGR2BGR)

    mask = build_combined_mask(editor_data, preset_type, pos_x, pos_y, size_px, aspect_ratio, curvature, padding_px, h, w)

    # Xác định thuật toán
    if "lossless" in algo_choice.lower() or "reverse" in algo_choice.lower() or "gemini" in preset_type.lower():
        method_code = "reverse_alpha"
        method_desc = "Lossless Reverse Alpha Blending (Phục hồi 100% gốc)"
    elif "neuralflow" in algo_choice.lower() or "pde" in algo_choice.lower() or "navier" in algo_choice.lower():
        method_code = "ns"
        method_desc = "NeuralFlow PDE Engine"
    else:
        method_code = "telea"
        method_desc = "ClearInpaint AI Engine v2"

    # 1. Inpainting / Reverse Alpha xóa watermark
    if np.any(mask > 10):
        progress(0.3, desc=f"Đang xóa watermark '{preset_type}' bằng {method_desc}...")
        processed_bgr = inpaint_image(image_bgr, mask, dilation_radius=int(dilation_val), method=method_code)
    else:
        processed_bgr = image_bgr

    # 2. Upscale 4K
    if do_upscale_4k:
        progress(0.6, desc="Đang nâng cấp độ phân giải lên 4K UHD (Bảo toàn tỷ lệ gốc)...")
        final_bgr = upscaler.upscale_to_4k(processed_bgr, target_4k=True)
    else:
        final_bgr = processed_bgr

    # 3. Xuất file và Tẩy Metadata
    progress(0.85, desc="Đang làm sạch siêu dữ liệu (EXIF/GPS/XMP)...")
    temp_save_path = os.path.join(TEMP_DIR, "temp_img_out.png")
    final_output_path = os.path.join(OUTPUT_DIR, "image_result_4k_clean.png")
    
    cv2.imwrite(temp_save_path, final_bgr)
    
    if do_clean_metadata:
        clean_image_metadata(temp_save_path, final_output_path)
    else:
        cv2.imwrite(final_output_path, final_bgr)

    progress(1.0, desc="Hoàn tất!")
    
    out_h, out_w = final_bgr.shape[:2]
    preview_rgb = cv2.cvtColor(final_bgr, cv2.COLOR_BGR2RGB)
    status_msg = f"✅ Hoàn tất! Kích thước: {out_w}x{out_h} px | Thuật toán: {method_desc} | Siêu dữ liệu: {'Đã tẩy sạch 100%' if do_clean_metadata else 'Giữ nguyên'}"
    
    return preview_rgb, final_output_path, status_msg

# ==================== PIPELINE XỬ LÝ VIDEO ====================
def extract_video_sample_frame(video_file):
    if video_file is None:
        return None, None, "⚠️ Vui lòng tải video lên trước!"
    
    frame_path = os.path.join(TEMP_DIR, "video_reference_frame.png")
    extract_first_frame(video_file, frame_path)
    frame_bgr = cv2.imread(frame_path)
    frame_rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
    
    msg = "✅ Đã trích xuất khung hình! Bạn có thể: (1) Click vào ảnh bên phải để đặt tâm ngay, hoặc (2) Dùng cọ khoanh vùng rồi bấm 'Tự Động Nhận Diện'."
    # Đưa vào ImageEditor (dictionary) và Image Preview
    editor_val = {"background": frame_rgb, "layers": [], "composite": None}
    return editor_val, frame_rgb, msg

def process_video(video_file, editor_data, preset_type, pos_x, pos_y, size_px, aspect_ratio, curvature, padding_px, do_clean_metadata, do_upscale_4k, do_60fps, algo_choice="💎 Phục hồi Lossless (Reverse Alpha Blending - Siêu tốc độ, giữ 100% gốc cho Gemini/Veo)", progress=gr.Progress()):
    if video_file is None:
        return None, None, "⚠️ Vui lòng tải video lên!"

    info = get_video_info(video_file)
    orig_w, orig_h = info["width"], info["height"]

    mask = build_combined_mask(editor_data, preset_type, pos_x, pos_y, size_px, aspect_ratio, curvature, padding_px, orig_h, orig_w)

    output_video_path = os.path.join(OUTPUT_DIR, "video_result_4k_clean.mp4")

    # Xác định thuật toán
    if "lossless" in algo_choice.lower() or "reverse" in algo_choice.lower() or "gemini" in preset_type.lower():
        method_code = "reverse_alpha"
        method_desc = "Lossless Reverse Alpha Blending (0.001s/frame)"
    else:
        method_code = "telea"
        method_desc = "ClearInpaint AI Engine v2"

    def video_progress_cb(pct):
        progress(pct, desc=f"Đang xử lý video bằng {method_desc}... {int(pct * 100)}%")

    try:
        process_video_frame_by_frame(
            video_path=video_file,
            mask=mask,
            output_path=output_video_path,
            upscaler=upscaler if do_upscale_4k else None,
            target_4k=do_upscale_4k,
            interpolate_60fps=do_60fps,
            removal_method=method_code,
            progress_callback=video_progress_cb
        )
        
        out_info = get_video_info(output_video_path)
        fps_label = "60 FPS (Nội suy mượt mà)" if do_60fps else f"{round(out_info['fps'], 1)} FPS"
        status = f"✅ Video đã xử lý thành công! Kích thước: {out_info['width']}x{out_info['height']} px | Tốc độ: {fps_label} | Thuật toán: {method_desc} | Đã tẩy sạch siêu dữ liệu."
        return output_video_path, output_video_path, status
    except Exception as e:
        return None, None, f"❌ Lỗi xử lý video: {str(e)}"

# ==================== PIPELINE TẨY METADATA NHANH ====================
def quick_clean_file(file_path):
    if file_path is None:
        return None, "⚠️ Vui lòng tải tệp cần tẩy metadata!"

    ext = os.path.splitext(file_path)[1].lower()
    base_name = os.path.basename(file_path)
    output_path = os.path.join(OUTPUT_DIR, f"clean_{base_name}")

    if ext in [".jpg", ".jpeg", ".png", ".webp", ".bmp"]:
        clean_image_metadata(file_path, output_path)
        return output_path, f"✅ Đã tẩy sạch toàn bộ EXIF/XMP của ảnh '{base_name}' trong 0.1s!"
    elif ext in [".mp4", ".mov", ".mkv", ".avi", ".webm"]:
        clean_video_metadata(file_path, output_path)
        return output_path, f"✅ Đã tẩy sạch toàn bộ siêu dữ liệu của video '{base_name}' không làm giảm chất lượng!"
    else:
        return None, "❌ Định dạng tệp không được hỗ trợ."

# ==================== PIPELINE TẢI VIDEO ĐA NỀN TẢNG ====================
def handle_download_video(url, progress=gr.Progress()):
    if not url or not url.strip():
        return None, None, "⚠️ Vui lòng dán đường link video (TikTok, Facebook, Instagram Reels)!"

    url = url.strip()
    progress(0.1, desc="Đang phân tích liên kết và chuẩn bị tải...")
    try:
        def dl_progress_cb(pct, text):
            progress(0.1 + pct * 0.85, desc=text)

        res = download_online_video(url, output_dir=DOWNLOAD_DIR, progress_callback=dl_progress_cb)
        progress(1.0, desc="Tải hoàn tất!")

        status_msg = f"✅ Tải thành công từ {res['platform']}! Tiêu đề: {res['title']} | Độ phân giải: {res['resolution']} | Thời lượng: {res['duration']} | Tệp đã sẵn sàng tải về hoặc chuyển sang xử lý!"
        return res["file_path"], res["file_path"], status_msg
    except Exception as e:
        return None, None, f"❌ Lỗi khi tải video: {str(e)}"

def handle_batch_download(urls_text, progress=gr.Progress()):
    if not urls_text or not urls_text.strip():
        return None, None, None, "⚠️ Vui lòng nhập ít nhất một đường link video hợp lệ!"

    lines = [line.strip() for line in urls_text.strip().split("\n") if line.strip()]
    if not lines:
        return None, None, None, "⚠️ Danh sách đường dẫn rỗng!"

    progress(0.05, desc="Đang khởi tạo tiến trình tải hàng loạt...")
    try:
        def batch_cb(pct, text):
            progress(0.05 + pct * 0.9, desc=text)

        res = download_batch_videos(lines, output_dir=DOWNLOAD_DIR, progress_callback=batch_cb)

        summary_md = f"### 📊 Kết Quả Tải Hàng Loạt:\n"
        summary_md += f"- **Tổng số liên kết:** {res['total']} | **Thành công:** <span style='color:#10b981;font-weight:bold;'>{res['success_count']}</span> | **Thất bại:** <span style='color:#ef4444;font-weight:bold;'>{res['failed_count']}</span>\n\n"
        summary_md += "| STT | Nền tảng | Tiêu đề | Độ phân giải | Thời lượng | Trạng thái |\n"
        summary_md += "| :---: | :---: | :--- | :---: | :---: | :---: |\n"
        for idx, item in enumerate(res['results'], 1):
            if item['status'] == 'success':
                t_short = item['title'][:35] + ("..." if len(item['title']) > 35 else "")
                summary_md += f"| {idx} | **{item['platform']}** | {t_short} | `{item['resolution']}` | {item['duration']} | ✅ Thành công |\n"
            else:
                u_short = item['url'][:35] + "..."
                summary_md += f"| {idx} | - | `{u_short}` | - | - | ❌ {item.get('error', 'Lỗi')} |\n"

        first_video = res['files'][0] if res['files'] else None
        return res['zip_path'], res['files'], first_video, summary_md
    except Exception as e:
        return None, None, None, f"❌ Lỗi xử lý tải hàng loạt: {str(e)}"

# ==================== GIAO DIỆN GRADIO ====================
PRESET_CHOICES = [
    "✦ Google Gemini / Veo (Hình thoi 4 cánh sắc nét)",
    "🎵 TikTok / Douyin (Góc trên trái + Góc dưới phải)",
    "🎬 CapCut (Logo góc)",
    "🤖 Kling / Runway / Pika AI (Logo góc)",
    "🔲 Khung chữ nhật tùy chỉnh",
    "✏️ Tự do (Chỉ dùng cọ vẽ thủ công)"
]

custom_css = """
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@600;700&display=swap');

:root, html, body, .gradio-container, .dark, [data-theme="dark"] {
    background-color: #070a13 !important;
    background: #070a13 !important;
    color: #f8fafc !important;
    font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif !important;
}

/* Ẩn header chữ to trùng lặp để trang liền mạch 100% với website */
.main-header { display: none !important; }

/* Tối ưu container toàn màn hình */
.gradio-container {
    max-width: 1550px !important;
    margin: 0 auto !important;
    padding: 10px 14px !important;
    background-color: #070a13 !important;
}

/* Thẻ, Box, Panel đồng bộ màu tối slate-900 / slate-950 */
.block, .panel, .form, fieldset, .box, .gr-box, .gr-panel, div[class*="block"] {
    background-color: #0b0f19 !important;
    border: 1px solid rgba(255, 255, 255, 0.08) !important;
    border-radius: 16px !important;
    color: #f8fafc !important;
    box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.5) !important;
}

/* Tabs điều hướng trên nền tối */
.tabs, .tab-nav, div[role="tablist"], .tabitem {
    background-color: transparent !important;
    border-color: rgba(255, 255, 255, 0.1) !important;
}
button[role="tab"] {
    color: #94a3b8 !important;
    font-weight: 700 !important;
    font-size: 14px !important;
    border-radius: 12px 12px 0 0 !important;
    padding: 10px 20px !important;
    border: none !important;
    background: transparent !important;
}
button[role="tab"].selected, button[role="tab"][aria-selected="true"] {
    color: #818cf8 !important;
    border-bottom: 2px solid #6366f1 !important;
    background: rgba(99, 102, 241, 0.12) !important;
}

/* Tiêu đề & nhãn label */
label, .label-wrap, span, p, .svelte-10f769, .svelte-1cl2845 {
    color: #cbd5e1 !important;
}
.label-wrap span {
    color: #f1f5f9 !important;
    font-weight: 600 !important;
}

/* Accordion */
.accordion, details {
    background-color: #0d1322 !important;
    border: 1px solid rgba(255, 255, 255, 0.07) !important;
    border-radius: 12px !important;
}
summary {
    color: #e2e8f0 !important;
    font-weight: 600 !important;
}

/* Input, Textbox, Select, Dropdown */
input, textarea, select, .gr-input, .gr-select, div[data-testid*="textbox"], div[data-testid*="dropdown"] {
    background-color: #101626 !important;
    color: #f8fafc !important;
    border: 1px solid rgba(255, 255, 255, 0.12) !important;
    border-radius: 10px !important;
}
input:focus, textarea:focus, select:focus {
    border-color: #6366f1 !important;
    box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.25) !important;
}

/* Sliders */
input[type="range"] {
    accent-color: #6366f1 !important;
}

/* Nút bấm hành động chuyển màu Neon Gradient */
.action-btn {
    background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%) !important;
    border: none !important;
    color: white !important;
    font-weight: 800 !important;
    font-size: 15px !important;
    border-radius: 14px !important;
    box-shadow: 0 4px 14px rgba(99, 102, 241, 0.35) !important;
    padding: 12px 24px !important;
    cursor: pointer !important;
}
.action-btn:hover {
    box-shadow: 0 6px 20px rgba(99, 102, 241, 0.55) !important;
    filter: brightness(1.1) !important;
}
.detect-btn {
    background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%) !important;
    border: none !important;
    color: white !important;
    font-weight: 700 !important;
    border-radius: 12px !important;
}
.preview-btn {
    background: linear-gradient(135deg, #10b981 0%, #059669 100%) !important;
    border: none !important;
    color: white !important;
    font-weight: 700 !important;
    border-radius: 12px !important;
}

/* Image Editor & Canvas Nền Tối */
.image-editor, .image-editor *, .empty, div[data-testid="image"],
div[data-testid="image-editor"], .canvas-container, .layer, .layer-wrap,
.wrap.default, div[class*="editor"], div[class*="canvas"],
div[class*="empty"], div[class*="source-selection"] {
    background-color: #0b0f19 !important;
    color: #f1f5f9 !important;
}
.image-editor .empty p, .image-editor p, .image-editor span, .empty span {
    color: #94a3b8 !important;
}
canvas {
    background-color: #070a13 !important;
    border-radius: 12px !important;
}

/* Thanh công cụ vẽ */
div[class*="toolbar"], .toolbar {
    background-color: #101626 !important;
    border-color: rgba(255, 255, 255, 0.1) !important;
}

/* Tối giản giao diện trên thiết bị di động (Mobile-First Polish) */
@media (max-width: 768px) {
    .tabs button[role="tab"] {
        font-size: 12px !important;
        padding: 8px 12px !important;
    }
    .gradio-container {
        padding: 4px 6px !important;
    }
    .block {
        padding: 10px !important;
        border-radius: 14px !important;
    }
    .action-btn {
        width: 100% !important;
        padding: 14px !important;
        font-size: 15px !important;
    }
    .image-editor {
        max-height: 380px !important;
    }
    div[class*="layer"], .layer-list {
        display: none !important;
    }
}

/* Triệt tiêu 100% chân trang, logo, API docs của mã nguồn mở */
footer, .gradio-container footer, [data-testid="api-docs"], .api-docs,
.api-docs-modal, #api-docs-modal, a[href*="gradio.app"], a[href*="github.com"],
a[href*="huggingface.co"], .show-api, .meta, .built-with,
div:has(> a[href*="gradio.app"]), div:has(> a[href*="huggingface.co"]),
svg[class*="gradio"], svg[class*="huggingface"],
button[class*="api"], [class*="footer"] {
    display: none !important;
    visibility: hidden !important;
    opacity: 0 !important;
    height: 0 !important;
    max-height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    pointer-events: none !important;
}
"""

with gr.Blocks(title="ClearMedia.AI Studio", css=custom_css, theme=gr.themes.Soft(primary_hue="indigo", neutral_hue="slate")) as demo:
    gr.HTML(f"""
    <style>
    {custom_css}
    </style>
    """)

    with gr.Tabs() as main_tabs:
        # TAB 1: XỬ LÝ VIDEO (Ưu tiên hàng đầu cho điện thoại - Luồng 3 bước siêu tinh gọn)
        with gr.TabItem("🎬 Xóa Watermark Video", id="tab_video"):
            with gr.Row():
                with gr.Column(scale=1):
                    video_input = gr.Video(label="1. Tải Video Cần Xóa Lên (Chạm để chọn từ máy)")
                    
                    vid_preset_choice = gr.Dropdown(
                        choices=PRESET_CHOICES,
                        value="✦ Google Gemini / Veo (Hình thoi 4 cánh sắc nét)",
                        label="2. Chọn Mẫu Logo Cần Xóa (Đã căn chuẩn tọa độ tự động)"
                    )

                    btn_process_video = gr.Button("🚀 Bắt Đầu Xóa Watermark Video", variant="primary", elem_classes=["action-btn"])

                    with gr.Accordion("⚙️ Tinh chỉnh vị trí & Tùy chọn 4K/60FPS (Mở khi cần chỉnh sâu)", open=False):
                        btn_extract_frame = gr.Button("🔍 Trích xuất khung hình mẫu để vẽ cọ")
                        video_frame_editor = gr.ImageEditor(
                            label="Khung hình mẫu (Dùng cọ khoanh vùng watermark nếu muốn)",
                            type="numpy",
                            brush=gr.Brush(colors=["#ff0000"], default_size=30)
                        )
                        btn_vid_autodetect = gr.Button("⚡ Tự Động Nhận Diện Watermark Trong Vùng Khoanh", elem_classes=["detect-btn"])
                        with gr.Row():
                            vid_pos_x = gr.Slider(minimum=0.0, maximum=100.0, value=85.0, step=0.5, label="Vị trí X ngang (% từ mép trái)")
                            vid_pos_y = gr.Slider(minimum=0.0, maximum=100.0, value=85.0, step=0.5, label="Vị trí Y dọc (% từ mép trên)")
                        with gr.Row():
                            vid_size = gr.Slider(minimum=10, maximum=300, value=45, step=1, label="Kích thước mẫu (px)")
                            vid_aspect = gr.Slider(minimum=0.8, maximum=1.8, value=1.15, step=0.05, label="Độ thon dài dọc (1.15 chuẩn Gemini)")
                        with gr.Row():
                            vid_curv = gr.Slider(minimum=1.5, maximum=3.2, value=2.2, step=0.1, label="Độ sắc nhọn cánh (2.2 chuẩn Gemini)")
                            vid_pad = gr.Slider(minimum=0, maximum=15, value=2, step=1, label="Viền nới sắc nét (px)")
                            
                        btn_preview_vid_preset = gr.Button("👁️ Cập Nhật Vị Trí Xem Trước", elem_classes=["preview-btn"])

                        radio_vid_algo = gr.Radio(
                            choices=[
                                "💎 Phục hồi Lossless (Reverse Alpha Blending - Siêu tốc độ, giữ 100% gốc cho Gemini/Veo)",
                                "🤖 ClearInpaint AI Engine v2 (Xóa logo đặc TikTok, CapCut)"
                            ],
                            value="💎 Phục hồi Lossless (Reverse Alpha Blending - Siêu tốc độ, giữ 100% gốc cho Gemini/Veo)",
                            label="Thuật Toán Phục Hồi Watermark Video"
                        )
                        chk_vid_metadata = gr.Checkbox(label="Tẩy sạch siêu dữ liệu video (Encoder, Date, Device)", value=True)
                        chk_vid_upscale = gr.Checkbox(label="Nâng cấp độ phân giải video lên 4K (Bảo toàn tỷ lệ)", value=False)
                        chk_vid_60fps = gr.Checkbox(label="⚡ Tăng từ 30 FPS lên 60 FPS (Nội suy quang học chuyển động mượt mà)", value=True)

                with gr.Column(scale=1):
                    video_output_player = gr.Video(label="Video kết quả sau khi xử lý")
                    file_vid_download = gr.File(label="Tải video sạch")
                    txt_vid_status = gr.Textbox(label="Trạng thái", interactive=False)
                    video_frame_preview = gr.Image(label="Khung hình mẫu xem trước (CLICK trực tiếp vào logo để đặt vị trí)", type="numpy", interactive=True)

            # Trích xuất khung hình
            btn_extract_frame.click(
                fn=extract_video_sample_frame,
                inputs=[video_input],
                outputs=[video_frame_editor, video_frame_preview, txt_vid_status]
            )

            # Click trực tiếp lên khung hình video để đặt vị trí
            video_frame_preview.select(
                fn=on_click_to_place,
                inputs=[video_frame_editor, vid_preset_choice, vid_size, vid_aspect, vid_curv, vid_pad],
                outputs=[vid_pos_x, vid_pos_y, video_frame_preview, txt_vid_status]
            )

            # Tự động nhận diện watermark trong vùng khoanh trên video
            btn_vid_autodetect.click(
                fn=on_auto_detect,
                inputs=[video_frame_editor, vid_preset_choice, vid_aspect, vid_curv, vid_pad],
                outputs=[vid_pos_x, vid_pos_y, vid_size, video_frame_preview, txt_vid_status]
            )

            # Cập nhật xem trước vị trí watermark video
            btn_preview_vid_preset.click(
                fn=preview_watermark_position,
                inputs=[video_frame_editor, vid_preset_choice, vid_pos_x, vid_pos_y, vid_size, vid_aspect, vid_curv, vid_pad],
                outputs=[video_frame_preview, txt_vid_status]
            )

            # Bắt đầu xử lý video
            btn_process_video.click(
                fn=process_video,
                inputs=[video_input, video_frame_editor, vid_preset_choice, vid_pos_x, vid_pos_y, vid_size, vid_aspect, vid_curv, vid_pad, chk_vid_metadata, chk_vid_upscale, chk_vid_60fps, radio_vid_algo],
                outputs=[video_output_player, file_vid_download, txt_vid_status]
            )

        # TAB 2: XỬ LÝ ẢNH
        with gr.TabItem("🖼️ Xóa Watermark Ảnh", id="tab_image"):
            with gr.Row():
                with gr.Column(scale=1):
                    img_editor = gr.ImageEditor(
                        label="1. Tải ảnh lên (Chạm để chọn ảnh)",
                        type="numpy",
                        brush=gr.Brush(colors=["#ff0000"], default_size=30)
                    )
                    
                    img_preset_choice = gr.Dropdown(
                        choices=PRESET_CHOICES,
                        value="✦ Google Gemini / Veo (Hình thoi 4 cánh sắc nét)",
                        label="2. Chọn Mẫu Logo Cần Xóa"
                    )

                    btn_process_img = gr.Button("⚡ Bắt Đầu Xóa Watermark Ảnh", variant="primary", elem_classes=["action-btn"])

                    with gr.Accordion("⚙️ Tinh chỉnh vị trí & Nâng cao (Mở khi cần chỉnh sâu)", open=False):
                        btn_img_autodetect = gr.Button("⚡ Tự Động Nhận Diện Watermark Trong Vùng Khoanh", elem_classes=["detect-btn"])
                        with gr.Row():
                            img_pos_x = gr.Slider(minimum=0.0, maximum=100.0, value=85.0, step=0.5, label="Vị trí X ngang (% từ mép trái)")
                            img_pos_y = gr.Slider(minimum=0.0, maximum=100.0, value=85.0, step=0.5, label="Vị trí Y dọc (% từ mép trên)")
                        with gr.Row():
                            img_size = gr.Slider(minimum=10, maximum=300, value=45, step=1, label="Kích thước mẫu (px)")
                            img_aspect = gr.Slider(minimum=0.8, maximum=1.8, value=1.15, step=0.05, label="Độ thon dài dọc (1.15 chuẩn Gemini)")
                        with gr.Row():
                            img_curv = gr.Slider(minimum=1.5, maximum=3.2, value=2.2, step=0.1, label="Độ sắc nhọn cánh (2.2 chuẩn Gemini)")
                            img_pad = gr.Slider(minimum=0, maximum=15, value=2, step=1, label="Viền nới sắc nét (px)")
                            
                        btn_preview_img_preset = gr.Button("👁️ Cập Nhật Vị Trí Xem Trước", elem_classes=["preview-btn"])

                        radio_img_algo = gr.Radio(
                            choices=[
                                "💎 Phục hồi Lossless (Reverse Alpha Blending - Giữ 100% gốc, 0.001s, khuyên dùng cho Gemini/Veo)",
                                "🤖 ClearInpaint AI Engine v2 (Tái tạo nền thông minh cho logo đặc TikTok, CapCut)",
                                "🌊 NeuralFlow PDE (Nội suy mượt mà đa chiều)"
                            ],
                            value="💎 Phục hồi Lossless (Reverse Alpha Blending - Giữ 100% gốc, 0.001s, khuyên dùng cho Gemini/Veo)",
                            label="Thuật Toán Phục Hồi Watermark"
                        )
                        chk_img_metadata = gr.Checkbox(label="Tẩy sạch siêu dữ liệu (EXIF, Camera, GPS, Creator)", value=True)
                        chk_img_upscale = gr.Checkbox(label="Upscale lên chuẩn 4K UHD (Giữ nguyên tỷ lệ)", value=True)
                        slider_dilation = gr.Slider(minimum=0, maximum=10, value=1, step=1, label="Bán kính mở rộng cọ vẽ thủ công (px)")

                with gr.Column(scale=1):
                    img_result_preview = gr.Image(label="Ảnh xem trước kết quả", type="numpy", interactive=False)
                    file_img_download = gr.File(label="Tải ảnh gốc chất lượng cao")
                    txt_img_status = gr.Textbox(label="Trạng thái", interactive=False)

            # Click trực tiếp lên ảnh để đặt vị trí
            img_result_preview.select(
                fn=on_click_to_place,
                inputs=[img_editor, img_preset_choice, img_size, img_aspect, img_curv, img_pad],
                outputs=[img_pos_x, img_pos_y, img_result_preview, txt_img_status]
            )

            # Tự động nhận diện watermark trong vùng khoanh
            btn_img_autodetect.click(
                fn=on_auto_detect,
                inputs=[img_editor, img_preset_choice, img_aspect, img_curv, img_pad],
                outputs=[img_pos_x, img_pos_y, img_size, img_result_preview, txt_img_status]
            )

            # Cập nhật xem trước vị trí watermark
            btn_preview_img_preset.click(
                fn=preview_watermark_position,
                inputs=[img_editor, img_preset_choice, img_pos_x, img_pos_y, img_size, img_aspect, img_curv, img_pad],
                outputs=[img_result_preview, txt_img_status]
            )

            # Bắt đầu xử lý ảnh
            btn_process_img.click(
                fn=process_image,
                inputs=[img_editor, img_preset_choice, img_pos_x, img_pos_y, img_size, img_aspect, img_curv, img_pad, chk_img_metadata, chk_img_upscale, slider_dilation, radio_img_algo],
                outputs=[img_result_preview, file_img_download, txt_img_status]
            )

        # TAB 3: TẨY METADATA NHANH
        with gr.TabItem("🛡️ Tẩy Siêu Dữ Liệu Nhanh (0.1s)", id="tab_metadata"):
            gr.Markdown("Chức năng làm sạch lập tức mọi thông tin định danh, ngày giờ, GPS, thiết bị trên ảnh/video mà không render hay làm thay đổi bất kỳ pixel nào.")
            with gr.Row():
                with gr.Column():
                    file_raw_input = gr.File(label="Tải ảnh hoặc video bất kỳ")
                    btn_quick_clean = gr.Button("🧹 Làm Sạch Siêu Dữ Liệu Ngay", variant="secondary")
                with gr.Column():
                    file_clean_output = gr.File(label="Tệp sạch siêu dữ liệu")
                    txt_clean_status = gr.Textbox(label="Thông báo", interactive=False)

            btn_quick_clean.click(
                fn=quick_clean_file,
                inputs=[file_raw_input],
                outputs=[file_clean_output, txt_clean_status]
            )

        # TAB 4: TẢI VIDEO ĐA NỀN TẢNG
        with gr.TabItem("📥 Tải Video (TikTok, Facebook, Instagram)", id="tab_download"):
            with gr.Tabs():
                # PHÂN HỆ 1: TẢI 1 VIDEO ĐƠN LẺ
                with gr.TabItem("🔹 Tải 1 Video Đơn Lẻ (Kèm Trình Phát)"):
                    gr.Markdown("Dán liên kết video từ **TikTok, Facebook, Instagram Reels** để tải về tệp gốc độ nét cao nhất, **tự động loại bỏ logo**.")
                    with gr.Row():
                        with gr.Column(scale=1):
                            txt_video_url = gr.Textbox(
                                label="Dán đường dẫn (Link URL) video tại đây:",
                                placeholder="https://www.tiktok.com/@user/video/...\nhttps://www.facebook.com/watch/?v=...\nhttps://www.instagram.com/reel/...",
                                lines=3
                            )
                            btn_run_download = gr.Button("⬇️ Bắt Đầu Tải Video Gốc (Không Logo)", variant="primary", elem_classes=["action-btn"])
                            
                            gr.HTML("""
                            <div style="margin-top: 20px; padding: 14px 18px; background: #0f172a; border: 1px solid #334155; border-radius: 12px; font-size: 13.5px; line-height: 1.6; color: #f1f5f9; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2);">
                                <div style="font-weight: 700; color: #38bdf8; font-size: 14px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
                                    🛡️ Tính năng nổi bật:
                                </div>
                                <ul style="margin: 0; padding-left: 20px; color: #cbd5e1;">
                                    <li style="margin-bottom: 6px;"><b style="color: #38bdf8;">TikTok:</b> Tự động trích xuất luồng video sạch trực tiếp từ CDN (không logo nốt nhạc, không ID nhảy).</li>
                                    <li style="margin-bottom: 6px;"><b style="color: #38bdf8;">Facebook / Instagram Reels:</b> Giữ nguyên chất lượng 1080p, 2K, 4K và âm thanh gốc.</li>
                                    <li><b style="color: #38bdf8;">Liên kết 1-Click:</b> Có thể bấm chuyển ngay video đã tải sang Tab Xử Lý để xóa watermark phụ hoặc nâng cấp 60 FPS / 4K!</li>
                                </ul>
                            </div>
                            """)

                        with gr.Column(scale=1):
                            dl_video_player = gr.Video(label="Xem trước video tải về")
                            dl_file_download = gr.File(label="Tải tệp MP4 về máy")
                            dl_status_txt = gr.Textbox(label="Trạng thái tải", interactive=False)
                            btn_transfer_to_process = gr.Button("🚀 Chuyển Video Này Sang Tab Xóa Watermark & 60 FPS / 4K", variant="secondary")

                    btn_run_download.click(
                        fn=handle_download_video,
                        inputs=[txt_video_url],
                        outputs=[dl_video_player, dl_file_download, dl_status_txt]
                    )

                    def handle_transfer_video_to_process(v):
                        if v is None:
                            return None, "⚠️ Chưa có video để chuyển sang xử lý! Vui lòng tải video trước.", gr.Tabs(selected="tab_download")
                        return v, "✅ Đã nạp video vào bộ xử lý! Hãy bấm 'Trích xuất khung hình' để bắt đầu căn chỉnh.", gr.Tabs(selected="tab_video")

                    btn_transfer_to_process.click(
                        fn=handle_transfer_video_to_process,
                        inputs=[dl_video_player],
                        outputs=[video_input, txt_vid_status, main_tabs],
                        js="""() => {
                            setTimeout(() => {
                                const tabs = document.querySelectorAll('button[role="tab"]');
                                for (const t of tabs) {
                                    if (t.textContent && t.textContent.includes('Xử lý Video')) {
                                        t.click();
                                        break;
                                    }
                                }
                            }, 100);
                        }"""
                    )

                # PHÂN HỆ 2: TẢI HÀNG LOẠT (BATCH DOWNLOAD & ZIP)
                with gr.TabItem("📦 Tải Hàng Loạt (Nhiều Link & Nén File ZIP)"):
                    gr.Markdown("Dán danh sách nhiều liên kết video (**mỗi link trên 1 dòng**) để tải tự động hàng loạt. Hệ thống sẽ trích xuất sạch logo TikTok/Facebook và **tự động nén toàn bộ video vào 1 file ZIP duy nhất**!")
                    with gr.Row():
                        with gr.Column(scale=1):
                            txt_batch_urls = gr.Textbox(
                                label="Danh sách đường dẫn video (mỗi dòng 1 link):",
                                placeholder="https://www.tiktok.com/@user/video/1...\nhttps://www.tiktok.com/@user/video/2...\nhttps://www.facebook.com/watch/?v=...\nhttps://www.instagram.com/reel/...",
                                lines=8
                            )
                            btn_run_batch = gr.Button("📦 Bắt Đầu Tải Hàng Loạt & Nén ZIP", variant="primary", elem_classes=["action-btn"])
                            
                            gr.HTML("""
                            <div style="margin-top: 20px; padding: 14px 18px; background: #0f172a; border: 1px solid #334155; border-radius: 12px; font-size: 13.5px; line-height: 1.6; color: #f1f5f9;">
                                <div style="font-weight: 700; color: #38bdf8; font-size: 14px; margin-bottom: 6px;">
                                    ⚡ Tiện ích Tải Hàng Loạt:
                                </div>
                                <ul style="margin: 0; padding-left: 20px; color: #cbd5e1;">
                                    <li style="margin-bottom: 5px;"><b style="color: #38bdf8;">Tự động lọc trùng:</b> Loại bỏ các liên kết trùng lặp và dòng trống.</li>
                                    <li style="margin-bottom: 5px;"><b style="color: #38bdf8;">Fault-Tolerant:</b> Nếu 1 link lỗi, hệ thống vẫn tiếp tục tải bình thường các video còn lại.</li>
                                    <li><b style="color: #38bdf8;">Đóng gói ZIP 1-Click:</b> Tải toàn bộ video thành phẩm về máy chỉ với 1 tệp ZIP duy nhất.</li>
                                </ul>
                            </div>
                            """)

                        with gr.Column(scale=1):
                            batch_zip_file = gr.File(label="📦 Tải Trọn Bộ Tệp Nén (.ZIP)")
                            batch_files_list = gr.Files(label="📁 Danh sách từng video MP4 tải về")
                            batch_first_video_holder = gr.Textbox(visible=False)
                            btn_transfer_batch_first = gr.Button("🚀 Chuyển Video Đầu Tiên Sang Tab Xóa Watermark & 60 FPS / 4K", variant="secondary")
                            batch_status_md = gr.Markdown("ℹ️ Hãy nhập danh sách link bên trái và bấm 'Bắt Đầu Tải Hàng Loạt'.")

                    btn_run_batch.click(
                        fn=handle_batch_download,
                        inputs=[txt_batch_urls],
                        outputs=[batch_zip_file, batch_files_list, batch_first_video_holder, batch_status_md]
                    )

                    btn_transfer_batch_first.click(
                        fn=handle_transfer_video_to_process,
                        inputs=[batch_first_video_holder],
                        outputs=[video_input, txt_vid_status, main_tabs],
                        js="""() => {
                            setTimeout(() => {
                                const tabs = document.querySelectorAll('button[role="tab"]');
                                for (const t of tabs) {
                                    if (t.textContent && t.textContent.includes('Xử lý Video')) {
                                        t.click();
                                        break;
                                    }
                                }
                            }, 100);
                        }"""
                    )

# ==================== SINGLE-ADDRESS UNIFIED SERVER (FASTAPI + GRADIO) ====================
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import uvicorn

DIST_DIR = os.path.abspath("landing-page/dist")
ASSETS_DIR = os.path.join(DIST_DIR, "assets")

app = FastAPI(title="ClearMedia.AI - All-in-One Platform")

from fastapi.middleware.cors import CORSMiddleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/health")
async def api_health():
    import torch
    has_cuda = torch.cuda.is_available()
    gpu_name = torch.cuda.get_device_name(0) if has_cuda else "CPU Mode"
    return {
        "status": "ok",
        "cuda": has_cuda,
        "gpu_name": gpu_name
    }

# Đè favicon để xóa sạch logo mã nguồn mở Gradio/OpenSource
@app.get("/favicon.ico")
@app.get("/app/favicon.ico")
async def serve_custom_fav():
    fav = os.path.join(DIST_DIR, "favicon.svg")
    if os.path.exists(fav):
        return FileResponse(fav, media_type="image/svg+xml")
    return FileResponse(os.path.join(DIST_DIR, "index.html"))

# 1. Mount Gradio demo onto FastAPI at /app
app = gr.mount_gradio_app(app, demo, path="/app")

# Ensure /app redirects to /app/
from fastapi.responses import RedirectResponse
@app.get("/app")
async def redirect_app():
    return RedirectResponse(url="/app/")

# 2. Mount static assets at /assets, /downloads, /outputs, /temp_cache
if os.path.exists(ASSETS_DIR):
    app.mount("/assets", StaticFiles(directory=ASSETS_DIR), name="assets")

if os.path.exists(DOWNLOAD_DIR):
    app.mount("/downloads", StaticFiles(directory=DOWNLOAD_DIR), name="downloads")

if os.path.exists(OUTPUT_DIR):
    app.mount("/outputs", StaticFiles(directory=OUTPUT_DIR), name="outputs")

if os.path.exists(TEMP_DIR):
    app.mount("/temp_cache", StaticFiles(directory=TEMP_DIR), name="temp_cache")

# ==================== REST APIS CHO TẢI TRỰC TIẾP TẠI TRANG CHỦ ====================
from pydantic import BaseModel
from typing import List, Optional
import shutil
import uuid
import threading
from fastapi import UploadFile, File

# Registry lưu trữ file tải lên cho Studio Native
STUDIO_UPLOADS = {}
STUDIO_JOBS = {}

class DownloadRequest(BaseModel):
    url: str
    quality: str = "best"
    start_time: Optional[str] = None
    end_time: Optional[str] = None

class VideoInfoRequest(BaseModel):
    url: str

class BatchDownloadRequest(BaseModel):
    urls: List[str]

@app.post("/api/video-info")
async def api_video_info(req: VideoInfoRequest):
    url = req.url.strip()
    if not url or not (url.startswith("http://") or url.startswith("https://")):
        return {"success": False, "error": "Vui lòng nhập đường link video hợp lệ (bắt đầu bằng http:// hoặc https://)."}
    try:
        info = probe_video_info(url)
        return {"success": True, **info}
    except Exception as e:
        clean_err = sanitize_downloader_error(e, url)
        return {"success": False, "error": clean_err}

@app.post("/api/download")
async def api_download_video(req: DownloadRequest):
    url = req.url.strip()
    if not url or not (url.startswith("http://") or url.startswith("https://")):
        return {"success": False, "error": "Vui lòng nhập đường link video hợp lệ (bắt đầu bằng http:// hoặc https://)."}
    try:
        res = download_online_video(
            url,
            output_dir=DOWNLOAD_DIR,
            quality=req.quality,
            start_time=req.start_time,
            end_time=req.end_time
        )
        return {
            "success": True,
            "title": res["title"],
            "platform": res["platform"],
            "resolution": res["resolution"],
            "duration": res["duration"],
            "thumbnail_url": res["thumbnail_url"],
            "download_url": res["download_url"],
            "audio_url": res["audio_url"],
            "file_name": res["file_name"]
        }
    except Exception as e:
        clean_err = sanitize_downloader_error(e, url)
        return {"success": False, "error": clean_err}

@app.post("/api/batch-download")
async def api_batch_download_videos(req: BatchDownloadRequest):
    urls = [u.strip() for u in req.urls if u.strip()]
    if not urls:
        return {"success": False, "error": "Danh sách liên kết trống."}
    try:
        batch_res = download_batch_videos(urls, output_dir=DOWNLOAD_DIR)
        return {
            "success": True,
            "total": batch_res["total"],
            "success_count": batch_res["success_count"],
            "failed_count": batch_res["failed_count"],
            "zip_url": batch_res["zip_url"],
            "zip_name": batch_res["zip_name"],
            "results": batch_res["results"]
        }
    except Exception as e:
        clean_err = sanitize_downloader_error(e)
        return {"success": False, "error": clean_err}

def decode_base64_mask(mask_b64: str, target_w: int, target_h: int) -> np.ndarray:
    """Giải mã ảnh mask nhị phân dạng base64 từ Canvas cọ vẽ thủ công của người dùng."""
    import base64
    if not mask_b64:
        return np.zeros((target_h, target_w), dtype=np.uint8)
    if "," in mask_b64:
        mask_b64 = mask_b64.split(",", 1)[1]
    try:
        img_bytes = base64.b64decode(mask_b64)
        nparr = np.frombuffer(img_bytes, np.uint8)
        decoded = cv2.imdecode(nparr, cv2.IMREAD_UNCHANGED)
        if decoded is None:
            return np.zeros((target_h, target_w), dtype=np.uint8)
        if len(decoded.shape) == 3:
            if decoded.shape[2] == 4:
                b, g, r, a = cv2.split(decoded)
                gray_rgb = cv2.cvtColor(decoded[:, :, :3], cv2.COLOR_BGR2GRAY)
                # Nếu ảnh có kênh alpha trong suốt (vùng chưa vẽ có a=0)
                if np.any(a == 0) and np.any(a > 0):
                    decoded = (a > 20).astype(np.uint8) * 255
                else:
                    # Nếu alpha phủ kín 255 (như canvas nền đen nét trắng)
                    decoded = (gray_rgb > 20).astype(np.uint8) * 255
            else:
                decoded = (cv2.cvtColor(decoded, cv2.COLOR_BGR2GRAY) > 20).astype(np.uint8) * 255
        else:
            decoded = (decoded > 20).astype(np.uint8) * 255

        if (decoded.shape[1], decoded.shape[0]) != (target_w, target_h):
            decoded = cv2.resize(decoded, (target_w, target_h), interpolation=cv2.INTER_NEAREST)

        # Nở nhẹ viền mask 3px để bao trọn mép watermark người dùng đã tô
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
        decoded = cv2.dilate(decoded, kernel, iterations=1)
        return decoded
    except Exception as e:
        print(f"Error decoding custom mask: {e}")
        return np.zeros((target_h, target_w), dtype=np.uint8)

def cv2_imread_unicode(file_path: str):
    """
    Đọc hình ảnh an toàn 100% trên Windows hỗ trợ mọi đường dẫn tiếng Việt có dấu, 
    ký tự Unicode, WebP, PNG, JPEG, BMP...
    """
    if not file_path or not os.path.exists(file_path):
        return None
    try:
        data = np.fromfile(file_path, dtype=np.uint8)
        img = cv2.imdecode(data, cv2.IMREAD_COLOR)
        if img is not None:
            return img
    except Exception:
        pass
    
    try:
        from PIL import Image
        with Image.open(file_path) as pil_img:
            rgb = pil_img.convert("RGB")
            return cv2.cvtColor(np.array(rgb), cv2.COLOR_RGB2BGR)
    except Exception:
        pass
    
    try:
        return cv2.imread(file_path)
    except Exception:
        return None

def cv2_imwrite_unicode(file_path: str, img: np.ndarray):
    """Lưu hình ảnh an toàn 100% trên Windows hỗ trợ mọi đường dẫn tiếng Việt có dấu."""
    try:
        ext = os.path.splitext(file_path)[1]
        if not ext:
            ext = ".png"
        success, enc = cv2.imencode(ext, img)
        if success:
            enc.tofile(file_path)
            return True
    except Exception:
        pass
    try:
        return cv2.imwrite(file_path, img)
    except Exception:
        return False

def get_studio_upload_path(file_id: str):
    """Tìm đường dẫn tệp tải lên theo file_id, hỗ trợ cả bộ nhớ tạm và quét thư mục khi backend khởi động lại."""
    if not file_id:
        return None
    if file_id in STUDIO_UPLOADS and os.path.exists(STUDIO_UPLOADS[file_id]):
        return STUDIO_UPLOADS[file_id]
    if os.path.exists(TEMP_DIR):
        for fname in os.listdir(TEMP_DIR):
            if fname.startswith(f"{file_id}_") or fname.startswith(f"{file_id}."):
                full_p = os.path.join(TEMP_DIR, fname)
                if not fname.endswith("_thumb.jpg"):
                    STUDIO_UPLOADS[file_id] = full_p
                    return full_p
    return None

# ==================== NATIVE STUDIO REST APIS ====================
class VideoProcessRequest(BaseModel):
    file_id: str
    preset_type: str = "Google Gemini / Veo (Hình thoi 4 cánh)"
    do_60fps: bool = False
    do_upscale_4k: bool = False
    pos_x: float = 88.0
    pos_y: float = 92.0
    size_px: int = 48
    aspect_ratio: float = 1.0
    curvature: float = 2.2
    padding_px: int = 4
    custom_mask_base64: Optional[str] = None
    do_upscale_4k: bool = False
    frame_stride: int = 1

class ImageProcessRequest(BaseModel):
    file_id: str
    preset_type: str = "Google Gemini / Veo (Hình thoi 4 cánh)"
    pos_x: float = 88.0
    pos_y: float = 92.0
    size_px: int = 48
    aspect_ratio: float = 1.0
    curvature: float = 2.2
    padding_px: int = 4
    custom_mask_base64: Optional[str] = None
    do_upscale_4k: bool = False

@app.post("/api/studio/upload")
async def api_studio_upload(file: UploadFile = File(...)):
    try:
        ext = os.path.splitext(file.filename)[1].lower()
        if not ext:
            ext = ".png"
        file_id = uuid.uuid4().hex[:10]
        # Sử dụng tên ASCII an toàn trên ổ đĩa để tránh mọi lỗi mã hóa đường dẫn tiếng Việt trên Windows
        safe_name = f"{file_id}{ext}"
        saved_path = os.path.join(TEMP_DIR, safe_name)

        with open(saved_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        is_video = ext in ['.mp4', '.mov', '.avi', '.mkv', '.webm', '.m4v']
        is_image = ext in ['.jpg', '.jpeg', '.png', '.webp', '.bmp']

        width, height = 1080, 1920
        duration = 0.0
        thumb_url = None

        if is_video:
            try:
                info = get_video_info(saved_path)
                width = info.get("width", 1080)
                height = info.get("height", 1920)
                duration = info.get("duration", 0.0)
                thumb_name = f"{file_id}_thumb.jpg"
                thumb_path = os.path.join(TEMP_DIR, thumb_name)
                cmd_thumb = ['ffmpeg', '-y', '-ss', '00:00:00.5', '-i', saved_path, '-vframes', '1', '-q:v', '2', thumb_path]
                subprocess.run(cmd_thumb, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=5)
                if os.path.exists(thumb_path):
                    thumb_url = f"/temp_cache/{thumb_name}"
            except Exception as e:
                print("Video probe error:", e)
        elif is_image:
            try:
                img = cv2_imread_unicode(saved_path)
                if img is not None:
                    height, width = img.shape[:2]
                thumb_url = f"/temp_cache/{safe_name}"
            except Exception as e:
                print("Image probe error:", e)

        STUDIO_UPLOADS[file_id] = saved_path

        # Tự động quét watermark AI trên frame mẫu hoặc ảnh
        if width > height * 1.15:
            suggested_x, suggested_y = 95.8, 94.7
        elif height > width * 1.15:
            suggested_x, suggested_y = 83.0, 90.8
        else:
            suggested_x, suggested_y = 92.0, 92.0
        suggested_size = max(24, int(min(width, height) * 0.045))
        is_detected = False

        probe_img = None
        if is_video:
            thumb_cand = os.path.join(TEMP_DIR, f"{file_id}_thumb.jpg")
            if os.path.exists(thumb_cand):
                probe_img = cv2_imread_unicode(thumb_cand)
        elif is_image:
            probe_img = cv2_imread_unicode(saved_path)

        if probe_img is not None:
            det = detect_watermark_auto(probe_img, "gemini")
            if det.get("detected"):
                suggested_x = det["pos_x"]
                suggested_y = det["pos_y"]
                suggested_size = det["size_px"]
                is_detected = True

        return {
            "success": True,
            "file_id": file_id,
            "filename": file.filename,
            "url": f"/temp_cache/{safe_name}",
            "thumb_url": thumb_url,
            "type": "video" if is_video else "image",
            "width": width,
            "height": height,
            "duration": round(duration, 1),
            "suggested_pos_x": suggested_x,
            "suggested_pos_y": suggested_y,
            "suggested_size_px": suggested_size,
            "is_detected": is_detected
        }
    except Exception as e:
        return {"success": False, "error": f"Lỗi tải lên: {str(e)}"}

def format_eta_vietnamese(sec: int) -> str:
    """Định dạng thời gian dự kiến hoàn thành (ETA) sang tiếng Việt tự nhiên."""
    if sec <= 2:
        return "Đang hoàn tất (vài giây nữa)..."
    if sec < 60:
        return f"Còn khoảng {sec} giây"
    m = sec // 60
    s = sec % 60
    if s == 0:
        return f"Còn khoảng {m} phút"
    return f"Còn khoảng {m} phút {s} giây"

@app.post("/api/studio/process-video")
async def api_studio_process_video(req: VideoProcessRequest):
    file_path = get_studio_upload_path(req.file_id)
    if not file_path or not os.path.exists(file_path):
        return {"success": False, "error": "Không tìm thấy video đã tải lên. Vui lòng tải lại tệp!"}

    job_id = uuid.uuid4().hex[:8]
    STUDIO_JOBS[job_id] = {
        "status": "processing",
        "progress": 0.05,
        "step": "Đang khởi tạo mô hình AI và phân tích video...",
        "eta_seconds": 15,
        "eta_text": "Đang ước tính thời gian...",
        "current_frame": 0,
        "total_frames": 0,
        "speed_fps": 0.0,
        "result": None,
        "error": None
    }

    def run_video_job():
        try:
            info = get_video_info(file_path)
            w, h = info["width"], info["height"]
            total_f = info.get("total_frames", 0)
            STUDIO_JOBS[job_id]["total_frames"] = total_f

            if req.custom_mask_base64 and len(req.custom_mask_base64.strip()) > 50:
                mask = decode_base64_mask(req.custom_mask_base64, w, h)
            else:
                raise ValueError("Vui lòng dùng cọ tô kín vùng watermark cần xóa trước khi bắt đầu!")
            method_code = "lama"

            out_filename = f"clean_{job_id}_{req.file_id}.mp4"
            output_path = os.path.join(OUTPUT_DIR, out_filename)

            def progress_cb(pct, stage_text="Đang xử lý...", cur_frame=0, tot_frames=0, eta_sec=0, speed_fps=0.0):
                pct_clamped = min(max(pct, 0.05), 0.95) # Không bao giờ nhảy lên 100% trước khi xuất file xong
                STUDIO_JOBS[job_id]["progress"] = round(pct_clamped, 2)
                STUDIO_JOBS[job_id]["step"] = stage_text
                STUDIO_JOBS[job_id]["current_frame"] = cur_frame
                STUDIO_JOBS[job_id]["total_frames"] = tot_frames or total_f
                STUDIO_JOBS[job_id]["eta_seconds"] = eta_sec
                STUDIO_JOBS[job_id]["eta_text"] = format_eta_vietnamese(eta_sec)
                STUDIO_JOBS[job_id]["speed_fps"] = speed_fps

            process_video_frame_by_frame(
                video_path=file_path,
                mask=mask,
                output_path=output_path,
                upscaler=upscaler if req.do_upscale_4k else None,
                target_4k=req.do_upscale_4k,
                interpolate_60fps=req.do_60fps,
                removal_method=method_code,
                frame_stride=max(1, min(3, getattr(req, 'frame_stride', 1))),
                progress_callback=progress_cb
            )

            # Giai đoạn 4: Chuẩn hóa tương thích phần cứng Apple iOS
            STUDIO_JOBS[job_id]["progress"] = 0.96
            STUDIO_JOBS[job_id]["step"] = "Đang tối ưu chuẩn phần cứng Apple iOS (H.264)..."
            STUDIO_JOBS[job_id]["eta_seconds"] = 2
            STUDIO_JOBS[job_id]["eta_text"] = "Còn khoảng 2 giây"

            output_path = normalize_media_for_compatibility(output_path)
            out_info = get_video_info(output_path)

            # Giai đoạn 5: Hoàn tất 100%!
            STUDIO_JOBS[job_id]["status"] = "completed"
            STUDIO_JOBS[job_id]["progress"] = 1.0
            STUDIO_JOBS[job_id]["step"] = "Hoàn tất xử lý video!"
            STUDIO_JOBS[job_id]["eta_seconds"] = 0
            STUDIO_JOBS[job_id]["eta_text"] = "Hoàn tất!"
            STUDIO_JOBS[job_id]["result"] = {
                "download_url": f"/outputs/{os.path.basename(output_path)}?t={int(time.time()*1000)}",
                "filename": os.path.basename(output_path),
                "width": out_info.get("width"),
                "height": out_info.get("height"),
                "fps": 60 if req.do_60fps else round(out_info.get("fps", 30)),
                "duration": round(out_info.get("duration", 0), 1)
            }
        except Exception as e:
            STUDIO_JOBS[job_id]["status"] = "failed"
            raw_err = str(e)
            if "WinError 32" in raw_err or "used by another process" in raw_err:
                clean_msg = "Hệ thống đang giải phóng bộ nhớ tệp tạm. Vui lòng bấm thử lại!"
            else:
                clean_msg = sanitize_downloader_error(raw_err)
            STUDIO_JOBS[job_id]["error"] = clean_msg

    threading.Thread(target=run_video_job, daemon=True).start()
    return {"success": True, "job_id": job_id}

@app.get("/api/studio/job-status/{job_id}")
async def api_studio_job_status(job_id: str):
    job = STUDIO_JOBS.get(job_id)
    if not job:
        return {"status": "not_found", "error": "Không tìm thấy tác vụ."}
    return job

class AutoDetectRequest(BaseModel):
    file_id: str
    preset_type: str = "gemini"

@app.post("/api/studio/auto-detect")
async def api_studio_auto_detect(req: AutoDetectRequest):
    file_path = get_studio_upload_path(req.file_id)
    if not file_path or not os.path.exists(file_path):
        return {"success": False, "error": "Không tìm thấy tệp đã tải lên."}

    try:
        is_video = file_path.lower().endswith(('.mp4', '.mov', '.avi', '.mkv', '.webm', '.m4v'))
        probe_img = None
        if is_video:
            thumb_path = os.path.join(TEMP_DIR, f"{req.file_id}_thumb.jpg")
            if os.path.exists(thumb_path):
                probe_img = cv2_imread_unicode(thumb_path)
            if probe_img is None:
                cap = cv2.VideoCapture(file_path)
                ret, probe_img = cap.read()
                cap.release()
            if probe_img is None:
                # Trích xuất khung hình cứu nguy bằng ffmpeg
                try:
                    cmd_thumb = ['ffmpeg', '-y', '-ss', '00:00:00.2', '-i', file_path, '-vframes', '1', '-q:v', '2', thumb_path]
                    subprocess.run(cmd_thumb, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=5)
                    if os.path.exists(thumb_path):
                        probe_img = cv2_imread_unicode(thumb_path)
                except Exception:
                    pass
        else:
            probe_img = cv2_imread_unicode(file_path)
            if probe_img is None:
                try:
                    from PIL import Image
                    with Image.open(file_path) as pil_img:
                        probe_img = cv2.cvtColor(np.array(pil_img.convert("RGB")), cv2.COLOR_RGB2BGR)
                except Exception:
                    pass

        if probe_img is None:
            return {"success": False, "error": "Không thể trích xuất khung hình."}

        h_probe, w_probe = probe_img.shape[:2]
        if w_probe > h_probe * 1.15:
            default_x, default_y = 95.8, 94.7
        elif h_probe > w_probe * 1.15:
            default_x, default_y = 83.0, 90.8
        else:
            default_x, default_y = 92.0, 92.0

        det = detect_watermark_auto(probe_img, req.preset_type)
        return {
            "success": True,
            "detected": det.get("detected", False),
            "pos_x": det.get("pos_x", default_x),
            "pos_y": det.get("pos_y", default_y),
            "size_px": det.get("size_px", max(24, int(min(w_probe, h_probe) * 0.045)))
        }
    except Exception as e:
        return {"success": False, "error": f"Lỗi định vị watermark: {str(e)}"}

class BoxDetectRequest(BaseModel):
    file_id: str
    x: float
    y: float
    width: float
    height: float

@app.post("/api/studio/detect-in-box")
async def api_studio_detect_in_box(req: BoxDetectRequest):
    """
    Nhận diện watermark tự động bên trong ô chữ nhật nét đứt người dùng kéo thả.
    Trả về mask nhị phân Base64 PNG để vẽ trực tiếp màu đỏ lên canvas cho người dùng kiểm tra.
    """
    file_path = get_studio_upload_path(req.file_id)
    if not file_path or not os.path.exists(file_path):
        return {"success": False, "error": "Không tìm thấy tệp đã tải lên."}

    try:
        is_video = file_path.lower().endswith(('.mp4', '.mov', '.avi', '.mkv', '.webm', '.m4v'))
        probe_img = None
        if is_video:
            thumb_path = os.path.join(TEMP_DIR, f"{req.file_id}_thumb.jpg")
            if os.path.exists(thumb_path):
                probe_img = cv2_imread_unicode(thumb_path)
            if probe_img is None:
                cap = cv2.VideoCapture(file_path)
                ret, probe_img = cap.read()
                cap.release()
            if probe_img is None:
                # Trích xuất khung hình cứu nguy bằng ffmpeg
                try:
                    cmd_thumb = ['ffmpeg', '-y', '-ss', '00:00:00.2', '-i', file_path, '-vframes', '1', '-q:v', '2', thumb_path]
                    subprocess.run(cmd_thumb, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=5)
                    if os.path.exists(thumb_path):
                        probe_img = cv2_imread_unicode(thumb_path)
                except Exception:
                    pass
        else:
            probe_img = cv2_imread_unicode(file_path)
            if probe_img is None:
                try:
                    from PIL import Image
                    with Image.open(file_path) as pil_img:
                        probe_img = cv2.cvtColor(np.array(pil_img.convert("RGB")), cv2.COLOR_RGB2BGR)
                except Exception:
                    pass

        if probe_img is None:
            return {"success": False, "error": "Không thể nạp hình ảnh."}

        # Nhận diện watermark trong vùng ô chữ nhật
        detected_mask = detect_watermark_in_box(probe_img, req.x, req.y, req.width, req.height)
        
        # Mã hóa mask sang Base64 PNG
        import base64
        _, buf = cv2.imencode(".png", detected_mask)
        mask_b64 = "data:image/png;base64," + base64.b64encode(buf).decode("utf-8")
        
        return {
            "success": True,
            "mask_base64": mask_b64,
            "non_zero": int(np.count_nonzero(detected_mask))
        }
    except Exception as e:
        return {"success": False, "error": f"Lỗi quét watermark trong ô chọn: {str(e)}"}

@app.post("/api/studio/process-image")
async def api_studio_process_image(req: ImageProcessRequest):
    file_path = get_studio_upload_path(req.file_id)
    if not file_path or not os.path.exists(file_path):
        return {"success": False, "error": "Không tìm thấy ảnh đã tải lên."}

    try:
        img_bgr = cv2_imread_unicode(file_path)
        if img_bgr is None:
            return {"success": False, "error": "Không thể đọc tệp ảnh."}
        h, w = img_bgr.shape[:2]

        if req.custom_mask_base64 and len(req.custom_mask_base64.strip()) > 50:
            mask = decode_base64_mask(req.custom_mask_base64, w, h)
        else:
            return {"success": False, "error": "Vui lòng dùng cọ tô kín vùng watermark/logo cần xóa trước khi bắt đầu!"}
        method_code = "lama"

        result_bgr = inpaint_image(img_bgr, mask, method=method_code)

        if req.do_upscale_4k:
            result_bgr = upscaler.upscale_to_4k(result_bgr, target_4k=True)
            h, w = result_bgr.shape[:2]

        run_id = uuid.uuid4().hex[:8]
        out_name = f"clean_{req.file_id}_{run_id}.png"
        out_path = os.path.join(OUTPUT_DIR, out_name)
        cv2_imwrite_unicode(out_path, result_bgr)
        clean_image_metadata(out_path, out_path)

        timestamp = int(time.time() * 1000)
        return {
            "success": True,
            "output_url": f"/outputs/{out_name}?t={timestamp}",
            "filename": out_name,
            "width": w,
            "height": h,
            "upscaled": req.do_upscale_4k
        }
    except Exception as e:
        return {"success": False, "error": f"Lỗi xử lý ảnh: {str(e)}"}

# 3. Serve root / as React Landing Page
@app.get("/")
async def serve_index():
    index_file = os.path.join(DIST_DIR, "index.html")
    return FileResponse(index_file)

# 4. Serve SVG & static assets in root
@app.get("/favicon.svg")
async def serve_favicon():
    fav = os.path.join(DIST_DIR, "favicon.svg")
    if os.path.exists(fav):
        return FileResponse(fav)
    return FileResponse(os.path.join(DIST_DIR, "index.html"))

@app.get("/icons.svg")
async def serve_icons():
    icons = os.path.join(DIST_DIR, "icons.svg")
    if os.path.exists(icons):
        return FileResponse(icons)
    return FileResponse(os.path.join(DIST_DIR, "index.html"))

# 5. Fallback for SPA routing
@app.get("/{full_path:path}")
async def serve_spa(full_path: str):
    file_path = os.path.join(DIST_DIR, full_path)
    if os.path.isfile(file_path):
        return FileResponse(file_path)
    return FileResponse(os.path.join(DIST_DIR, "index.html"))

if __name__ == "__main__":
    print("\n========================================================")
    print("🚀 ClearMedia.AI - Unified Single Address Server Started")
    print("📍 Local PC:       http://127.0.0.1:7860/")
    print("📱 Điện Thoại (Wi-Fi LAN): http://192.168.1.122:7860/")
    print("   • Landing Page & Giới Thiệu: http://192.168.1.122:7860/")
    print("   • Studio AI Xử Lý Trực Tiếp: http://192.168.1.122:7860/#studio")
    print("========================================================\n")
    uvicorn.run(app, host="0.0.0.0", port=7860)
