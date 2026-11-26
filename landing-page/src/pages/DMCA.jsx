import React from 'react';
import { Scale, ShieldAlert, Mail, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function DMCA() {
  return (
    <article className="max-w-4xl mx-auto px-4 py-16 sm:py-24 text-slate-300 leading-relaxed text-sm sm:text-base">
      <header className="text-center mb-16">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold mb-4">
          <Scale className="w-3.5 h-3.5" />
          <span>Bản Quyền & Quyền Sở Hữu Trí Tuệ</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
          Tuyên Bố Bản Quyền & Chính Sách DMCA
        </h1>
        <p className="mt-4 text-xs sm:text-sm text-slate-400">
          Tuân thủ Đạo luật Bản quyền Thiên niên kỷ Kỹ thuật số (Digital Millennium Copyright Act - 17 U.S.C. § 512)
        </p>
      </header>

      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-8 sm:p-12 shadow-xl space-y-8">
        {/* Tuyên bố Stateless cốt lõi */}
        <section className="p-6 rounded-2xl bg-slate-950 border border-slate-800">
          <h2 className="text-xl font-bold text-white mb-3 flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <span>Tuyên Bố Kiến Trúc Phi Lưu Trữ (Stateless & Safe Harbor)</span>
          </h2>
          <p className="text-slate-300 text-sm leading-relaxed">
            <strong>ClearMedia AI là một công cụ kỹ thuật số trực tuyến hoàn toàn phi lưu trữ (Stateless Utility):</strong>
          </p>
          <ul className="list-disc pl-6 space-y-2 mt-3 text-sm text-slate-300">
            <li>Máy chủ của chúng tôi <strong>KHÔNG lưu trữ, KHÔNG sao chép, KHÔNG lưu giữ và KHÔNG lập chỉ mục bất kỳ tệp video nào</strong> của người dùng hay của bên thứ ba.</li>
            <li>Hệ thống chỉ hoạt động như một cầu nối kỹ thuật (Proxy Stream) truyền tải dữ liệu trực tiếp giữa thiết bị của người dùng và máy chủ mạng phân phối nội dung (CDN) công khai theo chỉ lệnh tức thời của người dùng.</li>
            <li>Chúng tôi không sở hữu, không quản lý và không kiểm soát nội dung do các nền tảng mạng xã hội hoặc người dùng khởi tạo.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-bold text-white mb-3 flex items-center space-x-2">
            <span className="text-indigo-400">1.</span>
            <span>Tôn Trọng Bản Quyền Sở Hữu Trí Tuệ</span>
          </h2>
          <p>
            ClearMedia AI tôn trọng tuyệt đối quyền sở hữu trí tuệ của các tác giả và kỳ vọng người dùng của mình cũng làm như vậy. Công cụ của chúng tôi được tạo ra phục vụ mục đích sao lưu cá nhân, nghiên cứu, giáo dục và sáng tạo nội dung hợp pháp (Fair Use). Chúng tôi kiên quyết phản đối mọi hành vi xâm phạm bản quyền hoặc sử dụng công cụ để phân phối tác phẩm trái phép.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-white mb-3 flex items-center space-x-2">
            <span className="text-indigo-400">2.</span>
            <span>Quy Trình Gửi Thông Báo Vi Phạm Bản Quyền (DMCA Takedown)</span>
          </h2>
          <p>
            Nếu bạn là chủ sở hữu bản quyền hoặc đại diện được ủy quyền hợp pháp của chủ sở hữu bản quyền và tin rằng có bất kỳ liên kết hoặc nội dung nào liên quan đến trang web của chúng tôi xâm phạm quyền của bạn, vui lòng gửi thông báo bằng văn bản đến Đại diện Bản quyền (DMCA Agent) của chúng tôi với các thông tin sau:
          </p>
          <ol className="list-decimal pl-6 space-y-2 mt-3 text-sm">
            <li>Chữ ký vật lý hoặc chữ ký điện tử của người được ủy quyền thay mặt cho chủ sở hữu bản quyền.</li>
            <li>Mô tả chi tiết tác phẩm có bản quyền mà bạn cho rằng đã bị xâm phạm.</li>
            <li>Đường dẫn URL cụ thể trên website của chúng tôi hoặc liên kết tài nguyên liên quan để chúng tôi xác định.</li>
            <li>Thông tin liên hệ của bạn: Địa chỉ, số điện thoại và địa chỉ email chính thức.</li>
            <li>Tuyên bố khẳng định bạn có niềm tin ngay tình rằng việc sử dụng tác phẩm theo cách bị khiếu nại là không được phép của chủ sở hữu bản quyền, đại lý của chủ sở hữu hoặc pháp luật.</li>
            <li>Tuyên bố chịu trách nhiệm trước pháp luật về tính chính xác của các thông tin được cung cấp trong thông báo.</li>
          </ol>
        </section>

        <section className="bg-indigo-950/20 border border-indigo-500/20 rounded-2xl p-6">
          <h2 className="text-lg font-bold text-white mb-2 flex items-center space-x-2">
            <Mail className="w-5 h-5 text-indigo-400" />
            <span>Thông Tin Tiếp Nhận Khiếu Nại Bản Quyền</span>
          </h2>
          <p className="text-sm text-slate-300">
            Vui lòng gửi toàn bộ thông báo khiếu nại bản quyền chính thức về hộp thư điện tử của Ban Pháp chế:
          </p>
          <div className="mt-3 p-3 bg-slate-950 rounded-xl border border-slate-800 text-sm font-mono text-cyan-400 flex items-center justify-between">
            <span>Email: dmca@clearmedia.ai</span>
            <span className="text-xs text-slate-500">Phản hồi & xử lý trong 24-48 giờ</span>
          </div>
        </section>
      </div>
    </article>
  );
}
