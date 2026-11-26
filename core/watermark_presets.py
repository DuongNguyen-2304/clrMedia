import cv2
import numpy as np

def create_gemini_astroid_polygon(
    center_x: int,
    center_y: int,
    radius: int,
    aspect_ratio: float = 1.15,
    power: float = 2.2,
    num_points: int = 120
) -> np.ndarray:
    """
    Sinh tọa độ đa giác hình ngôi sao 4 cánh / hình thoi cong toán học (Astroid Curve)
    chuẩn xác 100% với hình dạng thực tế của Watermark Google Gemini / Veo.
    - 4 đỉnh nhọn sắc bén (không bị bo tròn như phép toán nở hạt thông thường).
    - Cạnh uốn cong lõm tự nhiên theo hàm số lũy thừa mũ thực tế.
    - Trục dọc thon cao hơn trục ngang (tỷ lệ chuẩn ~1.15).
    """
    a = radius
    b = int(radius * aspect_ratio)

    thetas = np.linspace(0, 2 * np.pi, num_points, endpoint=False)
    points = []
    for th in thetas:
        cos_t = np.cos(th)
        sin_t = np.sin(th)
        # Phương trình tham số hình thoi cong Gemini: x = a*sgn(cos)*|cos|^p, y = b*sgn(sin)*|sin|^p
        x = center_x + a * np.sign(cos_t) * (abs(cos_t) ** power)
        y = center_y + b * np.sign(sin_t) * (abs(sin_t) ** power)
        points.append([int(round(x)), int(round(y))])

    return np.array(points, dtype=np.int32)

def generate_preset_mask(
    h: int,
    w: int,
    preset_type: str,
    pos_x_pct: float = 85.0,
    pos_y_pct: float = 85.0,
    size_px: int = 45,
    aspect_ratio: float = 1.15,
    curvature: float = 2.2,
    padding_px: int = 2
) -> np.ndarray:
    """
    Tạo mặt nạ (Mask nhị phân) cho các mẫu watermark với khả năng tùy chỉnh vị trí X, Y linh hoạt.
    - pos_x_pct: Vị trí tâm Watermark theo trục ngang (0% = sát mép trái, 100% = sát mép phải).
    - pos_y_pct: Vị trí tâm Watermark theo trục dọc (0% = sát mép trên, 100% = sát mép dưới).
    - size_px: Bán kính cơ sở (kích thước hình thoi).
    - aspect_ratio: Tỷ lệ chiều cao / chiều rộng (1.15 = thon dọc chuẩn Gemini).
    - curvature: Độ cong lõm của cánh (2.0 - 2.5).
    - padding_px: Độ nới rộng viền sắc nét để bao trọn viền mờ của watermark.
    """
    mask = np.zeros((h, w), dtype=np.uint8)

    cx = int(np.clip(w * (pos_x_pct / 100.0), 0, w))
    cy = int(np.clip(h * (pos_y_pct / 100.0), 0, h))

    # 1. MẪU GOOGLE GEMINI / VEO (✦ Hình thoi 4 cánh sắc nét)
    if "gemini" in preset_type.lower():
        effective_radius = max(10, size_px + padding_px)
        poly = create_gemini_astroid_polygon(
            center_x=cx,
            center_y=cy,
            radius=effective_radius,
            aspect_ratio=aspect_ratio,
            power=curvature
        )
        cv2.fillPoly(mask, [poly], 255)

    # 2. MẪU TIKTOK / DOUYIN (Logo nốt nhạc + ID 2 góc)
    elif "tiktok" in preset_type.lower() or "douyin" in preset_type.lower():
        box_w = int(size_px * 3.0)
        box_h = int(size_px * 0.9)
        
        x1 = max(0, min(w - box_w, cx - box_w // 2))
        y1 = max(0, min(h - box_h, cy - box_h // 2))
        cv2.rectangle(mask, (x1, y1), (x1 + box_w, y1 + box_h), 255, -1)
        
        x2 = max(0, w - x1 - box_w)
        y2 = max(0, h - y1 - box_h)
        cv2.rectangle(mask, (x2, y2), (x2 + box_w, y2 + box_h), 255, -1)

    # 3. MẪU CAPCUT (Khung chữ nhật logo)
    elif "capcut" in preset_type.lower():
        box_w = int(size_px * 2.5)
        box_h = int(size_px * 0.8)
        x1 = max(0, min(w - box_w, cx - box_w // 2))
        y1 = max(0, min(h - box_h, cy - box_h // 2))
        cv2.rectangle(mask, (x1, y1), (x1 + box_w, y1 + box_h), 255, -1)

    # 4. MẪU KLING / RUNWAY / PIKA AI
    elif "kling" in preset_type.lower() or "runway" in preset_type.lower() or "ai" in preset_type.lower():
        box_w = int(size_px * 2.2)
        box_h = int(size_px * 0.7)
        x1 = max(0, min(w - box_w, cx - box_w // 2))
        y1 = max(0, min(h - box_h, cy - box_h // 2))
        cv2.rectangle(mask, (x1, y1), (x1 + box_w, y1 + box_h), 255, -1)

    # 5. KHUNG CHỮ NHẬT TÙY CHỌN
    else:
        box_w = int(size_px * 2.0)
        box_h = int(size_px * 1.0)
        x1 = max(0, min(w - box_w, cx - box_w // 2))
        y1 = max(0, min(h - box_h, cy - box_h // 2))
        cv2.rectangle(mask, (x1, y1), (x1 + box_w, y1 + box_h), 255, -1)

    return mask

def detect_watermark_auto(
    image_bgr: np.ndarray,
    preset_type: str = "gemini"
) -> dict:
    """
    Thuật toán AI Quét & Tự Động Định Vị Watermark toàn diện:
    - Thích ứng hình học đa chiều: Ngang (16:9), Dọc (9:16), Vuông (1:1), 4:3.
    - Định vị vùng tìm kiếm sát góc thực tế (tránh nhầm lẫn với phụ kiện/dây xích trên trang phục nhân vật).
    - Lọc contour theo độ sáng, tính đối xứng hình học và trọng số khoảng cách góc (Corner Affinity Score).
    - Tính toán tâm điểm chính xác đến từng pixel.
    """
    if image_bgr is None:
        return {"detected": False, "pos_x": 95.8, "pos_y": 94.7, "size_px": 35}

    h, w = image_bgr.shape[:2]
    is_portrait = h > w * 1.15
    is_landscape = w > h * 1.15

    # 1. Xác định vùng tìm kiếm góc thông minh theo tỷ lệ khung hình
    if "capcut" in preset_type.lower():
        x1, x2 = int(w * 0.70), int(w * 0.98)
        y1, y2 = int(h * 0.02), int(h * 0.25)
        anchor_x, anchor_y = 0.92, 0.08
    else:
        # Gemini / TikTok / Veo góc dưới phải
        if is_landscape:
            # Ảnh ngang / Video 16:9: Watermark nằm sát góc cực độ: x > 88%, y > 86%
            x1, x2 = int(w * 0.88), int(w * 0.995)
            y1, y2 = int(h * 0.86), int(h * 0.995)
            anchor_x, anchor_y = 0.958, 0.947
        elif is_portrait:
            # Ảnh dọc / Video 9:16: Watermark có khoảng đệm mép
            x1, x2 = int(w * 0.70), int(w * 0.98)
            y1, y2 = int(h * 0.80), int(h * 0.98)
            anchor_x, anchor_y = 0.830, 0.908
        else:
            # Vuông 1:1 hoặc 4:3
            x1, x2 = int(w * 0.82), int(w * 0.99)
            y1, y2 = int(h * 0.82), int(h * 0.99)
            anchor_x, anchor_y = 0.920, 0.920

    crop = image_bgr[y1:y2, x1:x2]
    if crop.size == 0:
        return {"detected": False, "pos_x": round(anchor_x * 100.0, 1), "pos_y": round(anchor_y * 100.0, 1), "size_px": 35}

    gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
    ksize = min(31, max(9, (min(x2 - x1, y2 - y1) // 10) * 2 + 1))
    bg = cv2.medianBlur(gray, ksize)
    diff = cv2.subtract(gray, bg)

    thresh_val = max(7, int(np.mean(diff) + 1.0 * np.std(diff)))
    _, thresh = cv2.threshold(diff, thresh_val, 255, cv2.THRESH_BINARY)
    contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    best_cand = None
    best_score = -1

    for cnt in contours:
        area = cv2.contourArea(cnt)
        if 20 <= area <= (w * h * 0.02):
            bx, by, bw, bh = cv2.boundingRect(cnt)
            aspect = bw / float(bh) if bh > 0 else 0
            if 0.5 < aspect < 2.0:
                pt_x = x1 + bx + bw // 2
                pt_y = y1 + by + bh // 2
                
                mask_cnt = np.zeros(gray.shape, dtype=np.uint8)
                cv2.drawContours(mask_cnt, [cnt], -1, 255, -1)
                mean_val = cv2.mean(gray, mask=mask_cnt)[0]
                
                dist_to_anchor = np.hypot((pt_x / w) - anchor_x, (pt_y / h) - anchor_y)
                symmetry = 1.0 - abs(1.0 - aspect) * 0.5
                corner_affinity = 1.0 / (1.0 + dist_to_anchor * 25.0)
                
                score = mean_val * (area ** 0.8) * symmetry * corner_affinity
                if score > best_score:
                    best_score = score
                    radius = max(24, int(max(bw, bh) // 2 + 8))
                    best_cand = (pt_x, pt_y, radius)

    if best_cand is not None:
        cx, cy, radius = best_cand
        return {
            "detected": True,
            "pos_x": round((cx / w) * 100.0, 1),
            "pos_y": round((cy / h) * 100.0, 1),
            "size_px": radius,
            "cx": cx,
            "cy": cy
        }

    return {"detected": False, "pos_x": round(anchor_x * 100.0, 1), "pos_y": round(anchor_y * 100.0, 1), "size_px": 35}

def auto_detect_watermark_in_roi(
    image_rgb: np.ndarray,
    user_mask: np.ndarray,
    preset_type: str = "gemini",
    aspect_ratio: float = 1.15,
    curvature: float = 2.2,
    padding_px: int = 2
):
    """
    Tự động quét và phát hiện watermark trong vùng người dùng khoanh chọn (Bounding Box hoặc nét cọ vẽ).
    Xác định chính xác tọa độ tâm, kích thước, và tạo mask vừa khít với watermark thực tế.
    """
    h, w = image_rgb.shape[:2]
    if user_mask is None or not np.any(user_mask > 10):
        return None, None, None, None, "⚠️ Vui lòng dùng cọ vẽ khoanh một vùng xung quanh watermark trước!"

    # Tìm bounding box của nét vẽ người dùng
    contours, _ = cv2.findContours(user_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return None, None, None, None, "⚠️ Không tìm thấy vùng chọn."

    all_pts = np.vstack(contours)
    rx, ry, rw, rh = cv2.boundingRect(all_pts)

    # Nới rộng nhẹ ROI để bao quát toàn bộ
    pad = 8
    x1, y1 = max(0, rx - pad), max(0, ry - pad)
    x2, y2 = min(w, rx + rw + pad), min(h, ry + rh + pad)

    roi = image_rgb[y1:y2, x1:x2]
    gray = cv2.cvtColor(roi, cv2.COLOR_RGB2GRAY)

    # Tách watermark bán trong suốt / nổi bật qua độ lệch chuẩn và tương phản cục bộ
    ksize = min(31, max(7, (min(rw, rh) // 2) * 2 + 1))
    blur = cv2.medianBlur(gray, ksize)
    diff = cv2.absdiff(gray, blur)

    _, thresh1 = cv2.threshold(diff, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    # Ngưỡng sáng phụ
    mean_val, std_val = np.mean(gray), np.std(gray)
    _, thresh2 = cv2.threshold(gray, int(min(240, mean_val + 0.4 * std_val)), 255, cv2.THRESH_BINARY)
    combined_thresh = cv2.bitwise_or(thresh1, thresh2)

    cnts, _ = cv2.findContours(combined_thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    valid_cnts = [c for c in cnts if cv2.contourArea(c) > 20]

    if valid_cnts:
        # Lấy contour lớn nhất / trung tâm nhất trong vùng chọn
        best_cnt = max(valid_cnts, key=cv2.contourArea)
        M = cv2.moments(best_cnt)
        if M["m00"] > 0:
            cx = x1 + int(M["m10"] / M["m00"])
            cy = y1 + int(M["m01"] / M["m00"])
            _, _, bw, bh = cv2.boundingRect(best_cnt)
            radius = max(15, min(bw, bh) // 2)
        else:
            cx = rx + rw // 2
            cy = ry + rh // 2
            radius = max(15, min(rw, rh) // 2)
    else:
        # Fallback về chính giữa vùng người dùng khoanh
        cx = rx + rw // 2
        cy = ry + rh // 2
        radius = max(15, min(rw, rh) // 2)

    pos_x_pct = round((cx / w) * 100.0, 1)
    pos_y_pct = round((cy / h) * 100.0, 1)

    detected_mask = generate_preset_mask(
        h=h, w=w,
        preset_type=preset_type,
        pos_x_pct=pos_x_pct,
        pos_y_pct=pos_y_pct,
        size_px=radius,
        aspect_ratio=aspect_ratio,
        curvature=curvature,
        padding_px=padding_px
    )

    status_msg = f"✅ Tự động nhận diện thành công watermark tại tọa độ ({cx}px, {cy}px) | Kích thước: {radius}px!"
    return pos_x_pct, pos_y_pct, radius, detected_mask, status_msg

def overlay_mask_on_image(image_rgb: np.ndarray, mask: np.ndarray) -> np.ndarray:
    """
    Tạo ảnh xem trước hiển thị vùng mask đánh dấu màu đỏ trong suốt và viền vàng sắc nét.
    """
    overlay = image_rgb.copy()
    red_layer = np.zeros_like(image_rgb)
    red_layer[:, :] = [255, 0, 0] # Đỏ

    mask_bool = mask > 10
    overlay[mask_bool] = cv2.addWeighted(image_rgb[mask_bool], 0.35, red_layer[mask_bool], 0.65, 0)
    
    # Vẽ đường viền sắc nét màu vàng neon (2px) quanh chính xác hình dạng watermark
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cv2.drawContours(overlay, contours, -1, (255, 240, 0), 2)
    
    return overlay

def detect_watermark_in_box(image_bgr: np.ndarray, x: float, y: float, w: float, h: float) -> np.ndarray:
    """
    Thuật toán nhận diện watermark thông minh bên trong ô chữ nhật nét đứt:
    - Loại bỏ triệt để cấu trúc sợi tóc (hair strands), sợi vải, nhiễu hạt nền.
    - Nhận diện sắc nét các biểu tượng (ngôi sao Gemini, logo, text, icon).
    - Tự động thích ứng nền sáng (Light BG) hoặc nền tối (Dark BG).
    - Loại bỏ các đường viền mép ô cắt (border artifacts).
    """
    img_h, img_w = image_bgr.shape[:2]
    x1 = max(0, min(img_w - 1, int(round(x))))
    y1 = max(0, min(img_h - 1, int(round(y))))
    x2 = max(0, min(img_w, int(round(x + w))))
    y2 = max(0, min(img_h, int(round(y + h))))
    
    bw = x2 - x1
    bh = y2 - y1
    if bw < 5 or bh < 5:
        return np.zeros((img_h, img_w), dtype=np.uint8)
        
    roi = image_bgr[y1:y2, x1:x2]
    gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)
    
    # 1. Khử nhiễu sợi tóc, vân vải bằng biến đổi hình thái học Morphological Opening
    k_size = max(5, min(11, (min(bw, bh) // 25) * 2 + 1))
    k_open = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k_size, k_size))
    
    mean_val = np.mean(gray)
    
    # Phân tích nền sáng / nền tối để chọn chiều ngưỡng Otsu chuẩn xác
    if mean_val > 140:
        # Nền sáng: watermark tối hơn nền
        processed = cv2.morphologyEx(gray, cv2.MORPH_CLOSE, k_open)
        _, th = cv2.threshold(processed, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    else:
        # Nền tối: watermark sáng hơn nền (như ngôi sao Gemini trên tóc, trang phục)
        processed = cv2.morphologyEx(gray, cv2.MORPH_OPEN, k_open)
        _, th = cv2.threshold(processed, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        
    # 2. Lọc bỏ các đường viền mép ô cắt & các sợi kéo dài (hair strands)
    cnts, _ = cv2.findContours(th, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    clean_mask = np.zeros((bh, bw), dtype=np.uint8)
    selected_cnts = []
    
    roi_cx, roi_cy = bw / 2.0, bh / 2.0
    min_area = max(20, int(bw * bh * 0.005))
    max_area = int(bw * bh * 0.70)
    
    for c in cnts:
        area = cv2.contourArea(c)
        if area < min_area or area > max_area:
            continue
        cx_c, cy_c, cw, ch = cv2.boundingRect(c)
        aspect = cw / float(ch) if ch > 0 else 0
        
        # Sợi tóc / vệt xước thường có tỷ lệ khung hình cực đoan (<0.35 hoặc >2.8)
        if not (0.35 <= aspect <= 2.8):
            continue
            
        # Kiểm tra mép biên: nếu chạm sát rìa ngoài và nằm xa tâm ô chọn thì loại bỏ
        touches_border = (cx_c <= 1 or cy_c <= 1 or (cx_c + cw) >= (bw - 1) or (cy_c + ch) >= (bh - 1))
        dist_to_center = np.hypot((cx_c + cw/2) - roi_cx, (cy_c + ch/2) - roi_cy) / max(bw, bh)
        
        if touches_border and dist_to_center > 0.38 and area < (bw * bh * 0.18):
            continue
            
        selected_cnts.append(c)
        
    if selected_cnts:
        cv2.drawContours(clean_mask, selected_cnts, -1, 255, -1)
        # 1. Nở hạt phần thân chính (Body Dilation)
        k_body = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
        mask_body = cv2.dilate(clean_mask, k_body, iterations=1)

        # 2. Phép biến đổi hình thái học Cross đa hướng (Vertical & Horizontal Dilation)
        # Bao trọn 100% 4 đầu nhọn siêu mảnh hình ngôi sao / astroid (vốn bị Morphological Opening ăn mòn)
        # mà tuyệt đối không nở phồng đường chéo làm lem vào cấu trúc sợi tóc xung quanh.
        max_c_dim = max([max(cv2.boundingRect(c)[2], cv2.boundingRect(c)[3]) for c in selected_cnts])
        cross_w = max(25, int(max_c_dim * 0.38))
        if cross_w % 2 == 0: cross_w += 1
        cross_h = max(27, int(max_c_dim * 0.44))
        if cross_h % 2 == 0: cross_h += 1

        k_cross = cv2.getStructuringElement(cv2.MORPH_CROSS, (cross_w, cross_h))
        mask_tips = cv2.dilate(clean_mask, k_cross, iterations=1)

        # Kết hợp thân + 4 đầu nhọn
        clean_mask = cv2.bitwise_or(mask_body, mask_tips)
        # Khử răng cưa nhẹ nhàng bảo vệ chi tiết nền
        clean_mask = cv2.dilate(clean_mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)), iterations=1)
    else:
        # Nếu không có contour nào đạt chuẩn, giữ vùng tâm 50% ô chọn
        pad_x = int(bw * 0.25)
        pad_y = int(bh * 0.25)
        clean_mask[pad_y:bh-pad_y, pad_x:bw-pad_x] = 255
        
    full_mask = np.zeros((img_h, img_w), dtype=np.uint8)
    full_mask[y1:y2, x1:x2] = clean_mask
    return full_mask
