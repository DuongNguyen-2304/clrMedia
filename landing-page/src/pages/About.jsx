import React from 'react';
import { Sparkles, Shield, Cpu, Users, HeartHandshake, Zap, CheckCircle2 } from 'lucide-react';

export default function About() {
  return (
    <article className="max-w-4xl mx-auto px-4 py-16 sm:py-24 text-slate-300">
      {/* Header */}
      <header className="text-center mb-16">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold mb-4">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Về Chúng Tôi</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
          Sứ Mệnh Của <span className="bg-gradient-to-r from-indigo-400 via-cyan-400 to-emerald-400 bg-clip-text text-transparent">ClearMedia AI</span>
        </h1>
        <p className="mt-4 text-base sm:text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Trao quyền cho các nhà sáng tạo nội dung, video editor và doanh nghiệp kỹ thuật số bằng các công nghệ xử lý hình ảnh và video thông minh, tốc độ cao và bảo vệ quyền riêng tư tuyệt đối.
        </p>
      </header>

      {/* Main Content */}
      <section className="space-y-12">
        <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-8 sm:p-10 shadow-xl backdrop-blur-md">
          <h2 className="text-2xl font-bold text-white mb-4 flex items-center space-x-3">
            <span className="w-8 h-8 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center font-bold text-sm">01</span>
            <span>Chúng tôi là ai?</span>
          </h2>
          <p className="text-slate-300 leading-relaxed text-sm sm:text-base">
            <strong>ClearMedia AI</strong> được sáng lập bởi một đội ngũ các kỹ sư AI và chuyên gia xử lý tín hiệu đa phương tiện. Chúng tôi nhận thấy rào cản lớn nhất của các nhà sáng tạo nội dung hiện nay là việc tệp video tải về thường bị nén chất lượng, mờ nhòe, dính logo nhảy hoặc watermark chiếm màn hình. ClearMedia AI ra đời để giải quyết triệt để vấn đề này: mang lại video sạch nguyên bản, tăng độ mượt lên 60 FPS và nâng cấp siêu phân giải lên chuẩn 4K UHD.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-8 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-6">
              <Cpu className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Công Nghệ AI Tiên Tiến</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Ứng dụng các mạng nơ-ron sâu tiên tiến nhất thế giới như LaMa Inpainting, nội suy chuyển động quang học 60 FPS MCI (Motion Compensated Interpolation) và thuật toán vi phân hình học Astroid giúp xóa logo mà không để lại vết mờ.
            </p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-8 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-6">
              <Shield className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Kiến Trúc Không Lưu Trữ (Stateless)</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Tôn trọng 100% quyền riêng tư của người dùng: Máy chủ ClearMedia AI xử lý video theo thời gian thực và tự động hủy hoàn toàn tệp tạm sau phiên làm việc, không lưu trữ dữ liệu cá nhân hay lịch sử tải xuống.
            </p>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-8 sm:p-10 shadow-xl">
          <h2 className="text-2xl font-bold text-white mb-6">Giá Trị Cốt Lõi</h2>
          <div className="space-y-4">
            <div className="flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white">Tốc độ & Trực quan:</strong> Không yêu cầu cài đặt phần mềm hay tạo tài khoản phức tạp; mọi tác vụ đều hoàn tất trong vài giây.
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white">Chất lượng trung thực:</strong> Bảo tồn 100% tỷ lệ khung hình gốc (không bị méo dẹt video dọc 9:16) và bảo lưu track âm thanh gốc chuẩn AAC Stereo.
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white">Hợp pháp & Đạo đức:</strong> Tuân thủ nghiêm ngặt các quy định về an toàn dữ liệu, đạo luật bản quyền DMCA và chính sách dịch vụ số.
              </div>
            </div>
          </div>
        </div>
      </section>
    </article>
  );
}
