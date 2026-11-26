import React, { useState } from 'react';
import { Mail, MessageSquare, Send, CheckCircle2, Clock, Globe, Shield } from 'lucide-react';

export default function Contact() {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', subject: 'Hỗ trợ kỹ thuật', message: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) {
      alert('Vui lòng điền đầy đủ thông tin vào các trường bắt buộc!');
      return;
    }
    setSubmitted(true);
  };

  return (
    <article className="max-w-4xl mx-auto px-4 py-16 sm:py-24 text-slate-300">
      <header className="text-center mb-16">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold mb-4">
          <Mail className="w-3.5 h-3.5" />
          <span>Trung Tâm Trợ Giúp</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
          Liên Hệ Với Chúng Tôi
        </h1>
        <p className="mt-4 text-base sm:text-lg text-slate-400 max-w-xl mx-auto leading-relaxed">
          Đội ngũ kỹ sư và hỗ trợ khách hàng của ClearMedia AI luôn sẵn sàng giải đáp mọi thắc mắc của bạn 24/7.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left Column: Contact Info Cards */}
        <div className="space-y-6 md:col-span-1">
          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 shadow-xl">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center mb-4">
              <Mail className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white mb-1">Email Hỗ Trợ</h3>
            <p className="text-xs text-slate-400 mb-2">Phản hồi nhanh trong 24 giờ</p>
            <a href="mailto:support@clearmedia.ai" className="text-sm font-semibold text-indigo-400 hover:underline">
              support@clearmedia.ai
            </a>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 shadow-xl">
            <div className="w-10 h-10 rounded-xl bg-cyan-600/20 text-cyan-400 flex items-center justify-center mb-4">
              <Clock className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white mb-1">Thời Gian Làm Việc</h3>
            <p className="text-xs text-slate-400">
              Thứ 2 - Chủ Nhật: 08:00 - 22:00 (GMT+7)<br />
              Hệ thống xử lý tự động: 24/7/365
            </p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 shadow-xl">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/20 text-emerald-400 flex items-center justify-center mb-4">
              <Shield className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white mb-1">Bản Quyền & DMCA</h3>
            <p className="text-xs text-slate-400 mb-2">Thông báo vi phạm bản quyền</p>
            <a href="mailto:dmca@clearmedia.ai" className="text-sm font-semibold text-emerald-400 hover:underline">
              dmca@clearmedia.ai
            </a>
          </div>
        </div>

        {/* Right Column: Contact Form */}
        <div className="md:col-span-2 bg-slate-900/80 border border-slate-800 rounded-3xl p-8 sm:p-10 shadow-2xl backdrop-blur-xl">
          {submitted ? (
            <div className="py-12 text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">Tin Nhắn Đã Được Gửi Thành Công!</h3>
              <p className="text-slate-400 text-sm max-w-md mx-auto mb-8">
                Cảm ơn bạn đã liên hệ. Đội ngũ kỹ thuật viên của ClearMedia AI sẽ kiểm tra và phản hồi lại qua email <strong className="text-indigo-400">{form.email}</strong> trong thời gian sớm nhất.
              </p>
              <button
                onClick={() => { setSubmitted(false); setForm({ name: '', email: '', subject: 'Hỗ trợ kỹ thuật', message: '' }); }}
                className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs transition-colors"
              >
                Gửi Thêm Tin Nhắn Khác
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <h2 className="text-xl font-bold text-white mb-2 flex items-center space-x-2">
                <MessageSquare className="w-5 h-5 text-indigo-400" />
                <span>Gửi Tin Nhắn Cho Chúng Tôi</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-2">Họ và Tên *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Nguyễn Văn A"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-2">Địa Chỉ Email *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="name@example.com"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">Chủ Đề Cần Hỗ Trợ</label>
                <select
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="Hỗ trợ kỹ thuật">Hỗ trợ kỹ thuật (Lỗi tải video, xóa watermark)</option>
                  <option value="Thanh toán & Gói cước">Thanh toán & Nạp điểm VietQR</option>
                  <option value="Góp ý tính năng">Đề xuất tính năng mới</option>
                  <option value="Hợp tác đối tác / Agency">Hợp tác kinh doanh / API Agency</option>
                  <option value="Vấn đề bản quyền DMCA">Báo cáo bản quyền (DMCA)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">Nội Dung Chi Tiết *</label>
                <textarea
                  rows={5}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Mô tả cụ thể thắc mắc hoặc lỗi gặp phải kèm liên kết video nếu có..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 transition-all flex items-center justify-center space-x-2"
              >
                <Send className="w-4 h-4" />
                <span>Gửi Yêu Cầu Hỗ Trợ</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </article>
  );
}
