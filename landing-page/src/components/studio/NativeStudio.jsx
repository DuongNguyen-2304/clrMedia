import React, { useState, useRef, useEffect } from 'react';
import {
  Film,
  Image as ImageIcon,
  Sparkles,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  RotateCw,
  Download,
  Zap,
  Play,
  ArrowRight,
  X,
  ShieldCheck,
  Cpu,
  Clock,
  Gauge,
  Paintbrush,
  RotateCcw
} from 'lucide-react';
import BrushCanvas from './BrushCanvas';

export default function NativeStudio({ initialVideoUrl, onBackToHome, externalStudioBaseUrl, externalGpuStatus, onCheckLocalGpu }) {
  const [studioTab, setStudioTab] = useState('video'); // 'video' | 'image'

  // Video State
  const [videoFile, setVideoFile] = useState(null);
  const [videoUploadedInfo, setVideoUploadedInfo] = useState(null);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [videoCustomMask, setVideoCustomMask] = useState(null);
  const [do60Fps, setDo60Fps] = useState(false);
  const [doUpscale4k, setDoUpscale4k] = useState(false);
  const [frameStride, setFrameStride] = useState(2); // 1: Từng frame, 2: Cách 1 frame (khuyên dùng), 3: Cách 2 frame

  const [isProcessingVideo, setIsProcessingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoStepText, setVideoStepText] = useState('');
  const [videoEtaText, setVideoEtaText] = useState('');
  const [videoSpeedFps, setVideoSpeedFps] = useState(0);
  const [videoFramesInfo, setVideoFramesInfo] = useState({ current: 0, total: 0 });
  const [videoResult, setVideoResult] = useState(null);
  const [videoError, setVideoError] = useState(null);

  // Image State
  const [imageFile, setImageFile] = useState(null);
  const [imageUploadedInfo, setImageUploadedInfo] = useState(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [imageCustomMask, setImageCustomMask] = useState(null);
  const [doImageUpscale4k, setDoImageUpscale4k] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [imageResult, setImageResult] = useState(null);
  const [imageError, setImageError] = useState(null);

  const [isVideoDragging, setIsVideoDragging] = useState(false);
  const [isImageDragging, setIsImageDragging] = useState(false);
  const [autoSwitchNotice, setAutoSwitchNotice] = useState(null);

  const videoInputRef = useRef(null);
  const imageInputRef = useRef(null);

  // Hybrid GPU Auto-Detect: Tự động kết nối GPU máy cá nhân (127.0.0.1:7860) nếu người dùng mở web từ Cloud 24/7
  const [studioBaseUrl, setStudioBaseUrl] = useState('');
  const [gpuStatus, setGpuStatus] = useState({ checked: false, isLocal: false, cuda: false, gpuName: '' });

  const toStudioUrl = (u) => (!u || u.startsWith('http') || u.startsWith('data:')) ? u : `${studioBaseUrl}${u}`;

  const checkLocalGpu = async () => {
    const isLocalHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1500);
      const target = isLocalHost ? '/api/health' : 'http://127.0.0.1:7860/api/health';
      const res = await fetch(target, { signal: controller.signal });
      clearTimeout(timer);
      const data = await res.json();
      if (data.status === 'ok') {
        setStudioBaseUrl(isLocalHost ? '' : 'http://127.0.0.1:7860');
        setGpuStatus({ checked: true, isLocal: true, cuda: data.cuda, gpuName: data.gpu_name || 'Local Engine' });
        return;
      }
    } catch (e) {
      // Local engine chưa chạy trên máy khách
    }
    setStudioBaseUrl('');
    setGpuStatus({ checked: true, isLocal: false, cuda: false, gpuName: 'Cloud Server' });
  };

  useEffect(() => {
    if (externalGpuStatus) {
      setStudioBaseUrl(externalStudioBaseUrl || '');
      setGpuStatus(externalGpuStatus);
    } else {
      checkLocalGpu();
    }
  }, [externalStudioBaseUrl, externalGpuStatus]);

  // Bộ xử lý thống nhất: Nhận diện và tải tệp (Hỗ trợ kéo thả cả Video và Hình Ảnh)
  const handleUploadFile = async (file) => {
    if (!file) return;

    const isImage = file.type.startsWith('image/') || /\.(png|jpe?g|webp|bmp|gif|tiff)$/i.test(file.name);
    const isVideo = file.type.startsWith('video/') || /\.(mp4|mov|avi|webm|mkv|m4v|flv|wmv)$/i.test(file.name);

    if (isImage) {
      setStudioTab('image');
      setAutoSwitchNotice(`Đã nhận diện hình ảnh "${file.name}" và chuyển sang chế độ Xử Lý Ảnh.`);
      setTimeout(() => setAutoSwitchNotice(null), 5000);

      setImageFile(file);
      setImageUploadedInfo(null);
      setImageCustomMask(null);
      setImageResult(null);
      setImageError(null);
      setIsUploadingImage(true);

      const formData = new FormData();
      formData.append('file', file);

      try {
        const res = await fetch(`${studioBaseUrl}/api/studio/upload`, {
          method: 'POST',
          body: formData
        });
        const data = await res.json();
        if (data.success) {
          setImageUploadedInfo(data);
        } else {
          setImageError(data.error || 'Lỗi tải ảnh lên máy chủ.');
        }
      } catch (err) {
        setImageError('Lỗi kết nối máy chủ khi tải ảnh.');
      } finally {
        setIsUploadingImage(false);
      }
    } else if (isVideo) {
      setStudioTab('video');
      if (studioTab === 'image') {
        setAutoSwitchNotice(`Đã nhận diện video "${file.name}" và chuyển sang chế độ Xử Lý Video.`);
        setTimeout(() => setAutoSwitchNotice(null), 5000);
      }

      setVideoFile(file);
      setVideoUploadedInfo(null);
      setVideoCustomMask(null);
      setVideoResult(null);
      setVideoError(null);
      setIsUploadingVideo(true);

      const formData = new FormData();
      formData.append('file', file);

      try {
        const res = await fetch(`${studioBaseUrl}/api/studio/upload`, {
          method: 'POST',
          body: formData
        });
        const data = await res.json();
        if (data.success) {
          setVideoUploadedInfo(data);
        } else {
          setVideoError(data.error || 'Lỗi tải video lên máy chủ.');
        }
      } catch (err) {
        setVideoError('Lỗi kết nối máy chủ khi tải video.');
      } finally {
        setIsUploadingVideo(false);
      }
    } else {
      setVideoError('Định dạng tệp không được hỗ trợ. Vui lòng kéo thả Video (MP4, MOV...) hoặc Hình ảnh (PNG, JPG, WebP)!');
    }
  };

  const handleVideoSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) handleUploadFile(file);
    e.target.value = '';
  };

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) handleUploadFile(file);
    e.target.value = '';
  };

  // Reset khi đổi tệp
  const handleResetVideo = () => {
    setVideoFile(null);
    setVideoUploadedInfo(null);
    setVideoCustomMask(null);
    setVideoResult(null);
    setVideoError(null);
  };

  const handleResetImage = () => {
    setImageFile(null);
    setImageUploadedInfo(null);
    setImageCustomMask(null);
    setImageResult(null);
    setImageError(null);
  };

  // Bắt đầu xử lý video (100% Cọ vẽ thủ công + LaMA AI)
  const handleStartProcessVideo = async () => {
    if (!videoUploadedInfo?.file_id) {
      setVideoError('Vui lòng chọn video trước khi bắt đầu!');
      return;
    }

    if (!videoCustomMask) {
      setVideoError('⚠️ Vui lòng dùng cọ tô kín vùng watermark cần xóa trên khung hình mẫu trước khi bắt đầu!');
      return;
    }

    setIsProcessingVideo(true);
    setVideoProgress(0.05);
    setVideoStepText('Đang khởi tạo mạng nơ-ron LaMA AI và phân tích video...');
    setVideoEtaText('Đang ước tính thời gian...');
    setVideoSpeedFps(0);
    setVideoFramesInfo({ current: 0, total: 0 });
    setVideoResult(null);
    setVideoError(null);

    try {
      const res = await fetch(`${studioBaseUrl}/api/studio/process-video`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          file_id: videoUploadedInfo.file_id,
          do_60fps: do60Fps,
          do_upscale_4k: doUpscale4k,
          custom_mask_base64: videoCustomMask,
          frame_stride: frameStride
        })
      });
      const data = await res.json();

      if (!data.success) {
        setVideoError(data.error || 'Không thể bắt đầu xử lý video.');
        setIsProcessingVideo(false);
        return;
      }

      // Bắt đầu polling tiến trình
      const jobId = data.job_id;
      const pollInterval = setInterval(async () => {
        try {
          const statusRes = await fetch(`${studioBaseUrl}/api/studio/job-status/${jobId}`);
          const statusData = await statusRes.json();

          if (statusData.status === 'processing') {
            setVideoProgress(statusData.progress || 0.05);
            setVideoStepText(statusData.step || 'Đang xử lý...');
            setVideoEtaText(statusData.eta_text || 'Đang tính toán...');
            setVideoSpeedFps(statusData.speed_fps || 0);
            if (statusData.current_frame && statusData.total_frames) {
              setVideoFramesInfo({ current: statusData.current_frame, total: statusData.total_frames });
            }
          } else if (statusData.status === 'completed') {
            clearInterval(pollInterval);
            setIsProcessingVideo(false);
            setVideoProgress(1.0);
            setVideoStepText('Hoàn tất xử lý video!');
            setVideoEtaText('Hoàn tất!');
            setVideoResult(statusData.result);
          } else if (statusData.status === 'failed') {
            clearInterval(pollInterval);
            setIsProcessingVideo(false);
            let errMsg = statusData.error || 'Quá trình xử lý video gặp sự cố.';
            if (/winerror|used by another process|traceback|cannot access/i.test(errMsg)) {
              errMsg = 'Hệ thống đang giải phóng bộ nhớ tệp tạm. Vui lòng bấm thử lại!';
            }
            setVideoError(errMsg);
          }
        } catch (pollErr) {
          // Bỏ qua lỗi mạng tạm thời trong lúc poll
        }
      }, 1000);

    } catch (err) {
      setIsProcessingVideo(false);
      setVideoError('Lỗi kết nối khi gửi yêu cầu xử lý.');
    }
  };

  // Bắt đầu xử lý ảnh (100% Cọ vẽ thủ công + LaMA AI)
  const handleStartProcessImage = async () => {
    if (!imageUploadedInfo?.file_id) {
      setImageError('Vui lòng chọn ảnh trước khi bắt đầu!');
      return;
    }

    if (!imageCustomMask) {
      setImageError('⚠️ Vui lòng dùng cọ tô kín vùng watermark / logo cần xóa trên ảnh trước khi bắt đầu!');
      return;
    }

    setIsProcessingImage(true);
    setImageResult(null);
    setImageError(null);

    try {
      const res = await fetch(`${studioBaseUrl}/api/studio/process-image`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          file_id: imageUploadedInfo.file_id,
          custom_mask_base64: imageCustomMask,
          do_upscale_4k: doImageUpscale4k
        })
      });
      const data = await res.json();
      if (data.success) {
        setImageResult(data);
      } else {
        setImageError(data.error || 'Không thể xóa watermark ảnh.');
      }
    } catch (err) {
      setImageError('Lỗi kết nối máy chủ khi xử lý ảnh.');
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleDownloadFile = async (url, filename) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = blobUrl;
      a.download = filename || 'clearmedia_output.png';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(blobUrl);
      document.body.removeChild(a);
    } catch (err) {
      // Fallback if blob fetch fails
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || 'clearmedia_output.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  return (
    <div className="flex-1 w-full bg-[#070a13] text-slate-100 py-6 sm:py-10 px-3 sm:px-6 flex flex-col items-center animate-fadeIn">
      <div className="w-full max-w-4xl mx-auto space-y-6">

        {/* 1. STUDIO HEADER */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Mô Hình Nơ-ron AI LaMA • Phục Hồi Hoàn Hảo 100% Gốc</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight font-heading text-white">
            ClearMedia AI Studio
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto">
            Dùng cọ vẽ thủ công khoanh vùng logo/watermark cần xóa. Mạng nơ-ron LaMA tự động tái tạo vân vải, da người và hậu cảnh siêu chân thực.
          </p>

          {/* Hybrid GPU Engine Status Bar */}
          {gpuStatus.checked && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {gpuStatus.isLocal ? (
                <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-semibold shadow-sm">
                  <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {gpuStatus.cuda
                      ? `⚡ Đang dùng GPU máy bạn: ${gpuStatus.gpuName}`
                      : '💻 Đang chạy Local Engine trên máy bạn (127.0.0.1:7860)'}
                  </span>
                </div>
              ) : (
                <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-1.5 rounded-2xl bg-slate-900/90 border border-indigo-500/30 text-slate-300 text-xs">
                  <span>☁️ Đang dùng Cloud Server • Để dùng <strong>GPU máy bạn</strong> xóa video siêu tốc, chạy <code className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300">python app.py</code> trên máy rồi bấm:</span>
                  <button
                    onClick={checkLocalGpu}
                    className="px-2.5 py-1 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/40 text-indigo-200 font-bold transition-all cursor-pointer"
                  >
                    Kết nối GPU máy tôi
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Toast thông báo chuyển chế độ thông minh */}
          {autoSwitchNotice && (
            <div className="p-3 bg-gradient-to-r from-cyan-950/90 to-indigo-950/90 border border-cyan-500/40 rounded-2xl text-xs sm:text-sm text-cyan-300 flex items-center justify-between shadow-2xl animate-fadeIn">
              <span className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>{autoSwitchNotice}</span>
              </span>
              <button onClick={() => setAutoSwitchNotice(null)} className="text-cyan-400 hover:text-white ml-2">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* 2. THANH CHỌN TAB NATIVE: VIDEO vs HÌNH ẢNH */}
        <div className="flex items-center justify-center">
          <div className="flex p-1.5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl backdrop-blur-md">
            <button
              onClick={() => setStudioTab('video')}
              className={`flex items-center space-x-2 px-5 sm:px-8 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all duration-300 cursor-pointer ${
                studioTab === 'video'
                  ? 'bg-gradient-to-r from-indigo-600 to-cyan-600 text-white shadow-lg shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <Film className="w-4 h-4" />
              <span>Xóa Watermark Video</span>
            </button>
            <button
              onClick={() => setStudioTab('image')}
              className={`flex items-center space-x-2 px-5 sm:px-8 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all duration-300 cursor-pointer ${
                studioTab === 'image'
                  ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-lg shadow-pink-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <ImageIcon className="w-4 h-4" />
              <span>Xóa Watermark Hình Ảnh</span>
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* TAB 1: WORKFLOW VIDEO (100% CỌ VẼ THỦ CÔNG + LaMA AI) */}
        {/* ========================================================================= */}
        {studioTab === 'video' && (
          <div className="space-y-6">
            {/* BƯỚC 1: TẢI VIDEO LÊN */}
            {!videoUploadedInfo ? (
              <div className="p-5 sm:p-7 rounded-3xl bg-slate-900/80 border border-slate-800/80 shadow-2xl backdrop-blur-xl">
                <div className="flex items-center space-x-2.5 mb-4">
                  <span className="w-6 h-6 rounded-full bg-indigo-600/30 border border-indigo-500/40 text-indigo-400 text-xs font-bold flex items-center justify-center">1</span>
                  <h3 className="text-sm sm:text-base font-bold text-white">Chọn Video Cần Xử Lý</h3>
                </div>

                <div
                  onClick={() => videoInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsVideoDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsVideoDragging(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsVideoDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleUploadFile(file);
                  }}
                  className={`border-2 border-dashed rounded-3xl p-8 sm:p-12 text-center cursor-pointer transition-all duration-300 group ${
                    isVideoDragging
                      ? 'border-cyan-400 bg-cyan-950/40 ring-4 ring-cyan-500/20 scale-[1.01]'
                      : 'border-indigo-500/30 hover:border-indigo-400/60 bg-slate-950/60 hover:bg-slate-950/90'
                  }`}
                >
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/*,image/*,.mp4,.mov,.webm,.mkv,.avi,.png,.jpg,.jpeg,.webp"
                    onChange={handleVideoSelect}
                    className="hidden"
                  />
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 transition-all duration-300 ${
                    isVideoDragging
                      ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 scale-110'
                      : 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 group-hover:scale-110'
                  }`}>
                    {isUploadingVideo || isUploadingImage ? (
                      <RotateCw className="w-7 h-7 animate-spin text-cyan-400" />
                    ) : isVideoDragging ? (
                      <UploadCloud className="w-7 h-7 text-cyan-300 animate-bounce" />
                    ) : (
                      <UploadCloud className="w-7 h-7" />
                    )}
                  </div>
                  <h4 className="text-sm sm:text-base font-bold text-white mb-1">
                    {isUploadingVideo || isUploadingImage
                      ? 'Đang tải tệp lên máy chủ...'
                      : isVideoDragging
                      ? 'Thả Video hoặc Hình Ảnh vào đây ngay!'
                      : 'Kéo & Thả hoặc Chạm để chọn Video / Hình Ảnh'}
                  </h4>
                  <p className="text-xs text-slate-400">
                    {isVideoDragging
                      ? 'Thả tay để hệ thống tải video lên'
                      : 'Kéo thả Video (MP4, MOV, WebM, AVI...) hoặc Hình ảnh từ máy tính hoặc điện thoại'}
                  </p>
                </div>
              </div>
            ) : (
              /* KHI ĐÃ CÓ VIDEO: THANH THÔNG TIN TỆP & CỌ VẼ THỦ CÔNG */
              <div className="space-y-6">
                {/* THANH THÔNG TIN VIDEO GỐC */}
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center space-x-3">
                    <span className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold">
                      <Film className="w-4 h-4" />
                    </span>
                    <div>
                      <strong className="text-white block font-medium truncate max-w-[220px] sm:max-w-md">
                        {videoUploadedInfo.filename}
                      </strong>
                      <span className="text-slate-400">
                        {videoUploadedInfo.width}x{videoUploadedInfo.height} px
                        {videoUploadedInfo.duration > 0 && ` • ${videoUploadedInfo.duration}s`}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={handleResetVideo}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer font-medium"
                  >
                    Chọn Video Khác
                  </button>
                </div>

                {/* BƯỚC 2: CỌ VẼ THỦ CÔNG CHO VIDEO */}
                <div className="p-5 sm:p-7 rounded-3xl bg-slate-900/80 border border-slate-800/80 shadow-2xl backdrop-blur-xl space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2.5">
                      <span className="w-6 h-6 rounded-full bg-rose-600/30 border border-rose-500/40 text-rose-400 text-xs font-bold flex items-center justify-center">2</span>
                      <h3 className="text-sm sm:text-base font-bold text-white">Tô Vùng Watermark Cần Xóa (Cọ Vẽ Thủ Công)</h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[11px] font-semibold flex items-center space-x-1">
                      <Paintbrush className="w-3 h-3 text-rose-400" />
                      <span>Cọ vẽ chính xác 100%</span>
                    </span>
                  </div>

                  {/* Canvas cọ vẽ trên frame đầu tiên của Video */}
                  <BrushCanvas
                    fileId={videoUploadedInfo?.file_id}
                    apiBaseUrl={studioBaseUrl}
                    imageUrl={toStudioUrl(videoUploadedInfo.thumb_url || videoUploadedInfo.url)}
                    mediaWidth={videoUploadedInfo.width}
                    mediaHeight={videoUploadedInfo.height}
                    onMaskChange={setVideoCustomMask}
                  />
                </div>

                {/* BƯỚC 3: TÙY CHỌN NÂNG CẤP AI (CHẾ ĐỘ QUÉT FRAME & XUẤT VIDEO) */}
                <div className="p-5 sm:p-7 rounded-3xl bg-slate-900/80 border border-slate-800/80 shadow-2xl backdrop-blur-xl space-y-4">
                  <div className="flex items-center space-x-2.5 mb-2">
                    <span className="w-6 h-6 rounded-full bg-indigo-600/30 border border-indigo-500/40 text-indigo-400 text-xs font-bold flex items-center justify-center">3</span>
                    <h3 className="text-sm sm:text-base font-bold text-white">Tùy Chọn Tần Suất Quét Frame & Nâng Cấp AI</h3>
                  </div>

                  {/* CHỌN TẦN SUẤT QUÉT FRAME (STRIDE) */}
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                      <span className="flex items-center space-x-1.5">
                        <Gauge className="w-4 h-4 text-cyan-400" />
                        <span>Chế Độ Quét Khung Hình (Frame Precision & Stability):</span>
                      </span>
                      <span className="text-[11px] font-mono text-cyan-300">
                        {frameStride === 1 ? '100% mọi frame' : frameStride === 2 ? 'Cách 1 frame (Nhanh 2x)' : 'Cách 2 frame (Nhanh 3x)'}
                      </span>
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setFrameStride(1)}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                          frameStride === 1
                            ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-lg ring-1 ring-indigo-500'
                            : 'bg-slate-950/50 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-xs sm:text-sm">🎯 Từng Frame</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300">100% Frame</span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          AI xử lý từng frame độc lập. Khuyên dùng khi vật thể/người di chuyển đè lên logo.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFrameStride(2)}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                          frameStride === 2
                            ? 'bg-gradient-to-r from-cyan-950/80 to-indigo-950/80 border-cyan-400 text-white shadow-lg shadow-cyan-500/20 ring-1 ring-cyan-400'
                            : 'bg-slate-950/50 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-xs sm:text-sm text-cyan-300">⚡ Cách 1 Frame</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-bold">⭐ Đề Xuất</span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          Xóa mốc keyframe + Optical Flow. <strong>Triệt tiêu rung nháy, nền đứng yên và nhanh 2x</strong>.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFrameStride(3)}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                          frameStride === 3
                            ? 'bg-emerald-600/20 border-emerald-500 text-white shadow-lg ring-1 ring-emerald-500'
                            : 'bg-slate-950/50 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-xs sm:text-sm">🚀 Cách 2 Frame</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">Nhanh 3x</span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          Siêu tốc độ, tiết kiệm thời gian tối đa cho video dài hoặc logo nằm trên nền tĩnh.
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* TÙY CHỌN 60 FPS & 4K */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <label className={`p-4 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                      do60Fps ? 'bg-cyan-500/15 border-cyan-500/50 text-white' : 'bg-slate-950/50 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}>
                      <div className="flex items-center space-x-3 pr-2">
                        <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0">
                          <Zap className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-bold text-xs sm:text-sm">Xuất Chuẩn Tần Số 60 FPS</div>
                          <div className="text-[11px] text-slate-400">Đồng bộ timeline 60 FPS • Khuyên tắt để giữ nguyên gốc</div>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={do60Fps}
                        onChange={(e) => setDo60Fps(e.target.checked)}
                        className="w-5 h-5 accent-cyan-500 rounded cursor-pointer shrink-0"
                      />
                    </label>

                    <label className={`p-4 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                      doUpscale4k ? 'bg-pink-500/15 border-pink-500/50 text-white' : 'bg-slate-950/50 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}>
                      <div className="flex items-center space-x-3 pr-2">
                        <div className="w-9 h-9 rounded-xl bg-pink-500/10 border border-pink-500/20 text-pink-400 flex items-center justify-center shrink-0">
                          <Sparkles className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-bold text-xs sm:text-sm">Siêu Phân Giải 4K UHD</div>
                          <div className="text-[11px] text-slate-400">Nâng cấp độ nét 4K bằng Real-ESRGAN</div>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={doUpscale4k}
                        onChange={(e) => setDoUpscale4k(e.target.checked)}
                        className="w-5 h-5 accent-pink-500 rounded cursor-pointer shrink-0"
                      />
                    </label>
                  </div>

                  {/* TỰ ĐỘNG KHỬ DẤU ẤN ẨN SYNTHID / AI STEGANOGRAPHY */}
                  <div className="p-4 rounded-2xl border border-emerald-500/30 bg-emerald-950/20 backdrop-blur-sm flex items-start space-x-3.5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                      <ShieldCheck className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-0.5">
                        <span className="font-bold text-xs sm:text-sm text-emerald-300">Tự Động Khử Dấu Ấn AI Ẩn (Anti-SynthID)</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold">
                          Tự động kích hoạt 100%
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Tích hợp bộ lọc vi mô làm lệch pha ma trận tần số (Phase-Shift Lanczos), tiêm vi hạt điện ảnh và tẩy sạch 100% siêu dữ liệu EXIF/C2PA. Giúp video vượt qua các bộ quét nhận diện như Google SynthID mà bảo toàn 100% độ nét.
                      </p>
                    </div>
                  </div>
                </div>

                {/* THÔNG BÁO LỖI VIDEO */}
                {videoError && (
                  <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-xs sm:text-sm text-rose-300 flex items-start justify-between shadow-xl animate-fadeIn">
                    <div className="flex items-start space-x-2.5 min-w-0 pr-2">
                      <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400 shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{videoError}</span>
                    </div>
                    <button onClick={() => setVideoError(null)} className="text-rose-400 hover:text-white p-1">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* NÚT HÀNH ĐỘNG XỬ LÝ VIDEO */}
                <button
                  onClick={handleStartProcessVideo}
                  disabled={isProcessingVideo || isUploadingVideo}
                  className="w-full py-4 sm:py-5 px-6 rounded-2xl font-extrabold text-sm sm:text-base text-white bg-gradient-to-r from-indigo-600 via-cyan-600 to-indigo-600 hover:from-indigo-500 hover:to-cyan-500 shadow-xl shadow-indigo-600/30 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 transition-all transform active:scale-[0.99] cursor-pointer"
                >
                  {isProcessingVideo ? (
                    <>
                      <RotateCw className="w-5 h-5 animate-spin" />
                      <span>{videoStepText || 'Đang xóa watermark bằng AI LaMA...'}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 text-cyan-300" />
                      <span>🚀 Bắt Đầu Xóa Watermark Video Bằng AI LaMA</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* BẢNG TIẾN TRÌNH XỬ LÝ VIDEO */}
            {isProcessingVideo && (
              <div className="p-6 rounded-3xl bg-slate-900/90 border border-cyan-500/40 shadow-2xl backdrop-blur-xl animate-fadeIn space-y-4">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <div className="flex items-center space-x-2 text-cyan-400 font-bold">
                    <RotateCw className="w-4 h-4 animate-spin text-cyan-300" />
                    <span>{videoStepText}</span>
                  </div>
                  <span className="font-mono text-cyan-300 font-bold text-sm">
                    {Math.round(videoProgress * 100)}%
                  </span>
                </div>

                {/* Thanh Progress */}
                <div className="w-full h-3 rounded-full bg-slate-950 overflow-hidden p-0.5 border border-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-indigo-500 transition-all duration-300"
                    style={{ width: `${Math.max(5, Math.min(100, videoProgress * 100))}%` }}
                  />
                </div>

                {/* Thông số kỹ thuật realtime */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-slate-400 pt-1">
                  <div className="flex items-center space-x-1.5 p-2 rounded-xl bg-slate-950/60 border border-slate-800/60">
                    <Clock className="w-3.5 h-3.5 text-indigo-400" />
                    <span>{videoEtaText}</span>
                  </div>
                  <div className="flex items-center space-x-1.5 p-2 rounded-xl bg-slate-950/60 border border-slate-800/60">
                    <Gauge className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{videoSpeedFps > 0 ? `${videoSpeedFps} FPS` : 'Đang tối ưu CUDA'}</span>
                  </div>
                  <div className="hidden sm:flex items-center space-x-1.5 p-2 rounded-xl bg-slate-950/60 border border-slate-800/60">
                    <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{videoFramesInfo.total > 0 ? `${videoFramesInfo.current}/${videoFramesInfo.total} frame` : 'NVIDIA CUDA'}</span>
                  </div>
                </div>
              </div>
            )}

            {/* KẾT QUẢ XỬ LÝ VIDEO */}
            {videoResult && (
              <div className="p-6 sm:p-8 rounded-3xl bg-slate-900/90 border border-emerald-500/50 shadow-2xl backdrop-blur-xl animate-fadeIn space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm sm:text-base">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Đã Xóa Sạch Watermark Video Thành Công!</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
                    Chuẩn H.264 iOS / Android
                  </span>
                </div>

                <div className="rounded-2xl overflow-hidden bg-black/90 border border-slate-800 shadow-xl aspect-video max-h-[500px] flex items-center justify-center">
                  <video
                    src={toStudioUrl(videoResult.download_url)}
                    controls
                    playsInline
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="text-xs text-slate-400">
                    <span>Độ phân giải: <strong className="text-white">{videoResult.width}x{videoResult.height}</strong></span>
                    <span className="mx-2">•</span>
                    <span>{videoResult.fps} FPS</span>
                    <span className="mx-2">•</span>
                    <span>{videoResult.duration}s</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setVideoResult(null)}
                      className="px-4 py-3 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 hover:text-white text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5"
                      title="Quay lại khung cọ vẽ để chỉnh sửa nét vẽ hoặc đổi chế độ quét"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Thực Hiện Lại / Tô Thêm</span>
                    </button>
                    <a
                      href={toStudioUrl(videoResult.download_url)}
                      download={videoResult.filename}
                      className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center space-x-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Tải Video Sạch Về Máy</span>
                    </a>
                    <button
                      onClick={handleResetVideo}
                      className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition-all cursor-pointer"
                    >
                      Xử lý video khác
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: WORKFLOW HÌNH ẢNH (100% CỌ VẼ THỦ CÔNG + LaMA AI) */}
        {/* ========================================================================= */}
        {studioTab === 'image' && (
          <div className="space-y-6">
            {/* BƯỚC 1: TẢI ẢNH LÊN */}
            {!imageUploadedInfo ? (
              <div className="p-5 sm:p-7 rounded-3xl bg-slate-900/80 border border-slate-800/80 shadow-2xl backdrop-blur-xl">
                <div className="flex items-center space-x-2.5 mb-4">
                  <span className="w-6 h-6 rounded-full bg-pink-600/30 border border-pink-500/40 text-pink-400 text-xs font-bold flex items-center justify-center">1</span>
                  <h3 className="text-sm sm:text-base font-bold text-white">Chọn Hình Ảnh Cần Xóa Logo</h3>
                </div>

                <div
                  onClick={() => imageInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsImageDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsImageDragging(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsImageDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleUploadFile(file);
                  }}
                  className={`border-2 border-dashed rounded-3xl p-8 sm:p-12 text-center cursor-pointer transition-all duration-300 group ${
                    isImageDragging
                      ? 'border-pink-400 bg-pink-950/40 ring-4 ring-pink-500/20 scale-[1.01]'
                      : 'border-pink-500/30 hover:border-pink-400/60 bg-slate-950/60 hover:bg-slate-950/90'
                  }`}
                >
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*,video/*,.png,.jpg,.jpeg,.webp,.bmp,.mp4,.mov"
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 transition-all duration-300 ${
                    isImageDragging
                      ? 'bg-pink-500/20 border border-pink-400/50 text-pink-300 scale-110'
                      : 'bg-pink-500/10 border border-pink-500/20 text-pink-400 group-hover:scale-110'
                  }`}>
                    {isUploadingImage || isUploadingVideo ? (
                      <RotateCw className="w-7 h-7 animate-spin text-pink-400" />
                    ) : isImageDragging ? (
                      <UploadCloud className="w-7 h-7 text-pink-300 animate-bounce" />
                    ) : (
                      <UploadCloud className="w-7 h-7" />
                    )}
                  </div>
                  <h4 className="text-sm sm:text-base font-bold text-white mb-1">
                    {isUploadingImage || isUploadingVideo
                      ? 'Đang tải tệp lên máy chủ...'
                      : isImageDragging
                      ? 'Thả Hình Ảnh vào đây ngay!'
                      : 'Kéo & Thả hoặc Chạm để chọn Hình Ảnh / Video'}
                  </h4>
                  <p className="text-xs text-slate-400">
                    {isImageDragging
                      ? 'Thả tay để hệ thống tải ảnh lên'
                      : 'Kéo thả Hình ảnh (PNG, JPG, WebP) hoặc Video từ máy tính hoặc điện thoại'}
                  </p>
                </div>
              </div>
            ) : (
              /* KHI ĐÃ CÓ ẢNH: THANH THÔNG TIN TỆP & CỌ VẼ THỦ CÔNG */
              <div className="space-y-6">
                {/* THANH THÔNG TIN ẢNH GỐC */}
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center space-x-3">
                    <span className="w-8 h-8 rounded-xl bg-pink-500/10 border border-pink-500/20 text-pink-400 flex items-center justify-center font-bold">
                      <ImageIcon className="w-4 h-4" />
                    </span>
                    <div>
                      <strong className="text-white block font-medium truncate max-w-[220px] sm:max-w-md">
                        {imageUploadedInfo.filename}
                      </strong>
                      <span className="text-slate-400">
                        {imageUploadedInfo.width}x{imageUploadedInfo.height} px
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={handleResetImage}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer font-medium"
                  >
                    Chọn Ảnh Khác
                  </button>
                </div>

                {/* BƯỚC 2: CỌ VẼ THỦ CÔNG CHO ẢNH */}
                <div className="p-5 sm:p-7 rounded-3xl bg-slate-900/80 border border-slate-800/80 shadow-2xl backdrop-blur-xl space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2.5">
                      <span className="w-6 h-6 rounded-full bg-rose-600/30 border border-rose-500/40 text-rose-400 text-xs font-bold flex items-center justify-center">2</span>
                      <h3 className="text-sm sm:text-base font-bold text-white">Tô Vùng Logo Cần Xóa (Cọ Vẽ Thủ Công)</h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[11px] font-semibold flex items-center space-x-1">
                      <Paintbrush className="w-3 h-3 text-rose-400" />
                      <span>Cọ vẽ chính xác 100%</span>
                    </span>
                  </div>

                  {/* Canvas cọ vẽ trên ảnh */}
                  <BrushCanvas
                    fileId={imageUploadedInfo?.file_id}
                    apiBaseUrl={studioBaseUrl}
                    imageUrl={toStudioUrl(imageUploadedInfo.url)}
                    mediaWidth={imageUploadedInfo.width}
                    mediaHeight={imageUploadedInfo.height}
                    onMaskChange={setImageCustomMask}
                  />

                  {/* TỰ ĐỘNG KHỬ DẤU ẤN ẨN SYNTHID / AI STEGANOGRAPHY CHO ẢNH */}
                  <div className="p-4 rounded-2xl border border-emerald-500/30 bg-emerald-950/20 backdrop-blur-sm flex items-start space-x-3.5 mt-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                      <ShieldCheck className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-0.5">
                        <span className="font-bold text-xs sm:text-sm text-emerald-300">Tự Động Khử Dấu Ấn AI Ẩn (Anti-SynthID)</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold">
                          Tự động kích hoạt 100%
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Áp dụng phép vi điều chỉnh tần số điểm ảnh (Micro-Phase Resampling) và làm sạch 100% siêu dữ liệu EXIF/C2PA. Đảm bảo ảnh xuất ra không bị nhận diện bởi các công cụ kiểm tra AI mà giữ trọn độ nét gốc.
                      </p>
                    </div>
                  </div>
                </div>

                {/* THÔNG BÁO LỖI ẢNH */}
                {imageError && (
                  <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-xs sm:text-sm text-rose-300 flex items-start justify-between shadow-xl animate-fadeIn">
                    <div className="flex items-start space-x-2.5 min-w-0 pr-2">
                      <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400 shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{imageError}</span>
                    </div>
                    <button onClick={() => setImageError(null)} className="text-rose-400 hover:text-white p-1">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* TÙY CHỌN NÂNG CẤP ĐỘ PHÂN GIẢI ẢNH */}
                <label className={`flex items-start space-x-3 p-4 rounded-2xl border cursor-pointer transition-all ${
                  doImageUpscale4k ? 'bg-pink-500/15 border-pink-500/50 text-white' : 'bg-slate-950/50 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}>
                  <input
                    type="checkbox"
                    checked={doImageUpscale4k}
                    onChange={(e) => setDoImageUpscale4k(e.target.checked)}
                    className="mt-1 w-4 h-4 rounded accent-pink-500"
                  />
                  <div>
                    <div className="text-sm font-bold flex items-center space-x-1.5">
                      <Maximize className="w-4 h-4 text-pink-400" />
                      <span>Tăng Độ Phân Giải Ảnh Lên 4K UHD (Siêu Nét)</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Phóng đại &amp; làm sắc nét ảnh bằng AI, giữ nguyên tỷ lệ khung hình gốc.
                    </p>
                  </div>
                </label>

                {/* NÚT HÀNH ĐỘNG XỬ LÝ ẢNH */}
                <button
                  onClick={handleStartProcessImage}
                  disabled={isProcessingImage || isUploadingImage}
                  className="w-full py-4 sm:py-5 px-6 rounded-2xl font-extrabold text-sm sm:text-base text-white bg-gradient-to-r from-pink-600 via-rose-600 to-pink-600 hover:from-pink-500 hover:to-rose-500 shadow-xl shadow-pink-600/30 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 transition-all transform active:scale-[0.99] cursor-pointer"
                >
                  {isProcessingImage ? (
                    <>
                      <RotateCw className="w-5 h-5 animate-spin" />
                      <span>Đang tái tạo chi tiết bằng AI LaMA...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 text-rose-300" />
                      <span>🚀 Bắt Đầu Xóa Logo Khỏi Ảnh Bằng AI LaMA</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* KẾT QUẢ XỬ LÝ ẢNH */}
            {imageResult && (
              <div className="p-6 sm:p-8 rounded-3xl bg-slate-900/90 border border-emerald-500/50 shadow-2xl backdrop-blur-xl animate-fadeIn space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm sm:text-base">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Đã Xóa Sạch Logo Khỏi Ảnh Bằng AI LaMA Thành Công!</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
                    {imageResult.upscaled ? 'Đã nâng cấp 4K UHD' : 'Độ phân giải gốc 100%'}
                  </span>
                </div>

                <div className="rounded-2xl overflow-hidden bg-black/90 border border-slate-800 shadow-xl max-h-[600px] flex items-center justify-center p-2">
                  <img
                    src={toStudioUrl(imageResult.output_url)}
                    alt="Kết quả ảnh đã xóa sạch logo"
                    className="max-w-full max-h-[550px] object-contain rounded-xl select-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <span className="text-xs text-slate-400">
                    Độ phân giải: <strong className="text-white">{imageResult.width}x{imageResult.height}</strong> px
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setImageResult(null)}
                      className="px-4 py-3 rounded-xl bg-pink-600/20 hover:bg-pink-600/30 border border-pink-500/40 text-pink-300 hover:text-white text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5"
                      title="Quay lại khung cọ vẽ để chỉnh sửa nét vẽ hoặc phóng to tô thêm"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-pink-400" />
                      <span>Thực Hiện Lại / Tô Thêm</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadFile(toStudioUrl(imageResult.output_url), imageResult.filename)}
                      className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center space-x-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Tải Ảnh Sạch Logo Về Máy</span>
                    </button>
                    <button
                      onClick={handleResetImage}
                      className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition-all cursor-pointer"
                    >
                      Xử lý ảnh khác
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
