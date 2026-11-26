import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Paintbrush,
  Eraser,
  Undo2,
  Trash2,
  Sliders,
  ZoomIn,
  ZoomOut,
  Move,
  RotateCcw,
  Crop,
  Sparkles
} from 'lucide-react';

/**
 * BrushCanvas: Công cụ Cọ Vẽ & Kéo Vùng Ô Chữ Nhật Nét Đứt AI (Inpainting Mask Studio)
 * - TÍNH NĂNG MỚI: Kéo vùng ô chữ nhật nét đứt (Dashed Bounding Box Selection)
 *   -> Hệ thống tự động nhận diện watermark bên trong vùng chọn và TÔ ĐỎ CHÍNH XÁC.
 *   -> Người dùng kiểm tra trực quan, nếu ưng ý thì bấm Bắt đầu xóa bằng AI LaMA.
 * - Tích hợp Phóng to / Thu nhỏ (Zoom 100% - 500%) & Di chuyển (Pan) siêu mượt
 * - Hỗ trợ cả Chuột (Desktop) và Cảm Ứng Đa Điểm (iOS iPhone/iPad, Android)
 * - Đầy đủ công cụ: Kéo vùng AI (Box), Cọ tô (Brush), Tẩy nét (Eraser), Di chuyển (Pan), Hoàn tác (Undo) và Xóa nét (Clear)
 */
export default function BrushCanvas({
  imageUrl,
  mediaWidth = 1280,
  mediaHeight = 720,
  onMaskChange,
  fileId = null,
  apiBaseUrl = '',
  initialBrushSize = 28
}) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const imageRef = useRef(null);
  const [tool, setTool] = useState('box'); // 'box' | 'brush' | 'eraser' | 'pan'
  const [brushSize, setBrushSize] = useState(initialBrushSize);
  const [isDrawing, setIsDrawing] = useState(false);
  const [strokeCount, setStrokeCount] = useState(0);
  const [history, setHistory] = useState([]);
  const [cursorPos, setCursorPos] = useState({ x: -100, y: -100, visible: false });

  // Trạng thái Zoom & Pan
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef({ x: 0, y: 0 });
  const isSpacePressedRef = useRef(false);

  // Trạng thái Kéo vùng ô chữ nhật nét đứt (Dashed Bounding Box)
  const [isBoxSelecting, setIsBoxSelecting] = useState(false);
  const [boxStart, setBoxStart] = useState(null);
  const [boxCurrent, setBoxCurrent] = useState(null);
  const [isDetectingBox, setIsDetectingBox] = useState(false);
  const [detectNotice, setDetectNotice] = useState(null);

  // Khởi tạo kích thước canvas theo độ phân giải gốc của ảnh/video
  const initCanvasResolution = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = mediaWidth || imageRef.current?.naturalWidth || 1280;
    const h = mediaHeight || imageRef.current?.naturalHeight || 720;
    canvas.width = w;
    canvas.height = h;
  }, [mediaWidth, mediaHeight]);

  useEffect(() => {
    initCanvasResolution();
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHistory([]);
    setStrokeCount(0);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setIsBoxSelecting(false);
    setBoxStart(null);
    setBoxCurrent(null);
    setDetectNotice(null);
    if (onMaskChange) onMaskChange(null);
  }, [imageUrl, initCanvasResolution]);

  const handleImageLoad = () => {
    initCanvasResolution();
  };

  // Phím Space để tạm thời kích hoạt Pan
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Space' && !e.repeat && document.activeElement.tagName !== 'INPUT') {
        isSpacePressedRef.current = true;
      }
    };
    const handleKeyUp = (e) => {
      if (e.code === 'Space') {
        isSpacePressedRef.current = false;
        setIsPanning(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Điều khiển Zoom
  const handleZoomIn = () => {
    setZoom((prev) => Math.min(5, Math.round((prev + 0.5) * 10) / 10));
  };

  const handleZoomOut = () => {
    setZoom((prev) => {
      const next = Math.max(1, Math.round((prev - 0.5) * 10) / 10);
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const handleResetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleWheel = (e) => {
    if (e.ctrlKey || e.metaKey || tool === 'pan') {
      e.preventDefault();
      if (e.deltaY < 0) {
        setZoom((z) => Math.min(5, Math.round((z + 0.25) * 100) / 100));
      } else {
        setZoom((z) => {
          const next = Math.max(1, Math.round((z - 0.25) * 100) / 100);
          if (next === 1) setPan({ x: 0, y: 0 });
          return next;
        });
      }
    }
  };

  // Trích xuất binary mask (255 cho vùng đã tô, 0 cho nền đen)
  const extractBinaryMask = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || canvas.width === 0 || canvas.height === 0) return null;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const src = imgData.data;

    let hasDrawn = false;
    for (let i = 3; i < src.length; i += 4) {
      if (src[i] > 15) {
        hasDrawn = true;
        break;
      }
    }
    if (!hasDrawn) return null;

    const binCanvas = document.createElement('canvas');
    binCanvas.width = canvas.width;
    binCanvas.height = canvas.height;
    const bCtx = binCanvas.getContext('2d');
    const binData = bCtx.createImageData(canvas.width, canvas.height);
    const dst = binData.data;

    for (let i = 0; i < src.length; i += 4) {
      if (src[i + 3] > 15) {
        dst[i] = 255;
        dst[i + 1] = 255;
        dst[i + 2] = 255;
        dst[i + 3] = 255;
      } else {
        dst[i] = 0;
        dst[i + 1] = 0;
        dst[i + 2] = 0;
        dst[i + 3] = 255;
      }
    }
    bCtx.putImageData(binData, 0, 0);
    return binCanvas.toDataURL('image/png');
  }, []);

  // Lưu trạng thái vào lịch sử Undo (tối đa 15 bước)
  const saveSnapshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL();
    setHistory((prev) => [...prev.slice(-14), dataUrl]);
    setStrokeCount((prev) => prev + 1);

    const maskB64 = extractBinaryMask();
    if (onMaskChange) onMaskChange(maskB64);
  }, [extractBinaryMask, onMaskChange]);

  // Hoàn tác bước vẽ trước
  const handleUndo = () => {
    if (history.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    const newHistory = [...history];
    newHistory.pop();
    setHistory(newHistory);
    setStrokeCount((prev) => Math.max(0, prev - 1));

    if (newHistory.length === 0) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (onMaskChange) onMaskChange(null);
    } else {
      const prevImg = new Image();
      prevImg.src = newHistory[newHistory.length - 1];
      prevImg.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(prevImg, 0, 0);
        const maskB64 = extractBinaryMask();
        if (onMaskChange) onMaskChange(maskB64);
      };
    }
  };

  // Xóa toàn bộ nét vẽ
  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHistory([]);
    setStrokeCount(0);
    if (onMaskChange) onMaskChange(null);
  };

  // Tính tọa độ pixel chuẩn xác giữa vị trí con trỏ màn hình và canvas
  const getCanvasPos = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    const cssX = clientX - rect.left;
    const cssY = clientY - rect.top;

    return {
      x: (cssX / rect.width) * canvas.width,
      y: (cssY / rect.height) * canvas.height,
      clientX: clientX,
      clientY: clientY,
      scaleRatio: canvas.width / rect.width
    };
  };

  const updateCursorPos = (e) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    setCursorPos({
      x: clientX - rect.left,
      y: clientY - rect.top,
      visible: true
    });
  };

  // Xử lý Tự động nhận diện watermark trong ô kéo và TÔ ĐỎ lên Canvas
  const handleDetectInBox = async (x, y, w, h) => {
    if (!fileId) {
      setDetectNotice('⚠️ Không tìm thấy mã tệp. Vui lòng thử lại!');
      setTimeout(() => setDetectNotice(null), 3000);
      return;
    }

    setIsDetectingBox(true);
    setDetectNotice('⚡ Đang quét & nhận diện watermark bên trong vùng ô chọn...');

    try {
      const res = await fetch(`${apiBaseUrl}/api/studio/detect-in-box`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          file_id: fileId,
          x: Math.round(x),
          y: Math.round(y),
          width: Math.round(w),
          height: Math.round(h)
        })
      });

      const data = await res.json();
      if (data.success && data.mask_base64) {
        const img = new Image();
        img.src = data.mask_base64;
        img.onload = () => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });

          // Tạo canvas đệm chuyển đổi mask nhị phân sang màu ĐỎ NEON
          const tempCanvas = document.createElement('canvas');
          tempCanvas.width = canvas.width;
          tempCanvas.height = canvas.height;
          const tCtx = tempCanvas.getContext('2d');
          tCtx.drawImage(img, 0, 0);

          const imgData = tCtx.getImageData(0, 0, canvas.width, canvas.height);
          const d = imgData.data;

          for (let i = 0; i < d.length; i += 4) {
            if (d[i] > 30 || d[i + 1] > 30 || d[i + 2] > 30) {
              d[i] = 244;     // R
              d[i + 1] = 63;  // G
              d[i + 2] = 94;  // B
              d[i + 3] = 200; // Alpha
            } else {
              d[i + 3] = 0;
            }
          }
          tCtx.putImageData(imgData, 0, 0);

          // Vẽ đè mask màu đỏ lên canvas hiện tại
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          ctx.drawImage(tempCanvas, 0, 0);
          ctx.restore();

          saveSnapshot();
          setTool('brush'); // Chuyển về cọ để người dùng tiện dặm thêm nếu thích
          setDetectNotice('✅ Đã nhận diện & TÔ ĐỎ watermark thành công! Vui lòng kiểm tra, nếu thấy ưng ý hãy bấm "Bắt Đầu Xóa" bên dưới.');
          setTimeout(() => setDetectNotice(null), 8000);
        };
      } else {
        setDetectNotice(data.error || '⚠️ Không nhận diện được watermark trong ô này. Vui lòng kéo lại hoặc dùng Cọ Tô!');
        setTimeout(() => setDetectNotice(null), 4000);
      }
    } catch (err) {
      setDetectNotice('⚠️ Lỗi kết nối khi nhận diện vùng chọn.');
      setTimeout(() => setDetectNotice(null), 4000);
    } finally {
      setIsDetectingBox(false);
      setBoxStart(null);
      setBoxCurrent(null);
    }
  };

  const lastPosRef = useRef(null);

  // Bắt đầu vẽ / Pan / Kéo ô chữ nhật nét đứt
  const handlePointerDown = (e) => {
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    // 1. Chế độ Pan
    if (tool === 'pan' || isSpacePressedRef.current || e.button === 1) {
      e.preventDefault();
      setIsPanning(true);
      panStartRef.current = { x: clientX - pan.x, y: clientY - pan.y };
      return;
    }

    if (e.button !== 0 && !e.touches) return;
    e.preventDefault();

    const pos = getCanvasPos(e);
    if (!pos) return;

    // 2. Chế độ Kéo vùng ô chữ nhật nét đứt (Box)
    if (tool === 'box') {
      setIsBoxSelecting(true);
      setBoxStart({ canvasX: pos.x, canvasY: pos.y, clientX: pos.clientX, clientY: pos.clientY });
      setBoxCurrent({ canvasX: pos.x, canvasY: pos.y, clientX: pos.clientX, clientY: pos.clientY });
      return;
    }

    // 3. Chế độ Cọ vẽ / Tẩy
    setIsDrawing(true);
    lastPosRef.current = pos;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const radius = (brushSize * pos.scaleRatio) / 2;

    ctx.save();
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, 1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(244, 63, 94, 0.75)';
    }

    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Di chuyển con trỏ
  const handlePointerMove = (e) => {
    updateCursorPos(e);

    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    if (isPanning) {
      e.preventDefault();
      setPan({
        x: clientX - panStartRef.current.x,
        y: clientY - panStartRef.current.y
      });
      return;
    }

    // Cập nhật ô chữ nhật khi kéo
    if (isBoxSelecting) {
      e.preventDefault();
      const pos = getCanvasPos(e);
      if (pos) {
        setBoxCurrent({ canvasX: pos.x, canvasY: pos.y, clientX: pos.clientX, clientY: pos.clientY });
      }
      return;
    }

    if (!isDrawing) return;
    const pos = getCanvasPos(e);
    if (!pos || !lastPosRef.current) return;
    e.preventDefault();

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const effectiveWidth = brushSize * pos.scaleRatio;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = effectiveWidth;

    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0, 0, 0, 1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.75)';
    }

    ctx.beginPath();
    ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    ctx.restore();

    lastPosRef.current = pos;
  };

  // Kết thúc vẽ / Pan / Kéo ô
  const handlePointerUp = () => {
    if (isPanning) {
      setIsPanning(false);
      return;
    }

    if (isBoxSelecting) {
      setIsBoxSelecting(false);
      if (boxStart && boxCurrent) {
        const minX = Math.min(boxStart.canvasX, boxCurrent.canvasX);
        const maxX = Math.max(boxStart.canvasX, boxCurrent.canvasX);
        const minY = Math.min(boxStart.canvasY, boxCurrent.canvasY);
        const maxY = Math.max(boxStart.canvasY, boxCurrent.canvasY);
        const boxW = maxX - minX;
        const boxH = maxY - minY;

        if (boxW > 12 && boxH > 12) {
          handleDetectInBox(minX, minY, boxW, boxH);
        } else {
          setBoxStart(null);
          setBoxCurrent(null);
        }
      }
      return;
    }

    if (!isDrawing) return;
    setIsDrawing(false);
    lastPosRef.current = null;
    saveSnapshot();
  };

  return (
    <div className="space-y-3">
      {/* THANH ĐIỀU KHIỂN CỌ VẼ & KÉO VÙNG AI */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl bg-slate-950/95 border border-rose-500/30 shadow-lg text-xs">
        {/* NHÓM CÔNG CỤ CHÍNH: KÉO VÙNG AI, CỌ TÔ, TẨY NÉT, DI CHUYỂN */}
        <div className="flex items-center space-x-1 sm:space-x-1.5">
          {/* NÚT KÉO VÙNG AI (MỚI) */}
          <button
            type="button"
            onClick={() => setTool('box')}
            className={`px-3 py-1.5 rounded-xl font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
              tool === 'box'
                ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow-md shadow-cyan-600/30 ring-1 ring-cyan-400'
                : 'text-slate-400 hover:text-white bg-slate-900 border border-slate-800'
            }`}
            title="Kéo ô chữ nhật nét đứt: Tự động phát hiện watermark trong ô và TÔ ĐỎ"
          >
            <Crop className="w-3.5 h-3.5 text-cyan-300" />
            <span>Kéo Vùng AI</span>
            <span className="text-[10px] px-1 py-0.2 rounded bg-cyan-400/20 text-cyan-300">Tự động</span>
          </button>

          {/* Nút Cọ Vẽ */}
          <button
            type="button"
            onClick={() => setTool('brush')}
            className={`px-3 py-1.5 rounded-xl font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
              tool === 'brush'
                ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-md shadow-rose-600/30'
                : 'text-slate-400 hover:text-white bg-slate-900 border border-slate-800'
            }`}
            title="Cọ vẽ thủ công: Tự do tô đè lên logo"
          >
            <Paintbrush className="w-3.5 h-3.5 text-rose-300" />
            <span>Cọ Tô</span>
          </button>

          {/* Nút Tẩy */}
          <button
            type="button"
            onClick={() => setTool('eraser')}
            className={`px-3 py-1.5 rounded-xl font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
              tool === 'eraser'
                ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-md shadow-orange-600/30'
                : 'text-slate-400 hover:text-white bg-slate-900 border border-slate-800'
            }`}
            title="Tẩy nét vẽ thừa"
          >
            <Eraser className="w-3.5 h-3.5 text-amber-300" />
            <span>Tẩy</span>
          </button>

          {/* Nút Di Chuyển */}
          <button
            type="button"
            onClick={() => setTool('pan')}
            className={`px-2.5 py-1.5 rounded-xl font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
              tool === 'pan'
                ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md shadow-cyan-600/30'
                : 'text-slate-400 hover:text-white bg-slate-900 border border-slate-800'
            }`}
            title="Di chuyển (Pan): Kéo ảnh khi đang phóng to"
          >
            <Move className="w-3.5 h-3.5 text-cyan-300" />
            <span className="hidden sm:inline">Di Chuyển</span>
          </button>
        </div>

        {/* BỘ PHÓNG TO / THU NHỎ (ZOOM CONTROLS) */}
        <div className="flex items-center space-x-1 px-2 py-1 rounded-xl bg-slate-900 border border-slate-800">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= 1}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer"
            title="Thu nhỏ"
          >
            <ZoomOut className="w-3.5 h-3.5 text-cyan-400" />
          </button>

          <span className="text-[11px] font-mono text-cyan-300 font-bold px-1 min-w-[42px] text-center select-none">
            {Math.round(zoom * 100)}%
          </span>

          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= 5}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer"
            title="Phóng to (đến 500%)"
          >
            <ZoomIn className="w-3.5 h-3.5 text-cyan-400" />
          </button>

          {zoom > 1 && (
            <button
              type="button"
              onClick={handleResetZoom}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer ml-1"
              title="Về kích thước chuẩn (100%)"
            >
              <RotateCcw className="w-3 h-3 text-amber-400" />
            </button>
          )}
        </div>

        {/* THANH TRƯỢT KÍCH THƯỚC CỌ */}
        {tool !== 'box' && tool !== 'pan' && (
          <div className="flex items-center space-x-2 px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-800 animate-fadeIn">
            <Sliders className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span className="text-[11px] text-slate-400 font-medium whitespace-nowrap">Cỡ:</span>
            <input
              type="range"
              min="6"
              max="80"
              value={brushSize}
              onChange={(e) => setBrushSize(parseInt(e.target.value, 10))}
              className="w-16 sm:w-24 accent-rose-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
            />
            <span className="text-[11px] font-mono text-rose-300 w-6 text-right">{brushSize}px</span>
          </div>
        )}

        {/* NÚT HOÀN TÁC & XÓA TẤT CẢ */}
        <div className="flex items-center space-x-1">
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
            title="Hoàn tác (Undo)"
          >
            <Undo2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleClear}
            disabled={strokeCount === 0}
            className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-rose-400 hover:border-rose-500/40 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold flex items-center space-x-1 transition-all cursor-pointer"
            title="Xóa tất cả nét vẽ"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Làm lại</span>
          </button>
        </div>
      </div>

      {/* THÔNG BÁO TIẾN TRÌNH NHẬN DIỆN Ô CHỮ NHẬT */}
      {detectNotice && (
        <div className="p-3 rounded-2xl bg-gradient-to-r from-cyan-950/90 to-indigo-950/90 border border-cyan-500/40 text-xs sm:text-sm text-cyan-300 flex items-center space-x-2 shadow-xl animate-fadeIn">
          {isDetectingBox ? (
            <Sparkles className="w-4 h-4 text-cyan-400 animate-spin shrink-0" />
          ) : (
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          )}
          <span>{detectNotice}</span>
        </div>
      )}

      {/* KHUNG HIỂN THỊ HÌNH ẢNH & CANVAS TÔ VÙNG (HỖ TRỢ ZOOM & PAN & Ô CHỮ NHẬT NÉT ĐỨT) */}
      <div
        ref={containerRef}
        onWheel={handleWheel}
        className="relative rounded-2xl overflow-hidden bg-black/95 border border-rose-500/40 shadow-2xl flex items-center justify-center select-none touch-none p-1 sm:p-2 min-h-[350px] sm:min-h-[450px]"
        onMouseEnter={() => setCursorPos((prev) => ({ ...prev, visible: true }))}
        onMouseLeave={() => setCursorPos((prev) => ({ ...prev, visible: false }))}
      >
        {/* Khung bao bọc hỗ trợ Zoom, Pan và Hiển thị Ô chữ nhật nét đứt */}
        <div
          className="relative inline-block max-w-full transition-transform duration-75 origin-center will-change-transform"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            cursor: isPanning ? 'grabbing' : tool === 'pan' ? 'grab' : tool === 'box' ? 'crosshair' : 'crosshair'
          }}
        >
          <img
            ref={imageRef}
            src={imageUrl}
            alt="Ảnh tham chiếu để tô watermark"
            onLoad={handleImageLoad}
            className="block max-w-full max-h-[60vh] sm:max-h-[70vh] object-contain rounded-xl select-none pointer-events-none mx-auto"
          />

          {/* Lớp Canvas tương tác tô vùng chuẩn 1:1 */}
          <canvas
            ref={canvasRef}
            onMouseDown={handlePointerDown}
            onMouseMove={handlePointerMove}
            onMouseUp={handlePointerUp}
            onTouchStart={handlePointerDown}
            onTouchMove={handlePointerMove}
            onTouchEnd={handlePointerUp}
            className="absolute inset-0 w-full h-full touch-none rounded-xl"
            style={{
              touchAction: 'none',
              cursor: isPanning ? 'grabbing' : tool === 'pan' ? 'grab' : 'crosshair'
            }}
          />

          {/* HIỂN THỊ Ô CHỮ NHẬT NÉT ĐỨT PHÁT SÁNG KHI NGƯỜI DÙNG ĐANG KÉO (DASHED BOX OVERLAY) */}
          {isBoxSelecting && boxStart && boxCurrent && (
            <div
              className="absolute pointer-events-none rounded-lg border-2 border-dashed border-cyan-400 bg-cyan-400/20 shadow-[0_0_15px_rgba(34,211,238,0.6)] z-20"
              style={{
                left: `${(Math.min(boxStart.canvasX, boxCurrent.canvasX) / (canvasRef.current?.width || 1)) * 100}%`,
                top: `${(Math.min(boxStart.canvasY, boxCurrent.canvasY) / (canvasRef.current?.height || 1)) * 100}%`,
                width: `${(Math.abs(boxCurrent.canvasX - boxStart.canvasX) / (canvasRef.current?.width || 1)) * 100}%`,
                height: `${(Math.abs(boxCurrent.canvasY - boxStart.canvasY) / (canvasRef.current?.height || 1)) * 100}%`
              }}
            >
              <div className="absolute -top-6 left-0 px-2 py-0.5 rounded-md bg-slate-950/90 border border-cyan-400/60 text-[10px] font-mono text-cyan-300 shadow flex items-center space-x-1 whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping"></span>
                <span>Thả chuột để AI tự nhận diện & tô đỏ</span>
              </div>
            </div>
          )}
        </div>

        {/* Con trỏ vòng tròn thị giác hiển thị bán kính cọ khi dùng tool Cọ / Tẩy */}
        {cursorPos.visible && tool !== 'pan' && tool !== 'box' && !isPanning && (
          <div
            className="absolute rounded-full border pointer-events-none transition-transform duration-75"
            style={{
              left: `${cursorPos.x}px`,
              top: `${cursorPos.y}px`,
              width: `${brushSize}px`,
              height: `${brushSize}px`,
              transform: 'translate(-50%, -50%)',
              borderColor: tool === 'eraser' ? '#f97316' : '#f43f5e',
              backgroundColor: tool === 'eraser' ? 'rgba(249, 115, 22, 0.2)' : 'rgba(244, 63, 94, 0.25)',
              boxShadow: tool === 'eraser' ? '0 0 10px rgba(249, 115, 22, 0.5)' : '0 0 10px rgba(244, 63, 94, 0.5)'
            }}
          />
        )}

        {/* Huy hiệu hiển thị tỷ lệ Zoom góc màn hình */}
        {zoom > 1 && (
          <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-xl bg-slate-950/80 border border-cyan-500/40 text-[11px] font-mono text-cyan-300 flex items-center space-x-1.5 shadow-lg pointer-events-none">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping"></span>
            <span>Đang Phóng To {Math.round(zoom * 100)}%</span>
          </div>
        )}
      </div>

      {/* DÒNG HƯỚNG DẪN & TRẠNG THÁI */}
      <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 px-1 gap-2">
        <span className="flex items-center space-x-1.5 text-slate-300">
          <span className="inline-block w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
          <span>
            {tool === 'box'
              ? '💡 Giữ và kéo chuột tạo ô chữ nhật nét đứt bao quanh watermark -> AI sẽ tự nhận diện & TÔ ĐỎ'
              : tool === 'brush'
              ? 'Dùng cọ tô kín vùng cần xóa hoặc dùng Kéo Vùng AI để tự động bắt điểm'
              : 'Dùng công cụ Di Chuyển để kéo ảnh khi đang phóng to'}
          </span>
        </span>
        <span className="text-[11px] font-mono text-rose-300">
          {strokeCount > 0 ? `Đã chọn ${strokeCount} vùng / nét` : 'Chưa có vùng chọn nào'}
        </span>
      </div>
    </div>
  );
}
