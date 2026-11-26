import React, { useEffect, useRef } from 'react';

/**
 * Component AdBanner chuẩn Google AdSense & Core Web Vitals:
 * - Chống CLS (Cumulative Layout Shift) với min-height cứng (desktop: 90px, mobile: 100px).
 * - Nhãn định danh bắt buộc "Advertisement" tránh vi phạm chính sách hiển thị.
 * - Khoảng cách an toàn (margin >= 24px) chống click nhầm (Accidental Clicks Policy).
 * - Tự động hiển thị khung placeholder trực quan trong môi trường Development/Test.
 */
export default function AdBanner({
  slotId,
  format = 'auto',
  responsive = true,
  className = '',
  label = 'Advertisement'
}) {
  const adRef = useRef(null);
  const clientId = import.meta.env.VITE_ADSENSE_CLIENT_ID;
  const isDev = import.meta.env.DEV || !clientId || clientId.includes('XXXX');

  useEffect(() => {
    // Chỉ kích hoạt Google AdSense khi ở môi trường Production và có Client ID thật
    if (!isDev && typeof window !== 'undefined') {
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch (err) {
        console.warn('AdSense push error:', err);
      }
    }
  }, [isDev, slotId]);

  return (
    <div
      className={`w-full my-6 flex flex-col items-center justify-center transition-all ${className}`}
      style={{ margin: '24px 0' }} // Đảm bảo margin tối thiểu 24px chống lỗi Accidental Clicks
    >
      {/* 1. Nhãn chữ nhỏ bắt buộc theo chính sách Google AdSense */}
      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5 select-none">
        {label}
      </span>

      {/* 2. Khung chứa quảng cáo có min-height cố định chống CLS */}
      <div
        ref={adRef}
        className="w-full max-w-4xl mx-auto flex items-center justify-center overflow-hidden rounded-xl"
        style={{
          minHeight: '90px', // Min-height chuẩn chống layout shift
        }}
      >
        {isDev ? (
          /* Khung Placeholder hiển thị trong môi trường Development */
          <div className="w-full min-h-[90px] sm:min-h-[100px] bg-slate-900/60 border border-dashed border-indigo-500/30 rounded-xl flex flex-col sm:flex-row items-center justify-center gap-2 p-3 text-center text-xs text-slate-400 select-none shadow-inner">
            <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-mono text-[11px] font-bold">
              Google AdSense Slot
            </span>
            <span className="text-slate-300 font-medium">
              ID: <span className="font-mono text-cyan-400">{slotId || 'VITE_AD_SLOT'}</span>
            </span>
            <span className="text-slate-600 hidden sm:inline">•</span>
            <span className="text-[11px] text-slate-500">
              Min-Height: 90px (Desktop) / 100px (Mobile) • Margin 24px Verified
            </span>
          </div>
        ) : (
          /* Mã quảng cáo Google AdSense thực tế */
          <ins
            className="adsbygoogle"
            style={{ display: 'block', minHeight: '90px', width: '100%' }}
            data-ad-client={clientId}
            data-ad-slot={slotId}
            data-ad-format={format}
            data-full-width-responsive={responsive ? 'true' : 'false'}
          />
        )}
      </div>
    </div>
  );
}
