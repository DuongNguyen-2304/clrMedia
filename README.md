---
title: ClearMedia AI Studio
emoji: 🚀
colorFrom: indigo
colorTo: cyan
sdk: docker
app_port: 7860
pinned: false
---

# 🚀 ClearMedia.AI — Multi-Platform Media Downloader & AI Watermark Studio

Ứng dụng xử lý đa phương tiện tất-cả-trong-một (All-in-One) dành cho Content Creator, Designer & Video Editor:
* **Tải Video / Âm Thanh Đa Nền Tảng (24/7):** Hỗ trợ YouTube (Shorts/4K), TikTok & Douyin (không logo), Facebook, Instagram Reels, Twitter/X, Threads, Bilibili, SoundCloud (MP3 320kbps), Pinterest, Reddit, CapCut, Vimeo và hơn 1.800+ website khác.
* **Xóa Watermark AI (LaMA Neural Network):** Kéo vùng ô chữ nhật nét đứt tự động nhận diện logo (kể cả 4 đầu nhọn siêu mảnh), hỗ trợ zoom 100%–500%, Optical Flow chống rung video.
* **Làm Sạch Siêu Dữ Liệu (Metadata Wiper):** Tẩy sạch 100% EXIF, GPS, Encoder tags trên ảnh và video.

---

## 🛠️ Hướng Dẫn Cài Đặt & Chạy Trên Máy Cá Nhân (Windows / macOS / Linux)

### Yêu cầu hệ thống
* **Python 3.10+**
* **FFmpeg** (đã thêm vào biến môi trường `PATH`)
* **Node.js 18+** *(nếu muốn chỉnh sửa giao diện `landing-page`)*
* *(Khuyên dùng)* **NVIDIA GPU + CUDA** để tăng tốc xóa watermark video AI.

### Các bước chạy nhanh
```bash
# 1. Clone repository
git clone https://github.com/duongng885623-jpg/Download-and-remove-water-mark.git
cd Download-and-remove-water-mark

# 2. Cài đặt thư viện Python
pip install -r requirements.txt

# 3. Khởi động máy chủ (mặc định chạy trên cổng 7860)
python app.py
```

Sau khi khởi động, truy cập trên trình duyệt tại:
👉 **`http://127.0.0.1:7860`** (hoặc **`http://127.0.0.1:7860/#studio`**)

---

## ☁️ Triển Khai Cloud Miễn Phí (Hugging Face Spaces)
Dự án đã tích hợp sẵn `Dockerfile` chuẩn `app_port: 7860`:
1. Tạo một Space mới trên [Hugging Face Spaces](https://huggingface.co/spaces) với SDK là **Docker**.
2. Kết nối hoặc đẩy mã nguồn từ GitHub repo này lên Space.
3. Chức năng **Tải Video đa nền tảng** và **Xóa Watermark Ảnh** sẽ chạy online 24/7 hoàn toàn miễn phí!

---

## 📋 Tài Liệu Đặc Tả Kỹ Thuật
Chi tiết kiến trúc hệ thống và nhật ký phát triển xem tại [WEB_MASTER_SPECIFICATION.md](./WEB_MASTER_SPECIFICATION.md).
