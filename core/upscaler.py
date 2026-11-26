import os
import cv2
import torch
import numpy as np

def calculate_aspect_dims(w: int, h: int, target_4k: bool = True):
    """
    Tính toán kích thước chính xác giữ nguyên 100% tỷ lệ khung hình (Aspect Ratio),
    hỗ trợ cả video ngang (Landscape 16:9), dọc (Portrait 9:16 - TikTok/Shorts) và vuông (1:1).
    Đảm bảo kích thước luôn là số chẵn cho các bộ giải mã video (H.264/FFmpeg).
    """
    if not target_4k:
        return (w // 2) * 2, (h // 2) * 2

    aspect = w / h
    if aspect >= 1.0:
        # Video hoặc ảnh ngang (Landscape) hoặc vuông: 4K ngang chuẩn 3840x2160
        if aspect >= (3840 / 2160):
            new_w = 3840
            new_h = int(round(3840 / aspect))
        else:
            new_h = 2160
            new_w = int(round(2160 * aspect))
    else:
        # Video hoặc ảnh dọc (Portrait / Shorts / Reels): 4K dọc chuẩn 2160x3840
        if (h / w) >= (3840 / 2160):
            new_h = 3840
            new_w = int(round(3840 * aspect))
        else:
            new_w = 2160
            new_h = int(round(2160 / aspect))

    # Bắt buộc là số chẵn cho video encoder
    new_w = (new_w // 2) * 2
    new_h = (new_h // 2) * 2
    return new_w, new_h

class Upscaler4K:
    def __init__(self, use_gpu: bool = True):
        self.device = "cuda" if use_gpu and torch.cuda.is_available() else "cpu"
        self.model = None
        self._init_model()

    def _init_model(self):
        """Khởi tạo mô hình Real-ESRGAN nếu thư viện có sẵn."""
        try:
            from basicsr.archs.rrdbnet_arch import RRDBNet
            from realesrgan import RealESRGANer
            
            # RRDBNet cấu trúc x4plus
            model = RRDBNet(num_in_ch=3, num_out_ch=3, num_feat=64, num_block=23, num_grow_ch=32, scale=4)
            model_url = "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.1.0/RealESRGAN_x4plus.pth"
            
            self.model = RealESRGANer(
                scale=4,
                model_path=model_url,
                model=model,
                tile=400,     # Chia tile để tránh tràn VRAM trên GPU 6GB
                tile_pad=10,
                pre_pad=0,
                half=True if self.device == "cuda" else False,
                device=self.device
            )
            print(f"[Upscaler4K] Khoi tao Real-ESRGAN thanh cong tren thiet bi: {self.device}")
        except Exception as e:
            print(f"[Upscaler4K] Real-ESRGAN chua san sang hoac gap loi ({e}). Su dung Lanczos4 High-Precision fallback.")
            self.model = None

    def upscale_to_4k(self, img_bgr: np.ndarray, target_4k: bool = True, target_dims: tuple = None) -> np.ndarray:
        """
        Nâng cấp độ phân giải và bảo toàn tuyệt đối tỷ lệ gốc (không bị bóp méo hình dạng).
        """
        h_orig, w_orig = img_bgr.shape[:2]

        if target_dims is not None:
            new_w, new_h = target_dims
        else:
            new_w, new_h = calculate_aspect_dims(w_orig, h_orig, target_4k=target_4k)

        # Nếu kích thước mục tiêu bằng kích thước gốc
        if (new_w, new_h) == (w_orig, h_orig):
            return img_bgr

        if self.model is not None:
            try:
                upscaled, _ = self.model.enhance(img_bgr, outscale=4)
            except Exception as err:
                print(f"[Upscaler4K] Error during enhance: {err}. Chuyen ve Lanczos4.")
                upscaled = cv2.resize(img_bgr, (new_w, new_h), interpolation=cv2.INTER_LANCZOS4)
                return upscaled
        else:
            upscaled = cv2.resize(img_bgr, (new_w, new_h), interpolation=cv2.INTER_LANCZOS4)
            return upscaled

        # Điều chỉnh về kích thước chuẩn đã tính toán
        if (upscaled.shape[1], upscaled.shape[0]) != (new_w, new_h):
            upscaled = cv2.resize(upscaled, (new_w, new_h), interpolation=cv2.INTER_LANCZOS4)

        return upscaled
