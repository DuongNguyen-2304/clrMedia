import os
import cv2
import numpy as np

def get_anti_synthid_video_filter(fps_60: bool = False) -> str:
    """
    Tạo chuỗi bộ lọc FFmpeg đa tầng chuyên dụng để phá vỡ thủy vân số ẩn (Steganography / Google SynthID):
    1. Phase-Shift & Lanczos Resampling: Cắt 2px mép và tái tạo lại bằng Lanczos4 làm lệch pha ma trận đối chiếu.
    2. Dynamic Range & LSB Dither: Vi điều chỉnh độ tương phản (+0.8%) và độ sáng làm lệch các bit LSB.
    3. Cinematic Micro-Grain Injection: Bổ sung lớp vi hạt điện ảnh ngẫu nhiên theo thời gian làm gãy tương quan thống kê.
    4. Fine-Texture Unsharp: Tái tạo độ sắc nét cho sợi tóc, chi tiết da, vách đất, giữ trọn 100% độ nét.
    """
    filters = []
    if fps_60:
        filters.append("fps=fps=60:round=near")
        
    # 1. Phá lệch pha không gian vi mô & bảo toàn chính xác 100% độ phân giải gốc (iw+4, ih+4)
    filters.append("crop=w=iw-4:h=ih-4:x=2:y=2")
    filters.append("scale=w=iw+4:h=ih+4:flags=lanczos")
    
    # 2. Vi điều chỉnh dải màu & tương phản
    filters.append("eq=contrast=1.008:brightness=0.002:saturation=1.008")
    
    # 3. Thêm lớp vi hạt điện ảnh siêu mịn (0.5% - 1.0%)
    filters.append("noise=c1s=3:c0f=u:allf=t")
    
    # 4. Bảo toàn độ sắc nét chi tiết
    filters.append("unsharp=3:3:0.6:3:3:0.0")
    
    return ",".join(filters)

def disrupt_image_steganography(img_bgr: np.ndarray) -> np.ndarray:
    """
    Phá vỡ thủy vân số ẩn SynthID / C2PA trên file ảnh mà mắt người hoàn toàn không nhận thấy:
    - Micro-Phase Resampling (Lanczos4)
    - Vi hạt nhiễu Gaussian siêu mịn
    - Khôi phục độ sắc nét vi mô
    """
    if img_bgr is None:
        return img_bgr

    h, w = img_bgr.shape[:2]
    if h < 20 or w < 20:
        return img_bgr

    # 1. Cắt viền 2px và nội suy Lanczos4 đưa về kích thước gốc (Lệch pha ma trận)
    cropped = img_bgr[2:h-2, 2:w-2]
    rescaled = cv2.resize(cropped, (w, h), interpolation=cv2.INTER_LANCZOS4)

    # 2. Tinh chỉnh màu sắc vi mô (+0.8% tương phản)
    float_img = rescaled.astype(np.float32) * 1.008 + 0.5
    
    # 3. Tiêm vi hạt ngẫu nhiên (imperceptible Gaussian noise std 1.0)
    noise = np.random.normal(0, 1.0, float_img.shape).astype(np.float32)
    disrupted = np.clip(float_img + noise, 0, 255).astype(np.uint8)

    # 4. Tăng cường độ sắc nét vi mô (Unsharp mask)
    gaussian = cv2.GaussianBlur(disrupted, (0, 0), 1.5)
    sharpened = cv2.addWeighted(disrupted, 1.2, gaussian, -0.2, 0)

    return sharpened
