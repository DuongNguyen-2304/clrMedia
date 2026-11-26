import cv2
import numpy as np
import torch
import os

_LAMA_MODEL = None

def get_lama_model():
    """Tải và khởi tạo mô hình AI LaMA từ repo WatermarkRemover-AI (SOTA Deep Learning Inpainting)."""
    global _LAMA_MODEL
    if _LAMA_MODEL is None:
        try:
            from core.lama_inpaint.runtime import LamaInpaint
            device = "cuda" if torch.cuda.is_available() else "cpu"
            print(f"[AI Inpaint] Khoi tao mo hinh LaMA (WatermarkRemover-AI) tren {device}...")
            _LAMA_MODEL = LamaInpaint(device)
            print("[AI Inpaint] Mo hinh LaMA da san sang!")
        except Exception as e:
            print(f"[AI Inpaint] Khong the khoi tao LaMA ({e}), dung fallback Navier-Stokes.")
            _LAMA_MODEL = False
    return _LAMA_MODEL if _LAMA_MODEL is not False else None

def inpaint_image(
    image_bgr: np.ndarray,
    mask: np.ndarray,
    dilation_radius: int = 2,
    method: str = "lama",
    disrupt_synthid: bool = True
) -> np.ndarray:
    """
    Xóa watermark chất lượng cao bằng mô hình AI LaMA (WatermarkRemover-AI):
    - Sử dụng mạng nơ-ron sâu LaMA (Large Mask Inpainting) tái tạo hoàn hảo vân gỗ, sợi vải, chi tiết nền.
    - Tự động fallback sang Navier-Stokes nếu xảy ra lỗi phần cứng.
    - disrupt_synthid=True: Tự động kết hợp bộ lọc phá vỡ dấu ấn ẩn SynthID / Steganography.
    """
    if mask is None or not np.any(mask > 0):
        res = image_bgr.copy()
        if disrupt_synthid:
            from core.steganography_disruptor import disrupt_image_steganography
            res = disrupt_image_steganography(res)
        return res

    h, w = image_bgr.shape[:2]
    if len(mask.shape) == 3:
        mask_gray = cv2.cvtColor(mask, cv2.COLOR_BGR2GRAY)
    else:
        mask_gray = mask

    if mask_gray.shape != (h, w):
        mask_gray = cv2.resize(mask_gray, (w, h), interpolation=cv2.INTER_NEAREST)

    # Đảm bảo mask nhị phân 0 hoặc 255
    _, mask_binary = cv2.threshold(mask_gray, 10, 255, cv2.THRESH_BINARY)
    if dilation_radius > 0:
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (dilation_radius * 2 + 1, dilation_radius * 2 + 1))
        mask_binary = cv2.dilate(mask_binary, kernel, iterations=1)

    result_bgr = None
    # 1. Inpaint bằng AI LaMA từ WatermarkRemover-AI
    lama = get_lama_model()
    if lama is not None:
        try:
            image_rgb = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2RGB)
            result_bgr = lama(image_rgb, mask_binary)
        except Exception as e:
            print(f"[AI Inpaint] LaMA error: {e}, fallback sang Navier-Stokes")

    # 2. Fallback Navier-Stokes
    if result_bgr is None:
        result_bgr = cv2.inpaint(image_bgr, mask_binary, inpaintRadius=max(3, dilation_radius + 1), flags=cv2.INPAINT_NS)

    # 3. Tự động áp dụng bộ lọc phá vỡ dấu ấn ẩn SynthID
    if disrupt_synthid:
        from core.steganography_disruptor import disrupt_image_steganography
        result_bgr = disrupt_image_steganography(result_bgr)

    return result_bgr
