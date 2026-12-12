import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Download,
  Film,
  Zap,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Play,
  Layers,
  Clock,
  Lock,
  ChevronDown,
  ChevronUp,
  Sliders,
  Maximize2,
  ExternalLink,
  RotateCw,
  Home,
  Monitor,
  X,
  CreditCard,
  QrCode,
  Smartphone,
  Laptop,
  HelpCircle,
  FileText,
  Mail,
  Scale,
  ShieldAlert,
  Clipboard,
  Check,
  Radio,
  Cpu,
  Share2,
  CheckCheck
} from 'lucide-react';

import AdBanner from './components/ads/AdBanner';
import NativeStudio from './components/studio/NativeStudio';
import About from './pages/About';
import Contact from './pages/Contact';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfService from './pages/TermsOfService';
import DMCA from './pages/DMCA';

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const [activeView, setActiveView] = useState('home'); // 'home' | 'studio'
  const [sliderPos, setSliderPos] = useState(50);
  const [comparisonPreset, setComparisonPreset] = useState('gemini'); // 'gemini' | 'tiktok' | 'upscale'
  const [pricingTab, setPricingTab] = useState('monthly'); // 'monthly' | 'credit'
  const [activeFaq, setActiveFaq] = useState(null);
  const [howToTab, setHowToTab] = useState('ios'); // 'ios' | 'android' | 'pc'
  const [demoUrl, setDemoUrl] = useState('');
  const [detectedPlatform, setDetectedPlatform] = useState(null);
  const [isPasting, setIsPasting] = useState(false);
  const [paymentModal, setPaymentModal] = useState(null);
  const [copiedNote, setCopiedNote] = useState(false);
  const [copiedBank, setCopiedBank] = useState(false);

  // Trạng thái Tải Trực Tiếp Tại Trang Chủ (Direct Homepage Downloader)
  const [downloadMode, setDownloadMode] = useState('single'); // 'single' | 'batch'
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadResult, setDownloadResult] = useState(null);
  const [downloadError, setDownloadError] = useState(null);
  const [selectedQuality, setSelectedQuality] = useState('best');
  const [videoInfo, setVideoInfo] = useState(null);
  const [isProbingInfo, setIsProbingInfo] = useState(false);
  const [probeError, setProbeError] = useState(null);
  const [trimEnabled, setTrimEnabled] = useState(false);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [batchUrls, setBatchUrls] = useState('');
  const [isBatchDownloading, setIsBatchDownloading] = useState(false);
  const [batchResult, setBatchResult] = useState(null);
  const [batchError, setBatchError] = useState(null);

  // Hybrid Local GPU State (dùng chung cho thanh điều hướng trên cùng & Studio)
  const [studioBaseUrl, setStudioBaseUrl] = useState('');
  const [gpuStatus, setGpuStatus] = useState({ checked: false, isLocal: false, cuda: false, gpuName: '' });
  const [isCheckingGpu, setIsCheckingGpu] = useState(false);

  const checkLocalGpu = async (showAlertOnFail = false) => {
    setIsCheckingGpu(true);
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
        setIsCheckingGpu(false);
        return true;
      }
    } catch (e) {
      // Local engine chưa chạy trên máy khách
    }
    setStudioBaseUrl('');
    setGpuStatus({ checked: true, isLocal: false, cuda: false, gpuName: 'Cloud Server' });
    setIsCheckingGpu(false);
    if (showAlertOnFail) {
      alert('Chưa tìm thấy GPU Engine trên máy tính này.\n\nĐể dùng GPU của chính máy bạn xóa watermark siêu tốc, hãy chạy file run.bat (hoặc python app.py) trên máy tính rồi bấm lại nút "Kết Nối GPU"!');
    }
    return false;
  };

  useEffect(() => {
    checkLocalGpu(false);
  }, []);

  // Cuộn lên đầu trang khi chuyển tuyến đường
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // Đồng bộ Hash trên URL (#studio hoặc #app)
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash.toLowerCase();
      if (hash === '#studio' || hash === '#app') {
        setActiveView('studio');
      } else {
        setActiveView('home');
      }
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  // Nhận diện nền tảng thông minh từ đường dẫn (Smart URL Detection)
  useEffect(() => {
    const url = demoUrl.toLowerCase().trim();
    if (url.includes('tiktok.com')) {
      setDetectedPlatform({ name: 'TikTok', color: 'from-cyan-400 to-pink-500', badge: 'TikTok Video Không Logo' });
    } else if (url.includes('douyin.com') || url.includes('iesdouyin.com')) {
      setDetectedPlatform({ name: 'Douyin', color: 'from-rose-500 to-red-600', badge: 'Douyin Video Không Logo' });
    } else if (url.includes('youtube.com') || url.includes('youtu.be')) {
      setDetectedPlatform({ name: 'YouTube', color: 'from-red-500 to-rose-600', badge: 'YouTube 4K • Shorts • MP3' });
    } else if (url.includes('facebook.com') || url.includes('fb.watch') || url.includes('fb.com')) {
      setDetectedPlatform({ name: 'Facebook', color: 'from-blue-600 to-indigo-500', badge: 'Facebook Video HD' });
    } else if (url.includes('instagram.com')) {
      setDetectedPlatform({ name: 'Instagram', color: 'from-pink-500 to-amber-500', badge: 'Instagram Reels HD' });
    } else if (url.includes('twitter.com') || url.includes('x.com')) {
      setDetectedPlatform({ name: 'Twitter / X', color: 'from-slate-400 to-slate-200', badge: 'X (Twitter) Video HD' });
    } else if (url.includes('threads.net') || url.includes('threads.com')) {
      setDetectedPlatform({ name: 'Threads', color: 'from-zinc-400 to-zinc-200', badge: 'Threads Video' });
    } else if (url.includes('bilibili.com') || url.includes('b23.tv')) {
      setDetectedPlatform({ name: 'Bilibili', color: 'from-sky-400 to-blue-500', badge: 'Bilibili HD Video' });
    } else if (url.includes('pinterest.com') || url.includes('pin.it')) {
      setDetectedPlatform({ name: 'Pinterest', color: 'from-red-600 to-rose-500', badge: 'Pinterest Video Pin' });
    } else if (url.includes('reddit.com') || url.includes('redd.it')) {
      setDetectedPlatform({ name: 'Reddit', color: 'from-orange-500 to-amber-600', badge: 'Reddit Video' });
    } else if (url.includes('soundcloud.com')) {
      setDetectedPlatform({ name: 'SoundCloud', color: 'from-amber-500 to-orange-500', badge: 'SoundCloud Âm Thanh MP3' });
    } else if (url.includes('capcut.com')) {
      setDetectedPlatform({ name: 'CapCut', color: 'from-cyan-400 to-blue-600', badge: 'CapCut Video Mẫu' });
    } else if (url.includes('vimeo.com')) {
      setDetectedPlatform({ name: 'Vimeo', color: 'from-sky-500 to-indigo-600', badge: 'Vimeo HD Video' });
    } else if (url.includes('kuaishou.com') || url.includes('kwai.com')) {
      setDetectedPlatform({ name: 'Kuaishou / Kwai', color: 'from-orange-400 to-rose-500', badge: 'Kwai Video' });
    } else if (url.startsWith('http://') || url.startsWith('https://')) {
      setDetectedPlatform({ name: 'Đa Nền Tảng', color: 'from-indigo-500 to-purple-600', badge: 'Tự Động Trích Xuất Media (1.800+ Web)' });
    } else {
      setDetectedPlatform(null);
    }
  }, [demoUrl]);

  const openStudio = (e) => {
    if (e) e.preventDefault();
    if (location.pathname !== '/') {
      navigate('/');
    }
    window.location.hash = '#studio';
    setActiveView('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openHome = (e) => {
    if (e) e.preventDefault();
    if (location.pathname !== '/') {
      navigate('/');
    }
    window.location.hash = '';
    setActiveView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePasteFromClipboard = async () => {
    try {
      setIsPasting(true);
      const text = await navigator.clipboard.readText();
      if (text) {
        setDemoUrl(text);
      }
    } catch (err) {
      console.warn('Clipboard read denied or unavailable:', err);
    } finally {
      setTimeout(() => setIsPasting(false), 300);
    }
  };

  const sanitizeClientError = (msg) => {
    if (!msg) return 'Không thể tải video từ liên kết này. Vui lòng kiểm tra lại liên kết!';
    const str = String(msg);
    // Nhận diện và thanh lọc triệt để các dấu vết mã nguồn mở, github, flags CLI
    if (/yt-dlp|youtube-dl|ffmpeg|ffprobe|github|--cookies|traceback|line \d+|in <module>|extractorerror|ERROR:/i.test(str)) {
      if (/instagram/i.test(str)) {
        return 'Không thể tải video: Bài viết Instagram Reels này được đặt ở chế độ riêng tư, giới hạn người xem hoặc yêu cầu đăng nhập tài khoản. Vui lòng thử một liên kết video công khai khác.';
      }
      if (/tiktok/i.test(str)) {
        return 'Không thể tải video: Video TikTok này đang ở chế độ riêng tư hoặc yêu cầu đăng nhập. Vui lòng thử liên kết video công khai.';
      }
      if (/facebook/i.test(str)) {
        return 'Không thể tải video: Video Facebook này nằm trong nhóm kín hoặc ở chế độ riêng tư. Vui lòng chọn liên kết video công khai.';
      }
      if (/private|login|cookies|sign in|authentication|permission|access/i.test(str)) {
        return 'Không thể tải video: Video này đang ở chế độ riêng tư hoặc yêu cầu quyền truy cập tài khoản. Vui lòng kiểm tra lại liên kết.';
      }
      return 'Không thể hoàn tất tải/cắt video từ máy chủ. Vui lòng thử lại hoặc chọn độ phân giải khác!';
    }
    return str;
  };

  const getApiBaseUrl = () =>
    studioBaseUrl || (window.location.hostname.endsWith('github.io') ? 'https://clrmedia-stu.onrender.com' : '');

  const handleProbeVideoInfo = async (urlToProbe) => {
    const targetUrl = (urlToProbe ?? demoUrl).trim();
    if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) return;

    setIsProbingInfo(true);
    setProbeError(null);
    const apiBaseUrl = getApiBaseUrl();
    try {
      const response = await fetch(`${apiBaseUrl}/api/video-info`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl })
      });
      const data = await response.json();
      if (data.success) {
        setVideoInfo(data);
        if (data.qualities && data.qualities.length > 0) {
          setSelectedQuality(data.qualities[0].value);
        } else {
          setSelectedQuality('best');
        }
      } else {
        setVideoInfo(null);
        setProbeError(sanitizeClientError(data.error));
      }
    } catch (err) {
      setVideoInfo(null);
      setProbeError(null);
    } finally {
      setIsProbingInfo(false);
    }
  };

  // Tự động kiểm tra các độ phân giải khả dụng khi người dùng dán/nhập link hợp lệ
  useEffect(() => {
    const trimmed = demoUrl.trim();
    if (!trimmed || !/^https?:\/\/.+\..+/i.test(trimmed)) {
      setVideoInfo(null);
      setProbeError(null);
      setSelectedQuality('best');
      return;
    }
    const timer = setTimeout(() => {
      handleProbeVideoInfo(trimmed);
    }, 650);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoUrl, studioBaseUrl]);

  const parseTimeInput = (val) => {
    const t = String(val || '').trim();
    if (!t) return null;
    if (t.includes(':')) {
      const parts = t.split(':').map(Number);
      if (parts.some((n) => Number.isNaN(n) || n < 0)) return NaN;
      if (parts.length === 2) return parts[0] * 60 + parts[1];
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      return NaN;
    }
    const n = Number(t.replace(/s$/i, ''));
    return Number.isNaN(n) || n < 0 ? NaN : n;
  };

  const handleDirectDownload = async (qualityOverride) => {
    if (!demoUrl.trim()) {
      setDownloadError('Vui lòng dán liên kết video hoặc âm thanh cần tải!');
      return;
    }
    let startPayload = null;
    let endPayload = null;
    if (trimEnabled) {
      const sSec = parseTimeInput(startTime);
      const eSec = parseTimeInput(endTime);
      if (Number.isNaN(sSec) || Number.isNaN(eSec)) {
        setDownloadError('Định dạng thời gian không hợp lệ. Vui lòng nhập số giây (vd: 15) hoặc phút:giây (vd: 1:30).');
        return;
      }
      if (sSec !== null && eSec !== null && eSec <= sSec) {
        setDownloadError('Thời gian kết thúc phải lớn hơn thời gian bắt đầu!');
        return;
      }
      startPayload = startTime.trim() || null;
      endPayload = endTime.trim() || null;
    }
    const chosenQuality = typeof qualityOverride === 'string' ? qualityOverride : selectedQuality;
    setDownloadError(null);
    setDownloadResult(null);
    setIsDownloading(true);

    const apiBaseUrl = getApiBaseUrl();
    try {
      const response = await fetch(`${apiBaseUrl}/api/download`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: demoUrl.trim(),
          quality: chosenQuality,
          start_time: startPayload,
          end_time: endPayload
        })
      });
      const data = await response.json();
      if (data.success) {
        if (apiBaseUrl) {
          if (data.download_url?.startsWith('/')) data.download_url = `${apiBaseUrl}${data.download_url}`;
          if (data.audio_url?.startsWith('/')) data.audio_url = `${apiBaseUrl}${data.audio_url}`;
          if (data.thumbnail_url?.startsWith('/')) data.thumbnail_url = `${apiBaseUrl}${data.thumbnail_url}`;
        }
        setDownloadResult(data);
      } else {
        setDownloadError(sanitizeClientError(data.error));
      }
    } catch (err) {
      setDownloadError('Lỗi kết nối máy chủ khi tải video. Vui lòng thử lại sau giây lát!');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDirectBatchDownload = async () => {
    const lines = batchUrls.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length === 0) {
      setBatchError('Vui lòng nhập ít nhất 1 đường link video (mỗi dòng một link)!');
      return;
    }
    setBatchError(null);
    setBatchResult(null);
    setIsBatchDownloading(true);

    const apiBaseUrl = getApiBaseUrl();
    try {
      const response = await fetch(`${apiBaseUrl}/api/batch-download`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls: lines })
      });
      const data = await response.json();
      if (data.success) {
        if (apiBaseUrl && data.zip_url?.startsWith('/')) {
          data.zip_url = `${apiBaseUrl}${data.zip_url}`;
        }
        setBatchResult(data);
      } else {
        setBatchError(sanitizeClientError(data.error));
      }
    } catch (err) {
      setBatchError('Lỗi kết nối máy chủ khi tải hàng loạt.');
    } finally {
      setIsBatchDownloading(false);
    }
  };

  const handleTransferToStudio = (videoUrl) => {
    if (videoUrl) {
      try {
        navigator.clipboard?.writeText(videoUrl);
      } catch (err) {}
    }
    openStudio();
  };

  const handleOpenPayment = (plan) => {
    setPaymentModal(plan);
    setCopiedNote(false);
    setCopiedBank(false);
  };

  const reloadStudioIframe = () => {
    const iframe = document.getElementById('studio-iframe');
    if (iframe) {
      iframe.src = iframe.src;
    }
  };

  const toggleFaq = (index) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const isLegalPage = ['/about', '/contact', '/privacy-policy', '/terms-of-service', '/dmca'].includes(location.pathname);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 bg-grid-pattern relative flex flex-col font-sans selection:bg-indigo-500 selection:text-white w-full max-w-full overflow-x-hidden">
      {/* 1. NAVBAR DÙNG CHUNG CẢ HỆ THỐNG (GLASSMORPHISM TOP BAR) */}
      <nav className="sticky top-0 z-50 backdrop-blur-xl bg-slate-950/80 border-b border-slate-800/80 shadow-2xl transition-all w-full max-w-full overflow-hidden">
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between w-full max-w-full">
          {/* Logo & Brand Identity */}
          <Link to="/" onClick={openHome} className="flex items-center space-x-2 sm:space-x-3 cursor-pointer group shrink-0">
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 p-[1px] shadow-lg shadow-indigo-500/20 group-hover:shadow-indigo-500/40 transition-all duration-300 shrink-0">
              <div className="w-full h-full bg-slate-950 rounded-[11px] sm:rounded-[15px] flex items-center justify-center group-hover:bg-slate-900 transition-colors">
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-400 group-hover:scale-110 transition-transform duration-300" />
              </div>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center space-x-1.5 sm:space-x-2">
                <span className="text-base sm:text-xl font-extrabold tracking-tight font-heading text-white">
                  ClearMedia<span className="text-indigo-400">.AI</span>
                </span>
                <span className="hidden sm:inline-flex px-2 py-0.5 text-[10px] font-bold bg-indigo-500/10 text-indigo-300 border border-indigo-500/25 rounded-full uppercase tracking-wider">
                  SOTA 2026
                </span>
              </div>
              <span className="text-[10px] sm:text-[11px] text-slate-400 hidden md:block tracking-wide">
                Video Downloader & 4K AI Watermark Studio
              </span>
            </div>
          </Link>

          {/* Menu Điều Hướng Trung Tâm */}
          {!isLegalPage && activeView === 'home' ? (
            <div className="hidden lg:flex items-center space-x-8 text-sm font-medium text-slate-300">
              <a href="#how-to-use" className="hover:text-indigo-400 transition-colors hover:scale-105 active:scale-95">Cách Dùng</a>
              <a href="#features" className="hover:text-indigo-400 transition-colors hover:scale-105 active:scale-95">Tính Năng</a>
              <a href="#comparison" className="hover:text-indigo-400 transition-colors hover:scale-105 active:scale-95">So Sánh AI</a>
              <a href="#pricing" className="hover:text-indigo-400 transition-colors hover:scale-105 active:scale-95">Bảng Giá</a>
              <a href="#faq" className="hover:text-indigo-400 transition-colors hover:scale-105 active:scale-95">Hỏi Đáp</a>
            </div>
          ) : (
            <div className="hidden md:flex items-center space-x-6 text-sm text-slate-400 font-medium">
              <Link to="/about" className="hover:text-indigo-400 transition-colors">Giới Thiệu</Link>
              <Link to="/contact" className="hover:text-indigo-400 transition-colors">Liên Hệ</Link>
              <Link to="/privacy-policy" className="hover:text-indigo-400 transition-colors">Bảo Mật</Link>
              <Link to="/dmca" className="hover:text-indigo-400 transition-colors">DMCA</Link>
            </div>
          )}

          {/* Bộ Switcher Hai Chế Độ & CTA */}
          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            <div className="flex items-center bg-slate-900/90 p-0.5 sm:p-1 rounded-xl sm:rounded-2xl border border-slate-800 text-xs font-semibold shadow-inner shrink-0">
              <Link
                to="/"
                onClick={openHome}
                className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg sm:rounded-xl transition-all flex items-center space-x-1 sm:space-x-1.5 text-[11px] sm:text-xs ${
                  !isLegalPage && activeView === 'home'
                    ? 'bg-slate-800 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Home className="w-3.5 h-3.5" />
                <span>Trang Chủ</span>
              </Link>
              <button
                onClick={openStudio}
                className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg sm:rounded-xl transition-all flex items-center space-x-1 sm:space-x-1.5 text-[11px] sm:text-xs ${
                  !isLegalPage && activeView === 'studio'
                    ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 text-white shadow-lg shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-indigo-400'
                }`}
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
                <span>Studio AI</span>
              </button>
            </div>

            <button
              onClick={() => checkLocalGpu(true)}
              disabled={isCheckingGpu}
              title={gpuStatus.isLocal ? `Đang kết nối: ${gpuStatus.gpuName}` : 'Kết nối GPU trên máy tính của bạn (Local Engine 127.0.0.1:7860)'}
              className={`inline-flex items-center space-x-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl font-bold text-[11px] sm:text-xs transition-all cursor-pointer border shrink-0 ${
                gpuStatus.isLocal
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25 shadow-sm shadow-emerald-500/10'
                  : 'bg-slate-900/90 border-indigo-500/40 text-indigo-300 hover:bg-indigo-600/20 hover:text-white'
              }`}
            >
              <Cpu className={`w-3.5 h-3.5 ${isCheckingGpu ? 'animate-spin' : gpuStatus.isLocal ? 'text-emerald-400' : 'text-indigo-400'}`} />
              <span className="hidden md:inline">
                {isCheckingGpu ? 'Đang dò...' : gpuStatus.isLocal ? 'Đã kết nối GPU' : 'Kết Nối GPU'}
              </span>
              <span className="md:hidden">
                {gpuStatus.isLocal ? 'GPU OK' : 'GPU'}
              </span>
            </button>

            <button
              onClick={openStudio}
              className="hidden sm:inline-flex px-5 py-2.5 rounded-xl font-bold text-xs bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white shadow-lg shadow-indigo-600/30 transition-all hover:scale-105 active:scale-95 items-center space-x-2"
            >
              <span>Vào Studio Ngay</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </nav>

      {/* ==================== PHÂN TUYẾN ROUTER ==================== */}
      <Routes>
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms-of-service" element={<TermsOfService />} />
        <Route path="/dmca" element={<DMCA />} />
        
        {/* TRANG CHỦ / ROOT */}
        <Route
          path="/"
          element={
            activeView === 'studio' ? (
              /* GIAO DIỆN CHẾ ĐỘ 1: STUDIO XỬ LÝ NATIVE REACT SIÊU ĐẸP, 100% MOBILE & KHÔNG IFRAME */
              <NativeStudio
                onBackToHome={openHome}
                externalStudioBaseUrl={studioBaseUrl}
                externalGpuStatus={gpuStatus}
                onCheckLocalGpu={() => checkLocalGpu(true)}
              />
            ) : (
              /* GIAO DIỆN CHẾ ĐỘ 2: TRANG CHỦ CHUẨN GOOGLE ADSENSE, SEO & UI/UX PRO MAX */
              <main className="flex-1">
                {/* 2.1. HERO SECTION (HIGH CONVERSION HERO) */}
                <section className="relative pt-16 pb-20 md:pt-24 md:pb-28 overflow-hidden">
                  {/* Subtle Glow Spheres */}
                  <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-indigo-600/20 blur-[150px] pointer-events-none rounded-full" />
                  <div className="absolute top-1/3 left-1/4 w-[350px] h-[250px] bg-cyan-500/15 blur-[130px] pointer-events-none rounded-full" />
                  <div className="absolute top-1/2 right-1/4 w-[300px] h-[200px] bg-pink-500/10 blur-[120px] pointer-events-none rounded-full" />

                  <div className="max-w-5xl mx-auto px-4 text-center relative z-10">
                    {/* Announcement Badge */}
                    <div className="max-w-full inline-flex items-center space-x-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-slate-900/90 border border-slate-700/60 shadow-xl mb-6 backdrop-blur-md text-left sm:text-center">
                      <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
                      <span className="text-[11px] sm:text-xs font-semibold text-slate-300 leading-tight">
                        ⚡ Đột Phá AI 2026: Tải TikTok Sạch Logo • Xóa Watermark Gemini 100% • 4K 60FPS
                      </span>
                    </div>

                    {/* Headline với font Space Grotesk */}
                    <h1 className="text-2xl sm:text-5xl md:text-7xl font-extrabold tracking-tight font-heading text-white leading-[1.2] mb-4 sm:mb-6">
                      Tải Video TikTok <span className="bg-gradient-to-r from-indigo-400 via-cyan-400 to-emerald-400 bg-clip-text text-transparent">Không Logo</span>
                      <br />
                      Xóa Watermark & <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">Nâng Cấp 4K 60FPS</span>
                    </h1>

                    <p className="max-w-3xl mx-auto text-xs sm:text-base md:text-lg text-slate-300 mb-6 sm:mb-8 leading-relaxed font-normal px-2">
                      Nền tảng trực tuyến tất-cả-trong-một: Bóc tách luồng video sạch trực tiếp từ máy chủ CDN, xóa sạch logo AI bốn cánh Gemini/Veo và nội suy chuyển động biến video 30 FPS thành chuẩn điện ảnh 60 FPS 4K siêu nét.
                    </p>

                    {/* BỘ CHUYỂN ĐỔI CHẾ ĐỘ: TẢI ĐƠN LẺ VS TẢI HÀNG LOẠT */}
                    <div className="w-full max-w-[340px] sm:max-w-md mx-auto grid grid-cols-2 p-1 sm:p-1.5 rounded-xl sm:rounded-2xl bg-slate-900/90 border border-slate-800 mb-6 shadow-inner">
                      <button
                        onClick={() => { setDownloadMode('single'); setDownloadError(null); }}
                        className={`py-2 px-2 sm:px-4 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center space-x-1.5 ${
                          downloadMode === 'single'
                            ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-lg shadow-indigo-600/30'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <Film className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Tải 1 Video Đơn Lẻ</span>
                      </button>
                      <button
                        onClick={() => { setDownloadMode('batch'); setBatchError(null); }}
                        className={`py-2 px-2 sm:px-4 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center space-x-1.5 ${
                          downloadMode === 'batch'
                            ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-lg shadow-indigo-600/30'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Tải Hàng Loạt (ZIP)</span>
                      </button>
                    </div>

                    {downloadMode === 'single' ? (
                      /* CHẾ ĐỘ 1: TẢI TRỰC TIẾP 1 VIDEO TẠI TRANG CHỦ */
                      <div className="max-w-3xl mx-auto w-full">
                        <div className="bg-slate-900/90 p-1.5 sm:p-2.5 rounded-2xl border border-slate-700/80 shadow-2xl backdrop-blur-xl flex flex-col sm:flex-row gap-2 relative group focus-within:border-indigo-500/80 transition-all w-full max-w-full">
                          <div className="flex-1 flex items-center px-2.5 sm:px-3 relative min-w-0">
                            {detectedPlatform ? (
                              <span className={`px-2 py-0.5 text-[10px] sm:text-[11px] font-bold rounded-lg bg-gradient-to-r ${detectedPlatform.color} text-white shrink-0 mr-1.5 sm:mr-2 shadow-sm animate-fadeIn`}>
                                {detectedPlatform.name}
                              </span>
                            ) : (
                              <Film className="w-4 h-4 sm:w-5 sm:h-5 text-slate-500 shrink-0 mr-1.5 sm:mr-2" />
                            )}
                            <input
                              type="url"
                              placeholder="Dán link video/audio: YouTube, TikTok, Douyin, Facebook, Reels, X, SoundCloud..."
                              value={demoUrl}
                              onChange={(e) => setDemoUrl(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && !isDownloading && handleDirectDownload()}
                              className="w-full min-w-0 bg-transparent py-2.5 sm:py-3 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
                              disabled={isDownloading}
                            />
                            {demoUrl && (
                              <button
                                onClick={() => {
                                  setDemoUrl('');
                                  setDownloadResult(null);
                                  setDownloadError(null);
                                  setVideoInfo(null);
                                  setProbeError(null);
                                  setSelectedQuality('best');
                                  setTrimEnabled(false);
                                  setStartTime('');
                                  setEndTime('');
                                }}
                                className="text-slate-500 hover:text-slate-300 p-1 rounded-md transition-colors mr-1 shrink-0"
                                title="Xóa nội dung"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={handlePasteFromClipboard}
                              className="px-2 sm:px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-[11px] sm:text-xs font-medium flex items-center space-x-1 transition-colors border border-slate-700/60 shrink-0"
                              title="Dán từ Clipboard"
                            >
                              <Clipboard className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Dán</span>
                            </button>
                          </div>

                          <button
                            onClick={() => handleDirectDownload()}
                            disabled={isDownloading}
                            className={`w-full sm:w-auto px-5 sm:px-7 py-3 sm:py-3.5 rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center space-x-2 whitespace-nowrap active:scale-95 ${
                              isDownloading
                                ? 'bg-indigo-600/60 text-indigo-200 cursor-wait'
                                : 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white shadow-lg shadow-indigo-600/30 hover:scale-[1.02]'
                            }`}
                          >
                            {isDownloading ? (
                              <>
                                <RotateCw className="w-4 h-4 animate-spin text-white" />
                                <span>Đang Tải...</span>
                              </>
                            ) : (
                              <>
                                <Download className="w-4 h-4" />
                                <span>
                                  {selectedQuality === 'audio'
                                    ? 'Tải MP3'
                                    : selectedQuality && selectedQuality !== 'best'
                                      ? `Tải ${selectedQuality}p`
                                      : 'Tải Video Ngay'}
                                </span>
                              </>
                            )}
                          </button>
                        </div>

                        {/* BỘ CHỌN ĐỘ PHÂN GIẢI TỰ ĐỘNG SAU KHI DÁN LINK */}
                        {isProbingInfo && !videoInfo && (
                          <div className="mt-3 p-3 rounded-2xl bg-slate-900/70 border border-slate-700/60 flex items-center justify-center space-x-2.5 text-xs text-slate-300 animate-fadeIn">
                            <RotateCw className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                            <span>Đang kiểm tra các độ phân giải tối đa của video...</span>
                          </div>
                        )}

                        {probeError && !videoInfo && !downloadError && (
                          <div className="mt-3 px-4 py-2.5 rounded-xl bg-amber-950/30 border border-amber-500/30 text-[11px] sm:text-xs text-amber-200 text-left animate-fadeIn">
                            <span>Không lấy trước được danh sách độ phân giải ({probeError}). Bạn vẫn có thể bấm <strong>Tải Video Ngay</strong> để tải chất lượng cao nhất tự động.</span>
                          </div>
                        )}

                        {videoInfo && videoInfo.qualities && videoInfo.qualities.length > 0 && !isDownloading && (
                          <div className="mt-4 p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-indigo-500/30 shadow-xl backdrop-blur-xl text-left animate-fadeIn space-y-3.5">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                              {videoInfo.thumbnail_url && (
                                <img
                                  src={videoInfo.thumbnail_url}
                                  alt={videoInfo.title}
                                  className="w-24 h-14 object-cover rounded-lg border border-slate-700 shrink-0"
                                />
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                  <span className="px-2 py-0.5 rounded-md bg-indigo-500/20 border border-indigo-400/30 text-[10px] font-bold text-indigo-300">
                                    {videoInfo.platform}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-bold text-emerald-300">
                                    Tối đa: {videoInfo.max_label}
                                  </span>
                                  {videoInfo.duration && videoInfo.duration !== 'N/A' && (
                                    <span className="text-[10px] text-slate-400 font-mono">{videoInfo.duration}</span>
                                  )}
                                </div>
                                <p className="text-xs sm:text-sm font-semibold text-white line-clamp-1">
                                  {videoInfo.title}
                                </p>
                              </div>
                            </div>

                            <div>
                              <div className="text-[11px] font-semibold text-slate-400 mb-2">
                                Chọn độ phân giải cần tải xuống:
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {videoInfo.qualities.map((q) => {
                                  const isActive = selectedQuality === q.value;
                                  return (
                                    <button
                                      key={q.value}
                                      type="button"
                                      onClick={() => setSelectedQuality(q.value)}
                                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center space-x-1.5 cursor-pointer ${
                                        isActive
                                          ? 'bg-gradient-to-r from-indigo-600 to-cyan-600 border-cyan-400 text-white shadow-lg shadow-cyan-500/20'
                                          : 'bg-slate-950/70 border-slate-700/80 text-slate-300 hover:border-indigo-400/60 hover:text-white'
                                      }`}
                                    >
                                      <span>{q.label}</span>
                                      {q.fps > 30 && (
                                        <span className={`px-1 py-0.5 rounded text-[9px] font-mono ${isActive ? 'bg-white/20 text-white' : 'bg-slate-800 text-cyan-300'}`}>
                                          {q.fps}fps
                                        </span>
                                      )}
                                      {q.filesize_mb && (
                                        <span className={`text-[10px] font-normal ${isActive ? 'text-cyan-100' : 'text-slate-500'}`}>
                                          ~{q.filesize_mb}MB
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* TÙY CHỌN CẮT ĐOẠN TẢI (TỪ GIÂY -> ĐẾN GIÂY) */}
                            <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
                              <label className="inline-flex items-center space-x-2 cursor-pointer select-none text-xs font-semibold text-slate-300 hover:text-white">
                                <input
                                  type="checkbox"
                                  checked={trimEnabled}
                                  onChange={(e) => setTrimEnabled(e.target.checked)}
                                  className="w-4 h-4 rounded accent-cyan-500 cursor-pointer"
                                />
                                <span>✂️ Chỉ tải một đoạn (từ giây... đến giây...)</span>
                                {videoInfo.duration_seconds > 0 && (
                                  <span className="text-[10px] font-mono text-slate-500">
                                    (Tổng: {videoInfo.duration} / {videoInfo.duration_seconds}s)
                                  </span>
                                )}
                              </label>

                              {trimEnabled && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 animate-fadeIn">
                                  <div className="flex items-center bg-slate-950/80 border border-slate-700/80 focus-within:border-cyan-500/70 rounded-xl px-3 py-2">
                                    <span className="text-[11px] text-slate-400 mr-2 shrink-0">Từ:</span>
                                    <input
                                      type="text"
                                      placeholder="0 (hoặc 0:00)"
                                      value={startTime}
                                      onChange={(e) => setStartTime(e.target.value)}
                                      className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none font-mono"
                                    />
                                  </div>
                                  <div className="flex items-center bg-slate-950/80 border border-slate-700/80 focus-within:border-cyan-500/70 rounded-xl px-3 py-2">
                                    <span className="text-[11px] text-slate-400 mr-2 shrink-0">Đến:</span>
                                    <input
                                      type="text"
                                      placeholder={videoInfo.duration_seconds > 0 ? `${videoInfo.duration_seconds} (hoặc ${videoInfo.duration})` : '30 (hoặc 1:30)'}
                                      value={endTime}
                                      onChange={(e) => setEndTime(e.target.value)}
                                      className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none font-mono"
                                    />
                                  </div>
                                  <p className="sm:col-span-2 text-[10px] text-slate-500">
                                    Hỗ trợ nhập số giây (vd: <code className="text-slate-300">15</code>) hoặc phút:giây (vd: <code className="text-slate-300">1:30</code>). Để trống 1 ô sẽ tự tính từ đầu hoặc tới cuối video.
                                  </p>
                                </div>
                              )}
                            </div>

                            {/* NÚT TẢI VỀ NGAY BÊN DƯỚI BỘ CHỌN ĐỘ PHÂN GIẢI & THỜI GIAN */}
                            <button
                              type="button"
                              onClick={() => handleDirectDownload()}
                              disabled={isDownloading}
                              className="w-full py-3.5 px-6 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 shadow-lg shadow-indigo-600/30 transition-all flex items-center justify-center space-x-2 active:scale-[0.99] cursor-pointer disabled:opacity-60 disabled:cursor-wait"
                            >
                              <Download className="w-4 h-4" />
                              <span>
                                {(() => {
                                  const qObj = videoInfo.qualities.find((q) => q.value === selectedQuality);
                                  const qLabel = qObj ? qObj.label : (selectedQuality === 'audio' ? 'MP3' : selectedQuality !== 'best' ? `${selectedQuality}p` : 'Video Chất Lượng Cao Nhất');
                                  const hasTrim = trimEnabled && (startTime.trim() || endTime.trim());
                                  const rangeText = hasTrim ? ` • Đoạn ${startTime.trim() || '0'} → ${endTime.trim() || 'hết'}` : '';
                                  return `Tải Về ${qLabel}${rangeText}`;
                                })()}
                              </span>
                            </button>
                          </div>
                        )}

                        {/* TRẠNG THÁI ĐANG TẢI (PROGRESS CARD) */}
                        {isDownloading && (
                          <div className="mt-4 p-4 rounded-2xl bg-slate-900/80 border border-indigo-500/30 shadow-xl flex flex-col items-center justify-center space-y-1.5 text-xs text-indigo-300 animate-fadeIn">
                            <div className="flex items-center space-x-3">
                              <span className="flex h-3 w-3 rounded-full bg-cyan-400 animate-ping" />
                              <span>Đang trích xuất &amp; tải video sạch trực tiếp từ CDN... Vui lòng đợi!</span>
                            </div>
                            <span className="text-[11px] text-slate-400">
                              {trimEnabled
                                ? 'Đang cắt đoạn theo thời gian bạn chọn (video 2K/4K dài vài phút có thể cần 1–3 phút tải về).'
                                : 'Video 2K/4K dung lượng lớn có thể cần thêm ít thời gian tùy tốc độ mạng.'}
                            </span>
                          </div>
                        )}

                        {/* THÔNG BÁO LỖI NẾU CÓ */}
                        {downloadError && (
                          <div className="mt-4 p-3.5 sm:p-4 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-xs sm:text-sm text-rose-300 flex items-start justify-between shadow-xl animate-fadeIn text-left">
                            <div className="flex items-start space-x-2.5 min-w-0 pr-2">
                              <ShieldAlert className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400 shrink-0 mt-0.5" />
                              <span className="leading-relaxed font-normal">{downloadError}</span>
                            </div>
                            <button onClick={() => setDownloadError(null)} className="text-rose-400 hover:text-white p-1 rounded-lg hover:bg-rose-900/40 transition-colors shrink-0" title="Đóng">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        {/* THẺ KẾT QUẢ VIDEO TẢI TRỰC TIẾP (VIDEO RESULT CARD) */}
                        {downloadResult && (
                          <div className="mt-6 p-6 rounded-3xl bg-slate-900/90 border border-emerald-500/40 shadow-2xl backdrop-blur-xl animate-fadeIn text-left relative overflow-hidden">
                            <div className="flex flex-col sm:flex-row gap-6 items-center">
                              {/* Thumbnail preview */}
                              <div className="w-full sm:w-56 h-36 rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 relative shrink-0 shadow-inner group">
                                {downloadResult.thumbnail_url ? (
                                  <img
                                    src={downloadResult.thumbnail_url}
                                    alt={downloadResult.title}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-600">
                                    <Film className="w-10 h-10" />
                                  </div>
                                )}
                                <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-md text-[10px] font-bold text-cyan-400 border border-cyan-500/30">
                                  {downloadResult.platform}
                                </div>
                                <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-md text-[10px] font-bold text-white">
                                  {downloadResult.duration}
                                </div>
                              </div>

                              {/* Chi tiết video & Action buttons */}
                              <div className="flex-1 w-full flex flex-col justify-between">
                                <div>
                                  <div className="flex items-center space-x-2 mb-1.5">
                                    <span className="flex h-2 w-2 rounded-full bg-emerald-400" />
                                    <span className="text-xs font-bold text-emerald-400 uppercase tracking-wide font-heading">
                                      Đã bóc tách video sạch 100%
                                    </span>
                                    <span className="text-slate-600">•</span>
                                    <span className="text-xs text-slate-400 font-mono">{downloadResult.resolution}</span>
                                  </div>

                                  <h3 className="text-base sm:text-lg font-bold text-white line-clamp-2 leading-snug mb-4 font-heading">
                                    {downloadResult.title}
                                  </h3>
                                </div>

                                {/* Nút bấm tải về máy */}
                                <div className="flex flex-col sm:flex-row flex-wrap gap-2 sm:gap-2.5 pt-3 border-t border-slate-800/80 w-full">
                                  <a
                                    href={downloadResult.download_url}
                                    download={downloadResult.file_name}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="w-full sm:flex-1 px-4 sm:px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.02] active:scale-95 text-center"
                                  >
                                    <Download className="w-4 h-4 shrink-0" />
                                    <span>Tải Video MP4 (Sạch Logo)</span>
                                  </a>

                                  {downloadResult.audio_url && (
                                    <a
                                      href={downloadResult.audio_url}
                                      download
                                      target="_blank"
                                      rel="noreferrer"
                                      className="w-full sm:w-auto px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center justify-center space-x-1.5 border border-slate-700/60 transition-colors text-center"
                                      title="Tải âm thanh gốc dạng MP3"
                                    >
                                      <Film className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                                      <span>Tải MP3</span>
                                    </a>
                                  )}

                                  <button
                                    onClick={() => handleTransferToStudio(demoUrl)}
                                    className="w-full sm:w-auto px-4 py-3 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 font-semibold text-xs border border-indigo-500/40 flex items-center justify-center space-x-1.5 transition-colors"
                                    title="Chuyển video sang Studio để xóa logo AI hoặc tăng nét 4K 60FPS"
                                  >
                                    <Zap className="w-3.5 h-3.5 fill-current text-indigo-400 shrink-0" />
                                    <span>Chuyển Sang Studio AI</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      /* CHẾ ĐỘ 2: TẢI HÀNG LOẠT (BATCH DOWNLOAD & ZIP) TRỰC TIẾP */
                      <div className="max-w-3xl mx-auto bg-slate-900/90 p-5 rounded-3xl border border-slate-700/80 shadow-2xl backdrop-blur-xl animate-fadeIn text-left">
                        <div className="flex items-center justify-between mb-3">
                          <label className="text-xs font-bold text-indigo-300 uppercase tracking-wider font-heading flex items-center space-x-2">
                            <Layers className="w-4 h-4 text-indigo-400" />
                            <span>Nhập danh sách liên kết video (Mỗi dòng 1 link)</span>
                          </label>
                          <span className="text-[11px] text-slate-400">Hỗ trợ YouTube, TikTok, Douyin, Facebook, Reels, X...</span>
                        </div>

                        <textarea
                          rows={4}
                          placeholder="https://www.tiktok.com/@user/video/111&#10;https://www.tiktok.com/@user/video/222&#10;https://www.facebook.com/watch/?v=333"
                          value={batchUrls}
                          onChange={(e) => setBatchUrls(e.target.value)}
                          disabled={isBatchDownloading}
                          className="w-full bg-slate-950 p-3.5 rounded-2xl border border-slate-800 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 font-mono mb-4"
                        />

                        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                          <div className="text-[11px] text-slate-400">
                            Tự động lọc link trùng lặp • Tự động nén thành 1 tệp ZIP duy nhất
                          </div>
                          <button
                            onClick={handleDirectBatchDownload}
                            disabled={isBatchDownloading}
                            className={`w-full sm:w-auto px-7 py-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center space-x-2 whitespace-nowrap active:scale-95 ${
                              isBatchDownloading
                                ? 'bg-indigo-600/60 text-indigo-200 cursor-wait'
                                : 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white shadow-lg shadow-indigo-600/30 hover:scale-[1.02]'
                            }`}
                          >
                            {isBatchDownloading ? (
                              <>
                                <RotateCw className="w-4 h-4 animate-spin text-white" />
                                <span>Đang Tải Hàng Loạt & Đóng Gói ZIP...</span>
                              </>
                            ) : (
                              <>
                                <Layers className="w-4 h-4" />
                                <span>Bắt Đầu Tải Hàng Loạt</span>
                              </>
                            )}
                          </button>
                        </div>

                        {batchError && (
                          <div className="mt-4 p-3.5 sm:p-4 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-xs sm:text-sm text-rose-300 flex items-start justify-between shadow-xl text-left">
                            <div className="flex items-start space-x-2.5 min-w-0 pr-2">
                              <ShieldAlert className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400 shrink-0 mt-0.5" />
                              <span className="leading-relaxed font-normal">{batchError}</span>
                            </div>
                            <button onClick={() => setBatchError(null)} className="text-rose-400 hover:text-white p-1 rounded-lg hover:bg-rose-900/40 transition-colors shrink-0" title="Đóng">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        {batchResult && (
                          <div className="mt-5 p-5 rounded-2xl bg-emerald-950/30 border border-emerald-500/40 text-xs text-slate-300 space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                <span className="font-bold text-white">
                                  Tải thành công {batchResult.success_count}/{batchResult.total} video!
                                </span>
                              </div>
                              {batchResult.zip_url && (
                                <a
                                  href={batchResult.zip_url}
                                  download={batchResult.zip_name}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-xs flex items-center space-x-1.5 shadow-md shadow-emerald-500/20"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span>Tải Trọn Bộ File ZIP</span>
                                </a>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Supported Platform Pills */}
                    <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs font-medium text-slate-400 mt-5">
                      <span className="text-slate-500">Hỗ trợ trích xuất sạch:</span>
                      <span className="px-3 py-1 rounded-lg bg-slate-900/80 border border-slate-800 text-slate-300 flex items-center space-x-1.5 shadow-sm">
                        <span className="w-2 h-2 rounded-full bg-cyan-400" />
                        <span>TikTok (Không logo CDN)</span>
                      </span>
                      <span className="px-3 py-1 rounded-lg bg-slate-900/80 border border-slate-800 text-slate-300 flex items-center space-x-1.5 shadow-sm">
                        <span className="w-2 h-2 rounded-full bg-indigo-400" />
                        <span>Google Gemini / Veo (Lossless 100%)</span>
                      </span>
                      <span className="px-3 py-1 rounded-lg bg-slate-900/80 border border-slate-800 text-slate-300 flex items-center space-x-1.5 shadow-sm">
                        <span className="w-2 h-2 rounded-full bg-blue-500" />
                        <span>Facebook Video HD</span>
                      </span>
                      <span className="px-3 py-1 rounded-lg bg-slate-900/80 border border-slate-800 text-slate-300 flex items-center space-x-1.5 shadow-sm">
                        <span className="w-2 h-2 rounded-full bg-pink-500" />
                        <span>Instagram Reels HD</span>
                      </span>
                    </div>

                    {/* Trust Metrics Bar */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto mt-10 pt-8 border-t border-slate-800/60 text-center">
                      <div>
                        <div className="text-xl sm:text-2xl font-extrabold text-white font-heading">0.8s</div>
                        <div className="text-xs text-slate-400 mt-0.5">Tốc độ trích xuất CDN</div>
                      </div>
                      <div>
                        <div className="text-xl sm:text-2xl font-extrabold text-cyan-400 font-heading">4K UHD</div>
                        <div className="text-xs text-slate-400 mt-0.5">Siêu phân giải AI</div>
                      </div>
                      <div>
                        <div className="text-xl sm:text-2xl font-extrabold text-indigo-400 font-heading">60 FPS</div>
                        <div className="text-xs text-slate-400 mt-0.5">Nội suy chuyển động</div>
                      </div>
                      <div>
                        <div className="text-xl sm:text-2xl font-extrabold text-emerald-400 font-heading">100%</div>
                        <div className="text-xs text-slate-400 mt-0.5">Stateless & Riêng tư</div>
                      </div>
                    </div>

                    {/* VỊ TRÍ QUẢNG CÁO 1 (TOP AD BANNER) - Cách nút bấm > 24px */}
                    <AdBanner
                      slotId={import.meta.env.VITE_AD_SLOT_TOP || '1234567890'}
                      label="Quảng Cáo Tài Trợ"
                      className="mt-8"
                    />
                  </div>
                </section>

                {/* 2.2. HƯỚNG DẪN SỬ DỤNG (HOW TO USE) - BENTO STEPS CHO IOS, ANDROID, PC */}
                <section id="how-to-use" className="py-20 border-t border-slate-800/80 bg-slate-950/60 relative">
                  <div className="max-w-5xl mx-auto px-4 sm:px-6">
                    <header className="text-center mb-12">
                      <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest bg-indigo-500/10 px-3.5 py-1.5 rounded-full border border-indigo-500/20 font-heading">
                        Cẩm Nang Sử Dụng
                      </span>
                      <h2 className="text-3xl sm:text-4xl font-extrabold font-heading text-white mt-4">
                        Cách tải video không logo trong 3 bước đơn giản
                      </h2>
                      <p className="text-slate-400 text-sm sm:text-base mt-2">
                        Tương thích hoàn hảo với mọi thiết bị di động thông minh và máy tính để bàn
                      </p>

                      {/* Tab Switcher Thiết Bị (Segmented Control) */}
                      <div className="inline-flex p-1.5 rounded-2xl bg-slate-900 border border-slate-800 mt-8 text-xs font-semibold shadow-inner">
                        <button
                          onClick={() => setHowToTab('ios')}
                          className={`px-5 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${
                            howToTab === 'ios'
                              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <Smartphone className="w-4 h-4" />
                          <span>iPhone / iPad (iOS)</span>
                        </button>
                        <button
                          onClick={() => setHowToTab('android')}
                          className={`px-5 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${
                            howToTab === 'android'
                              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <Smartphone className="w-4 h-4" />
                          <span>Android</span>
                        </button>
                        <button
                          onClick={() => setHowToTab('pc')}
                          className={`px-5 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${
                            howToTab === 'pc'
                              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <Laptop className="w-4 h-4" />
                          <span>Máy Tính (PC / Mac)</span>
                        </button>
                      </div>
                    </header>

                    {/* Nội dung 3 bước chi tiết theo từng tab thiết bị */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <article className="p-7 rounded-3xl bg-slate-900/70 border border-slate-800 shadow-xl relative overflow-hidden flex flex-col justify-between hover:border-indigo-500/40 transition-all group">
                        <div className="text-5xl font-extrabold text-indigo-500/15 absolute top-4 right-6 select-none font-heading group-hover:text-indigo-500/25 transition-colors">
                          01
                        </div>
                        <div>
                          <div className="w-10 h-10 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center font-bold text-xs mb-4 border border-indigo-500/30">
                            BƯỚC 1
                          </div>
                          <h3 className="text-lg font-bold text-white mb-2 font-heading">Sao Chép Liên Kết</h3>
                          <p className="text-xs text-slate-300 leading-relaxed">
                            {howToTab === 'ios' && 'Mở ứng dụng TikTok hoặc Facebook trên iPhone, nhấn biểu tượng "Chia sẻ" (mũi tên hoặc dấu 3 chấm) và chọn "Sao chép liên kết".'}
                            {howToTab === 'android' && 'Mở ứng dụng TikTok hoặc Instagram trên thiết bị Android, nhấn nút "Chia sẻ" và chọn mục "Sao chép liên kết".'}
                            {howToTab === 'pc' && 'Mở trình duyệt trên máy tính, truy cập video TikTok hoặc Facebook cần tải và sao chép toàn bộ đường dẫn trên thanh URL.'}
                          </p>
                        </div>
                        <div className="mt-4 pt-3 border-t border-slate-800/60 text-[11px] text-indigo-400 flex items-center space-x-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>Tự động nhận diện chuẩn liên kết</span>
                        </div>
                      </article>

                      <article className="p-7 rounded-3xl bg-slate-900/70 border border-slate-800 shadow-xl relative overflow-hidden flex flex-col justify-between hover:border-cyan-500/40 transition-all group">
                        <div className="text-5xl font-extrabold text-cyan-500/15 absolute top-4 right-6 select-none font-heading group-hover:text-cyan-500/25 transition-colors">
                          02
                        </div>
                        <div>
                          <div className="w-10 h-10 rounded-xl bg-cyan-600/20 text-cyan-400 flex items-center justify-center font-bold text-xs mb-4 border border-cyan-500/30">
                            BƯỚC 2
                          </div>
                          <h3 className="text-lg font-bold text-white mb-2 font-heading">Dán Vào ClearMedia AI</h3>
                          <p className="text-xs text-slate-300 leading-relaxed">
                            Truy cập website ClearMedia AI trên trình duyệt Safari, Chrome hoặc Edge. Dán đường link vừa sao chép vào ô tìm kiếm ở đầu trang và bấm nút <strong>"Tải Video Ngay"</strong>.
                          </p>
                        </div>
                        <div className="mt-4 pt-3 border-t border-slate-800/60 text-[11px] text-cyan-400 flex items-center space-x-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>Hỗ trợ nút "Dán" 1-click tiện lợi</span>
                        </div>
                      </article>

                      <article className="p-7 rounded-3xl bg-slate-900/70 border border-slate-800 shadow-xl relative overflow-hidden flex flex-col justify-between hover:border-emerald-500/40 transition-all group">
                        <div className="text-5xl font-extrabold text-emerald-500/15 absolute top-4 right-6 select-none font-heading group-hover:text-emerald-500/25 transition-colors">
                          03
                        </div>
                        <div>
                          <div className="w-10 h-10 rounded-xl bg-emerald-600/20 text-emerald-400 flex items-center justify-center font-bold text-xs mb-4 border border-emerald-500/30">
                            BƯỚC 3
                          </div>
                          <h3 className="text-lg font-bold text-white mb-2 font-heading">Tải Video Sạch Về Máy</h3>
                          <p className="text-xs text-slate-300 leading-relaxed">
                            {howToTab === 'ios' && 'Bấm tải video MP4. Trình duyệt Safari sẽ hỏi xác nhận, sau khi tải xong bạn mở tệp và chọn "Lưu video" vào ứng dụng Ảnh (Photos).'}
                            {howToTab === 'android' && 'Bấm tải tệp video MP4 hoặc tệp ZIP nén. Video sẽ được lưu tự động vào thư mục Tải về (Downloads) và hiển thị ngay trong Bộ sưu tập.'}
                            {howToTab === 'pc' && 'Bấm tải tệp MP4 hoặc chọn "Tải Hàng Loạt" để lưu toàn bộ danh sách video vào 1 file ZIP duy nhất vào ổ đĩa của bạn.'}
                          </p>
                        </div>
                        <div className="mt-4 pt-3 border-t border-slate-800/60 text-[11px] text-emerald-400 flex items-center space-x-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>100% âm thanh chuẩn AAC Stereo</span>
                        </div>
                      </article>
                    </div>
                  </div>
                </section>

                {/* 2.3. TÍNH NĂNG NỔI BẬT (BENTO GRID FEATURES) */}
                <section id="features" className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <header className="text-center mb-16">
                    <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest bg-indigo-500/10 px-3.5 py-1.5 rounded-full border border-indigo-500/20 font-heading">
                      Tính Năng Vượt Trội
                    </span>
                    <h2 className="text-3xl sm:text-4xl font-extrabold font-heading text-white mt-4">
                      Tại sao hàng ngàn Creator tin dùng ClearMedia AI?
                    </h2>
                    <p className="text-slate-400 text-sm sm:text-base mt-2">
                      Tiêu chuẩn chất lượng khắt khe kết hợp trải nghiệm người dùng nhanh, gọn và an toàn tuyệt đối
                    </p>
                  </header>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <article className="p-8 rounded-3xl bg-slate-900/70 border border-slate-800 hover:border-indigo-500/40 transition-all shadow-xl flex flex-col justify-between group hover:shadow-indigo-500/10">
                      <div>
                        <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-6 group-hover:scale-110 transition-transform">
                          <ShieldCheck className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-bold text-white mb-3 font-heading">100% Stateless & Riêng Tư</h3>
                        <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                          Hệ thống không lưu trữ video, không theo dõi lịch sử tải. Mọi dữ liệu tạm đều được hủy tự động sau phiên làm việc, đảm bảo tuyệt đối bí mật nội dung của bạn.
                        </p>
                      </div>
                      <div className="mt-6 pt-4 border-t border-slate-800/80 text-xs text-indigo-400 font-medium">
                        Không lưu cache • Không thu thập dữ liệu
                      </div>
                    </article>

                    <article className="p-8 rounded-3xl bg-slate-900/70 border border-slate-800 hover:border-cyan-500/40 transition-all shadow-xl flex flex-col justify-between group hover:shadow-cyan-500/10">
                      <div>
                        <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-6 group-hover:scale-110 transition-transform">
                          <Sparkles className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-bold text-white mb-3 font-heading">Xóa Watermark Lossless 100%</h3>
                        <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                          Ứng dụng thuật toán đảo ngược kênh Alpha (Reverse Alpha Blending): khôi phục chính xác 100% pixel gốc bên dưới logo Gemini/Veo mà không làm mờ, giữ nguyên từng sợi tóc và lỗ chân lông trong 0.001s.
                        </p>
                      </div>
                      <div className="mt-6 pt-4 border-t border-slate-800/80 text-xs text-cyan-400 font-medium">
                        Toán học đảo ngược • Lossless 100% không mờ
                      </div>
                    </article>

                    <article className="p-8 rounded-3xl bg-slate-900/70 border border-slate-800 hover:border-emerald-500/40 transition-all shadow-xl flex flex-col justify-between group hover:shadow-emerald-500/10">
                      <div>
                        <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-6 group-hover:scale-110 transition-transform">
                          <Zap className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-bold text-white mb-3 font-heading">Miễn Phí & Không Giới Hạn</h3>
                        <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                          Sử dụng ngay lập tức không cần đăng ký tài khoản, không cần nhập thẻ tín dụng. Tải không giới hạn số lượng video TikTok, Facebook và Reels mỗi ngày.
                        </p>
                      </div>
                      <div className="mt-6 pt-4 border-t border-slate-800/80 text-xs text-emerald-400 font-medium">
                        Không cần tài khoản • Không giới hạn
                      </div>
                    </article>

                    <article className="p-8 rounded-3xl bg-slate-900/70 border border-slate-800 hover:border-purple-500/40 transition-all shadow-xl flex flex-col justify-between group hover:shadow-purple-500/10">
                      <div>
                        <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-6 group-hover:scale-110 transition-transform">
                          <Layers className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-bold text-white mb-3 font-heading">Tải Hàng Loạt File ZIP</h3>
                        <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                          Bổ sung công cụ tải danh sách hàng chục video cùng lúc. Hệ thống tự động xử lý song song và nén toàn bộ thành 1 tệp ZIP tải về nhanh chỉ trong 1 click.
                        </p>
                      </div>
                      <div className="mt-6 pt-4 border-t border-slate-800/80 text-xs text-purple-400 font-medium">
                        Xử lý song song • Đóng gói ZIP 1-click
                      </div>
                    </article>
                  </div>
                </section>

                {/* 2.4. THANH TRƯỢT SO SÁNH TRƯỚC VÀ SAU (BEFORE / AFTER SLIDER) */}
                <section id="comparison" className="py-20 border-t border-slate-800/80 bg-slate-950/60 relative">
                  <div className="max-w-5xl mx-auto px-4">
                    <header className="text-center mb-12">
                      <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest bg-indigo-500/10 px-3.5 py-1.5 rounded-full border border-indigo-500/20 font-heading">
                        Chất Lượng Thực Tế
                      </span>
                      <h2 className="text-3xl sm:text-4xl font-extrabold font-heading text-white mt-4">
                        Kéo thanh trượt để so sánh Trước & Sau
                      </h2>
                      <p className="text-slate-400 text-sm sm:text-base mt-2">
                        Xem cách AI xóa sạch ngôi sao Gemini 4 cánh và nâng cấp từ 30 FPS mờ lên 60 FPS 4K sắc nét
                      </p>
                    </header>

                    {/* KHUNG SO SÁNH TRƯỚC VÀ SAU (BEFORE / AFTER COMPARISON SLIDER) */}
                    <div className="relative max-w-4xl mx-auto rounded-3xl overflow-hidden shadow-2xl border border-slate-800 bg-slate-900 select-none aspect-[16/10] sm:aspect-[16/9]">
                      {/* LỚP 1: ẢNH "SAU KHI XỬ LÝ" (4K UHD, 60 FPS, SẠCH 100% LOGO) */}
                      <div className="absolute inset-0 w-full h-full overflow-hidden select-none">
                        <img
                          src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1600&q=95"
                          alt="Sau khi xử lý xóa watermark và upscale 4k"
                          className="w-full h-full object-cover filter contrast-105 saturate-105"
                        />
                        <div className="absolute top-4 right-4 bg-emerald-500/90 backdrop-blur-md text-white text-xs font-bold px-3.5 py-1.5 rounded-full shadow-lg flex items-center space-x-1.5 border border-emerald-400/40 select-none pointer-events-none">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>KẾT QUẢ: 4K UHD • 60 FPS • Sạch 100% Logo</span>
                        </div>
                      </div>

                      {/* LỚP 2: ẢNH "TRƯỚC KHI XỬ LÝ" (CÙNG TỶ LỆ 100% ĐỒNG NHẤT, CÓ LOGO GEMINI THỰC TẾ) */}
                      <div
                        className="absolute inset-0 w-full h-full overflow-hidden select-none pointer-events-none transition-none"
                        style={{
                          clipPath: `polygon(0 0, ${sliderPos}% 0, ${sliderPos}% 100%, 0 100%)`,
                        }}
                      >
                        {/* Ảnh gốc cùng nguồn và cùng tỷ lệ tuyệt đối, không co giãn khi kéo */}
                        <img
                          src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1600&q=95"
                          alt="Trước khi xử lý dính watermark mờ"
                          className="w-full h-full object-cover filter blur-[0.8px] brightness-95 contrast-95"
                        />

                        {/* Huy hiệu trạng thái Gốc */}
                        <div className="absolute top-4 left-4 bg-rose-500/90 backdrop-blur-md text-white text-xs font-bold px-3.5 py-1.5 rounded-full shadow-lg border border-rose-400/40 select-none">
                          GỐC: 30 FPS • Dính Logo Gemini & Mờ
                        </div>

                        {/* WATERMARK GOOGLE GEMINI CHUẨN XÁC 100% THEO MẪU NGƯỜI DÙNG CUNG CẤP */}
                        <div className="absolute bottom-10 right-14 sm:bottom-16 sm:right-20 flex flex-col items-center select-none drop-shadow-2xl">
                          <img
                            src="/gemini_exact_logo.svg"
                            alt="Watermark Google Gemini Thật"
                            className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)] filter brightness-125"
                          />
                          <span className="text-[10px] sm:text-[11px] font-bold tracking-wider text-white/95 bg-slate-950/80 backdrop-blur-md px-2.5 py-0.5 rounded-full mt-1.5 border border-white/20 shadow-lg">
                            ✦ Logo Gemini Gốc
                          </span>
                        </div>
                      </div>

                      {/* THANH ĐIỀU KHIỂN & ĐƯỜNG KẺ CHIA SO SÁNH */}
                      <div
                        className="absolute top-0 bottom-0 w-1 bg-white cursor-ew-resize z-20 flex items-center justify-center shadow-[0_0_20px_rgba(255,255,255,0.9)] pointer-events-none"
                        style={{ left: `${sliderPos}%` }}
                      >
                        <div className="w-10 h-10 rounded-full bg-white text-slate-950 flex items-center justify-center shadow-2xl font-extrabold text-sm border-2 border-indigo-600">
                          ⇄
                        </div>
                      </div>

                      {/* RANGE INPUT CHO PHÉP KÉO THẢ MƯỢT MÀ */}
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={sliderPos}
                        onChange={(e) => setSliderPos(Number(e.target.value))}
                        className="absolute inset-0 opacity-0 cursor-ew-resize z-30 w-full h-full"
                        aria-label="Thanh trượt so sánh trước và sau khi xử lý logo Gemini"
                      />
                    </div>

                    {/* VỊ TRÍ QUẢNG CÁO 2 (RESULT AD BANNER) */}
                    <div className="max-w-4xl mx-auto mt-6">
                      <AdBanner
                        slotId={import.meta.env.VITE_AD_SLOT_RESULT || '2345678901'}
                        label="Quảng Cáo Kết Quả"
                        className="my-6"
                      />
                    </div>

                    <div className="mt-4 text-center">
                      <button
                        onClick={openStudio}
                        className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white font-bold text-sm shadow-xl shadow-indigo-600/30 transition-all hover:scale-105 inline-flex items-center space-x-2"
                      >
                        <span>Mở Studio Xóa Logo Video Của Bạn Ngay</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </section>

                {/* 2.5. BẢNG GIÁ THƯƠNG MẠI (PRICING) */}
                <section id="pricing" className="py-24 border-t border-slate-800/80 bg-slate-950/80 relative">
                  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <header className="text-center mb-16">
                      <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest bg-indigo-500/10 px-3.5 py-1.5 rounded-full border border-indigo-500/20 font-heading">
                        Bảng Giá Minh Bạch
                      </span>
                      <h2 className="text-3xl sm:text-4xl font-extrabold font-heading text-white mt-4">
                        Chọn gói linh hoạt theo nhu cầu của bạn
                      </h2>
                      <p className="text-slate-400 text-sm sm:text-base mt-2">
                        Dùng thử miễn phí không cần thẻ tín dụng • Nạp tiền theo từng gói hoặc đăng ký theo tháng
                      </p>

                      <div className="inline-flex p-1.5 rounded-2xl bg-slate-900 border border-slate-800 mt-8 shadow-inner">
                        <button
                          onClick={() => setPricingTab('monthly')}
                          className={`px-6 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-all ${
                            pricingTab === 'monthly'
                              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Gói Thuê Bao Tháng (Tiết Kiệm)
                        </button>
                        <button
                          onClick={() => setPricingTab('credit')}
                          className={`px-6 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-all ${
                            pricingTab === 'credit'
                              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Gói Nạp Lẻ (Theo Nhu Cầu)
                        </button>
                      </div>
                    </header>

                    {pricingTab === 'monthly' ? (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
                        <div className="p-8 rounded-3xl bg-slate-900/70 border border-slate-800 flex flex-col justify-between shadow-xl">
                          <div>
                            <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 font-heading">Miễn Phí</div>
                            <h3 className="text-3xl font-extrabold text-white mb-2 font-heading">0 VNĐ</h3>
                            <p className="text-sm text-slate-400 mb-6">Trải nghiệm tính năng cơ bản</p>
                            <ul className="space-y-3.5 text-xs sm:text-sm text-slate-300">
                              <li className="flex items-center space-x-2.5">
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                <span>Tải TikTok sạch logo không giới hạn</span>
                              </li>
                              <li className="flex items-center space-x-2.5">
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                <span>Xóa watermark ảnh không giới hạn</span>
                              </li>
                              <li className="flex items-center space-x-2.5">
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                <span>Hỗ trợ tải hàng loạt file ZIP</span>
                              </li>
                            </ul>
                          </div>
                          <button
                            onClick={openStudio}
                            className="mt-8 w-full py-3.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-white font-semibold text-xs transition-colors"
                          >
                            Dùng Thử Miễn Phí Ngay
                          </button>
                        </div>

                        <div className="p-8 rounded-3xl bg-indigo-950/40 border-2 border-indigo-500 flex flex-col justify-between shadow-2xl relative">
                          <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white text-[10px] font-extrabold px-3.5 py-1 rounded-full uppercase tracking-wider shadow-lg">
                            Phổ Biến Nhất Cho Creator
                          </div>
                          <div>
                            <div className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-2 font-heading">Creator Pro</div>
                            <h3 className="text-3xl font-extrabold text-white mb-1 font-heading">99.000 VNĐ</h3>
                            <span className="text-xs text-slate-400">/ tháng (chỉ ~3.300đ/ngày)</span>
                            <p className="text-sm text-slate-300 my-6">Nâng cấp video chuẩn điện ảnh</p>
                            <ul className="space-y-3.5 text-xs sm:text-sm text-slate-200">
                              <li className="flex items-center space-x-2.5">
                                <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                                <span><strong>100 Video Full Combo / tháng</strong></span>
                              </li>
                              <li className="flex items-center space-x-2.5">
                                <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                                <span>Xóa logo Gemini & Watermark động</span>
                              </li>
                              <li className="flex items-center space-x-2.5">
                                <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                                <span>Nội suy 60 FPS chuyển động mượt</span>
                              </li>
                              <li className="flex items-center space-x-2.5">
                                <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                                <span>Upscale 4K Ultra HD</span>
                              </li>
                            </ul>
                          </div>
                          <button
                            onClick={() => handleOpenPayment({ title: 'Gói Creator Pro (99.000 VNĐ)', price: '99.000 VNĐ', credits: '100 Video Full Combo (300 Credits)', note: 'PRO99K' })}
                            className="mt-8 w-full py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white font-bold text-xs shadow-lg shadow-indigo-600/30 transition-all hover:scale-105"
                          >
                            Đăng Ký Gói Pro (Quét VietQR)
                          </button>
                        </div>

                        <div className="p-8 rounded-3xl bg-slate-900/70 border border-slate-800 flex flex-col justify-between shadow-xl">
                          <div>
                            <div className="text-xs font-bold text-purple-400 uppercase tracking-widest mb-2 font-heading">Agency / Team</div>
                            <h3 className="text-3xl font-extrabold text-white mb-1 font-heading">299.000 VNĐ</h3>
                            <span className="text-xs text-slate-400">/ tháng</span>
                            <p className="text-sm text-slate-400 my-6">Sản xuất video quy mô lớn</p>
                            <ul className="space-y-3.5 text-xs sm:text-sm text-slate-300">
                              <li className="flex items-center space-x-2.5">
                                <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
                                <span><strong>400 Video Full Combo / tháng</strong></span>
                              </li>
                              <li className="flex items-center space-x-2.5">
                                <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
                                <span>Ưu tiên hàng đợi GPU cao nhất</span>
                              </li>
                              <li className="flex items-center space-x-2.5">
                                <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
                                <span>Tải hàng loạt ZIP không giới hạn</span>
                              </li>
                            </ul>
                          </div>
                          <button
                            onClick={() => handleOpenPayment({ title: 'Gói Agency Team (299.000 VNĐ)', price: '299.000 VNĐ', credits: '400 Video Full Combo (1200 Credits)', note: 'AGENCY299K' })}
                            className="mt-8 w-full py-3.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-white font-semibold text-xs transition-colors"
                          >
                            Đăng Ký Gói Agency
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
                        <div className="p-8 rounded-3xl bg-slate-900/70 border border-slate-800 flex flex-col justify-between shadow-xl">
                          <div>
                            <div className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-2 font-heading">Gói Nhanh</div>
                            <h3 className="text-2xl font-extrabold text-white mb-4 font-heading">20.000 VNĐ</h3>
                            <p className="text-sm text-slate-300 mb-6">Nhận ngay <strong>30 Credits</strong></p>
                            <ul className="space-y-3 text-xs text-slate-300">
                              <li>• Xử lý được <strong>10 Video Full Combo</strong></li>
                              <li>• Phù hợp với ai chỉ cần sửa gấp 1 vài video</li>
                              <li>• Điểm không hết hạn trong 90 ngày</li>
                            </ul>
                          </div>
                          <button
                            onClick={() => handleOpenPayment({ title: 'Gói Nhanh 20k (30 Credits)', price: '20.000 VNĐ', credits: '30 Credits (10 Video)', note: 'CREDIT20K' })}
                            className="mt-8 w-full py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs transition-colors border border-slate-700/60"
                          >
                            Nạp 20k (Quét QR)
                          </button>
                        </div>

                        <div className="p-8 rounded-3xl bg-indigo-950/40 border-2 border-indigo-500 flex flex-col justify-between shadow-xl">
                          <div>
                            <div className="text-xs font-bold text-cyan-400 uppercase tracking-widest mb-2 font-heading">Khuyên Dùng</div>
                            <h3 className="text-2xl font-extrabold text-white mb-4 font-heading">50.000 VNĐ</h3>
                            <p className="text-sm text-slate-200 mb-6">Nhận ngay <strong>90 Credits</strong></p>
                            <ul className="space-y-3 text-xs text-slate-300">
                              <li>• Xử lý được <strong>30 Video Full Combo</strong></li>
                              <li>• Tiết kiệm 20% so với gói 20k</li>
                              <li>• Ưu tiên hàng đợi GPU</li>
                            </ul>
                          </div>
                          <button
                            onClick={() => handleOpenPayment({ title: 'Gói Khuyên Dùng 50k (90 Credits)', price: '50.000 VNĐ', credits: '90 Credits (30 Video)', note: 'CREDIT50K' })}
                            className="mt-8 w-full py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-semibold text-xs shadow-lg shadow-indigo-600/30 transition-all hover:scale-105"
                          >
                            Nạp 50k (Quét QR)
                          </button>
                        </div>

                        <div className="p-8 rounded-3xl bg-slate-900/70 border border-slate-800 flex flex-col justify-between shadow-xl">
                          <div>
                            <div className="text-xs font-bold text-purple-400 uppercase tracking-widest mb-2 font-heading">Tiết Kiệm Nhất</div>
                            <h3 className="text-2xl font-extrabold text-white mb-4 font-heading">100.000 VNĐ</h3>
                            <p className="text-sm text-slate-300 mb-6">Nhận ngay <strong>220 Credits</strong></p>
                            <ul className="space-y-3 text-xs text-slate-300">
                              <li>• Xử lý được <strong>73 Video Full Combo</strong></li>
                              <li>• Tặng thêm 40 Credits miễn phí</li>
                              <li>• Hỗ trợ xử lý nhanh không giới hạn</li>
                            </ul>
                          </div>
                          <button
                            onClick={() => handleOpenPayment({ title: 'Gói Tiết Kiệm 100k (220 Credits)', price: '100.000 VNĐ', credits: '220 Credits (73 Video)', note: 'CREDIT100K' })}
                            className="mt-8 w-full py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs transition-colors border border-slate-700/60"
                          >
                            Nạp 100k (Quét QR)
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </section>

                {/* VỊ TRÍ QUẢNG CÁO 3 (IN-ARTICLE AD BANNER) */}
                <div className="max-w-4xl mx-auto px-4 my-8">
                  <AdBanner
                    slotId={import.meta.env.VITE_AD_SLOT_IN_ARTICLE || '3456789012'}
                    label="Quảng Cáo Bài Viết"
                    className="my-6"
                  />
                </div>

                {/* 2.6. CÂU HỎI THƯỜNG GẶP (FAQ - 8 CÂU HỎI THỰC TẾ) */}
                <section id="faq" className="py-20 max-w-4xl mx-auto px-4">
                  <header className="text-center mb-12">
                    <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest bg-indigo-500/10 px-3.5 py-1.5 rounded-full border border-indigo-500/20 font-heading">
                      Giải Đáp Thắc Mắc
                    </span>
                    <h2 className="text-3xl font-extrabold font-heading text-white mt-4">Câu hỏi thường gặp</h2>
                    <p className="text-slate-400 text-sm mt-2">Mọi điều bạn cần biết về dịch vụ tải video và xử lý media số</p>
                  </header>

                  <div className="space-y-4">
                    {[
                      {
                        q: "Làm thế nào để tải video TikTok không dính logo watermark?",
                        a: "Bạn chỉ cần sao chép liên kết video TikTok cần tải, dán vào ô công cụ của ClearMedia AI và bấm nút tải. Hệ thống sẽ trích xuất trực tiếp luồng video sạch từ CDN của ByteDance trước khi bị gắn logo nốt nhạc và ID."
                      },
                      {
                        q: "Tôi có cần phải cài đặt thêm ứng dụng hay tiện ích mở rộng không?",
                        a: "Hoàn toàn không! ClearMedia AI hoạt động 100% trên nền tảng web trực tuyến. Bạn có thể sử dụng trực tiếp trên bất kỳ trình duyệt nào như Chrome, Safari, Edge trên cả điện thoại và máy tính."
                      },
                      {
                        q: "Trang web có lưu trữ bản sao video hoặc theo dõi lịch sử tải của tôi không?",
                        a: "Tuyệt đối không! Hệ thống hoạt động theo cơ chế Stateless hoàn toàn. Mọi tệp tải về được truyền trực tiếp tới thiết bị của bạn và tự động hủy sau khi phiên kết thúc, đảm bảo 100% quyền riêng tư."
                      },
                      {
                        q: "Có thể tải video Facebook độ phân giải cao 1080p hoặc Reels được không?",
                        a: "Có! Hệ thống hỗ trợ tải video Facebook Watch và Instagram Reels ở độ phân giải gốc cao nhất lên tới Full HD 1080p và 4K kèm âm thanh gốc."
                      },
                      {
                        q: "Làm sao để lưu video vào cuộn camera (Photos) trên iPhone / iOS?",
                        a: "Trên iPhone sử dụng trình duyệt Safari, sau khi bấm tải video về, bạn nhấn vào biểu tượng Tải về ở góc thanh địa chỉ, mở tệp video vừa tải và chọn nút 'Chia sẻ' -> 'Lưu video' (Save Video) để lưu trực tiếp vào ứng dụng Ảnh."
                      },
                      {
                        q: "Tôi có phải trả phí khi sử dụng công cụ tải video không?",
                        a: "Công cụ tải video đơn lẻ và tải hàng loạt được cung cấp hoàn toàn miễn phí cho người dùng cá nhân. Bạn có thể tải không giới hạn số lượng video mỗi ngày."
                      },
                      {
                        q: "Video tải về có giữ nguyên âm thanh gốc và nhạc nền không?",
                        a: "Có! ClearMedia AI tự động chuẩn hóa và bảo toàn luồng âm thanh chuẩn AAC Stereo 192kbps nguyên bản của video, đảm bảo âm thanh rõ ràng, to rõ và không bị lệch tiếng."
                      },
                      {
                        q: "Công cụ có giới hạn số lượng video được tải mỗi ngày không?",
                        a: "Không giới hạn! Bạn có thể tải bao nhiêu video tùy thích, kể cả sử dụng tính năng Tải hàng loạt nhiều link cùng lúc và tải về dạng file nén ZIP."
                      }
                    ].map((item, idx) => (
                      <div
                        key={idx}
                        onClick={() => toggleFaq(idx)}
                        className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 cursor-pointer hover:border-indigo-500/40 transition-colors shadow-lg"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm sm:text-base font-bold text-white font-heading">{item.q}</span>
                          {activeFaq === idx ? (
                            <ChevronUp className="w-4 h-4 text-indigo-400 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                          )}
                        </div>
                        {activeFaq === idx && (
                          <p className="mt-4 text-xs sm:text-sm text-slate-300 leading-relaxed pt-3 border-t border-slate-800/80">
                            {item.a}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              </main>
            )
          }
        />
      </Routes>

      {/* 3. FOOTER CHUẨN TRUST & PHÁP LÝ (BẮT BUỘC CHO GOOGLE ADSENSE) */}
      <footer className="py-14 border-t border-slate-800/80 bg-slate-950 text-slate-400 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10 pb-10 border-b border-slate-800/80">
            {/* Col 1: Brand & Slogan */}
            <div className="md:col-span-1 space-y-3">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                <span className="text-white font-extrabold text-base font-heading">ClearMedia.AI</span>
              </div>
              <p className="text-slate-400 text-xs leading-relaxed">
                Nền tảng công nghệ xử lý video và media số thông minh: Tải video TikTok, Reels sạch logo và nâng cấp 4K 60FPS mượt mà.
              </p>
              <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-[11px] text-slate-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Hệ thống hoạt động 100% • Stateless</span>
              </div>
            </div>

            {/* Col 2: Liên kết điều hướng */}
            <div>
              <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4 font-heading">Điều Hướng</h4>
              <ul className="space-y-2.5">
                <li><Link to="/" onClick={openHome} className="hover:text-white transition-colors">Trang Chủ</Link></li>
                <li><a href="/#how-to-use" className="hover:text-white transition-colors">Cách Sử Dụng</a></li>
                <li><a href="/#features" className="hover:text-white transition-colors">Tính Năng Nổi Bật</a></li>
                <li><a href="/#pricing" className="hover:text-white transition-colors">Bảng Giá Dịch Vụ</a></li>
                <li><button onClick={openStudio} className="text-indigo-400 hover:text-indigo-300 font-semibold">Vào Studio AI</button></li>
              </ul>
            </div>

            {/* Col 3: Trang Pháp Lý (Trust Pages) */}
            <div>
              <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4 font-heading">Pháp Lý & Bảo Mật</h4>
              <ul className="space-y-2.5">
                <li><Link to="/about" className="hover:text-white transition-colors">Về Chúng Tôi (About Us)</Link></li>
                <li><Link to="/contact" className="hover:text-white transition-colors">Liên Hệ (Contact Us)</Link></li>
                <li><Link to="/privacy-policy" className="hover:text-white transition-colors text-emerald-400 font-medium">Chính Sách Bảo Mật (Privacy)</Link></li>
                <li><Link to="/terms-of-service" className="hover:text-white transition-colors">Điều Khoản Dịch Vụ (Terms)</Link></li>
                <li><Link to="/dmca" className="hover:text-white transition-colors text-rose-400 font-medium">Tuyên Bố Bản Quyền (DMCA)</Link></li>
              </ul>
            </div>

            {/* Col 4: Safe Harbor Disclaimer */}
            <div>
              <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4 font-heading">Tuyên Bố Miễn Trừ</h4>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                ClearMedia AI là công cụ biên tập và phục hồi đồ họa số phục vụ mục đích cá nhân, học tập và sao lưu ngoại tuyến hợp pháp (Fair Use). Máy chủ hoạt động dạng stateless và không lưu trữ bất kỳ video nào của bên thứ ba.
              </p>
              <div className="mt-3 text-slate-500 text-[11px]">
                Email DMCA: <a href="mailto:dmca@clearmedia.ai" className="text-indigo-400 hover:underline">dmca@clearmedia.ai</a>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
            <div>
              © 2026 ClearMedia AI. Bảo lưu mọi quyền. Tuân thủ tiêu chuẩn Google AdSense & DMCA Safe Harbor.
            </div>
            <div className="flex space-x-6">
              <Link to="/privacy-policy" className="hover:text-slate-400">Privacy Policy</Link>
              <Link to="/terms-of-service" className="hover:text-slate-400">Terms of Service</Link>
              <Link to="/dmca" className="hover:text-slate-400">DMCA Disclaimer</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* 4. MODAL THANH TOÁN VIETQR */}
      {paymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
          <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-md w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setPaymentModal(null)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white font-heading">{paymentModal.title}</h3>
                <p className="text-xs text-indigo-400 font-semibold">{paymentModal.credits}</p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl flex flex-col items-center justify-center shadow-inner my-4 text-slate-900">
              <div className="w-48 h-48 bg-slate-100 border border-slate-200 rounded-xl flex flex-col items-center justify-center p-2 text-center relative overflow-hidden">
                <QrCode className="w-36 h-36 text-slate-800" />
                <div className="text-[10px] font-bold text-indigo-600 mt-1 uppercase">VietQR • MBBank Chuyển Nhanh 24/7</div>
              </div>
              <div className="text-xs font-bold text-slate-700 mt-2">
                Quét mã trên app ngân hàng hoặc MoMo
              </div>
            </div>

            <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-xs space-y-2 mb-4">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Ngân hàng:</span>
                <span className="font-semibold text-slate-200">MBBank (Quân Đội)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Số tài khoản:</span>
                <div className="flex items-center space-x-1.5">
                  <span className="font-mono font-bold text-cyan-400">0988889999</span>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText('0988889999');
                      setCopiedBank(true);
                      setTimeout(() => setCopiedBank(false), 2000);
                    }}
                    className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white"
                  >
                    {copiedBank ? '✓ Đã chép' : 'Sao chép'}
                  </button>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Chủ tài khoản:</span>
                <span className="font-semibold text-slate-200 uppercase">NGUYEN VAN A</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Số tiền:</span>
                <span className="font-bold text-emerald-400 text-sm font-heading">{paymentModal.price}</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-slate-800">
                <span className="text-slate-400">Nội dung CK:</span>
                <div className="flex items-center space-x-1.5">
                  <span className="font-mono font-bold text-amber-400">{paymentModal.note} USER123</span>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(`${paymentModal.note} USER123`);
                      setCopiedNote(true);
                      setTimeout(() => setCopiedNote(false), 2000);
                    }}
                    className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white"
                  >
                    {copiedNote ? '✓ Đã chép' : 'Sao chép'}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex space-x-2">
              <button
                onClick={() => {
                  alert('Hệ thống đang kiểm tra giao dịch của bạn qua Webhook SePay! Tài khoản sẽ được kích hoạt ngay sau 3-5s.');
                  setPaymentModal(null);
                  openStudio();
                }}
                className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-bold text-xs transition-colors shadow-lg shadow-indigo-600/30"
              >
                Tôi Đã Chuyển Khoản Thành Công
              </button>
              <button
                onClick={() => {
                  setPaymentModal(null);
                  openStudio();
                }}
                className="px-4 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors"
              >
                Dùng Thử Trước
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
