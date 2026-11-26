import React from 'react';
import { Shield, Lock, Eye, FileText, CheckCircle2 } from 'lucide-react';

export default function PrivacyPolicy() {
  return (
    <article className="max-w-4xl mx-auto px-4 py-16 sm:py-24 text-slate-300 leading-relaxed text-sm sm:text-base">
      <header className="text-center mb-16">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold mb-4">
          <Shield className="w-3.5 h-3.5" />
          <span>Văn Bản Pháp Lý</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
          Chính Sách Bảo Mật (Privacy Policy)
        </h1>
        <p className="mt-4 text-xs sm:text-sm text-slate-400">
          Cập nhật lần cuối: Ngày 20 tháng 11 năm 2026 • Áp dụng cho toàn bộ dịch vụ ClearMedia AI
        </p>
      </header>

      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-8 sm:p-12 shadow-xl space-y-8">
        <section>
          <h2 className="text-xl font-bold text-white mb-3 flex items-center space-x-2">
            <span className="text-indigo-400">1.</span>
            <span>Giới thiệu và Cam kết</span>
          </h2>
          <p>
            Tại <strong>ClearMedia AI</strong> (truy cập tại website của chúng tôi), một trong những ưu tiên hàng đầu của chúng tôi là quyền riêng tư của khách truy cập. Tài liệu Chính sách bảo mật này liệt kê các loại thông tin được thu thập và ghi lại bởi ClearMedia AI và cách chúng tôi sử dụng những thông tin đó.
          </p>
          <p className="mt-2">
            Nếu bạn có bất kỳ câu hỏi nào hoặc cần thêm thông tin về Chính sách bảo mật của chúng tôi, vui lòng liên hệ trực tiếp qua email: <a href="mailto:support@clearmedia.ai" className="text-indigo-400 hover:underline">support@clearmedia.ai</a>.
          </p>
        </section>

        {/* BẮT BUỘC THEO QUY ĐỊNH GOOGLE ADSENSE */}
        <section className="p-6 rounded-2xl bg-indigo-950/30 border border-indigo-500/30">
          <h2 className="text-xl font-bold text-white mb-3 flex items-center space-x-2">
            <span className="text-indigo-400">2.</span>
            <span>Chính sách Quảng cáo Google AdSense & DoubleClick DART Cookie</span>
          </h2>
          <p className="mb-3">
            Google là một trong những nhà cung cấp bên thứ ba trên trang web của chúng tôi. Google sử dụng cookie, được gọi là <strong>DART cookie</strong>, để phân phát quảng cáo tới khách truy cập trang web của chúng tôi dựa trên các lượt truy cập của họ vào trang web này và các trang web khác trên internet:
          </p>
          <ul className="list-disc pl-6 space-y-2 text-slate-300 text-sm">
            <li>
              <strong>Nhà cung cấp bên thứ ba:</strong> Các nhà cung cấp bên thứ ba, bao gồm Google, sử dụng cookie để phân phát quảng cáo dựa trên các lượt truy cập trước đó của người dùng vào trang web này hoặc các trang web khác.
            </li>
            <li>
              <strong>DoubleClick DART Cookie:</strong> Việc Google sử dụng cookie DART cho phép Google và các đối tác phân phát quảng cáo cho người dùng dựa trên việc họ truy cập vào trang web của chúng tôi và/hoặc các trang web khác trên Internet.
            </li>
            <li>
              <strong>Từ chối cookie DART:</strong> Người dùng có thể từ chối việc sử dụng cookie DART cho quảng cáo dựa trên sở thích bằng cách truy cập Chính sách bảo mật mạng nội dung và quảng cáo của Google tại đường dẫn sau: <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline font-semibold">https://policies.google.com/technologies/ads</a>.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-bold text-white mb-3 flex items-center space-x-2">
            <span className="text-indigo-400">3.</span>
            <span>Tệp Nhật Ký (Log Files)</span>
          </h2>
          <p>
            ClearMedia AI tuân theo một quy trình tiêu chuẩn về việc sử dụng các tệp nhật ký (log files). Các tệp này ghi lại khách truy cập khi họ truy cập trang web. Thông tin được thu thập bao gồm: địa chỉ giao thức internet (IP), loại trình duyệt, Nhà cung cấp dịch vụ Internet (ISP), dấu ngày và giờ, trang giới thiệu/thoát và có thể là số lần nhấp chuột. Những thông tin này không được liên kết với bất kỳ thông tin nào có thể nhận dạng cá nhân và chỉ dùng để phân tích xu hướng, quản trị trang web và tối ưu hóa hệ thống.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-white mb-3 flex items-center space-x-2">
            <span className="text-indigo-400">4.</span>
            <span>Kiến Trúc Dữ Liệu Phi Lưu Trữ (Stateless Architecture)</span>
          </h2>
          <p>
            ClearMedia AI tôn trọng sự riêng tư của mọi tác phẩm đồ họa và video:
          </p>
          <ul className="list-disc pl-6 space-y-2 mt-2">
            <li>Hệ thống <strong>không lưu trữ</strong> bản sao video tải xuống hoặc ảnh xử lý trên máy chủ vĩnh viễn.</li>
            <li>Mọi tệp tin trung gian chỉ được tạo trong bộ nhớ tạm để phục vụ quá trình xử lý (xóa logo, chuyển đổi) và tự động bị hủy vĩnh viễn sau 24 giờ.</li>
            <li>Chúng tôi không xem lén, không chia sẻ và không bán dữ liệu phương tiện của người dùng cho bất kỳ bên thứ ba nào.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-bold text-white mb-3 flex items-center space-x-2">
            <span className="text-indigo-400">5.</span>
            <span>Quyền Riêng Tư Của Trẻ Em (COPPA)</span>
          </h2>
          <p>
            Một phần ưu tiên khác của chúng tôi là bảo vệ trẻ em khi sử dụng internet. Chúng tôi khuyến khích phụ huynh và người giám hộ quan sát, tham gia và/hoặc giám sát và hướng dẫn hoạt động trực tuyến của trẻ. ClearMedia AI không chủ ý thu thập bất kỳ Thông tin nhận dạng cá nhân nào từ trẻ em dưới 13 tuổi.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-white mb-3 flex items-center space-x-2">
            <span className="text-indigo-400">6.</span>
            <span>Quyền Bảo Vệ Dữ Liệu (GDPR, CCPA & Nghị Định 13/2023/NĐ-CP)</span>
          </h2>
          <p>
            Chúng tôi đảm bảo người dùng được hưởng đầy đủ các quyền về dữ liệu cá nhân theo Quy định chung về bảo vệ dữ liệu (GDPR), Đạo luật về quyền riêng tư của người tiêu dùng California (CCPA) và Nghị định 13/2023/NĐ-CP của Việt Nam:
          </p>
          <ul className="list-disc pl-6 space-y-1.5 mt-2">
            <li>Quyền truy cập và yêu cầu trích xuất bản sao dữ liệu.</li>
            <li>Quyền yêu cầu chỉnh sửa hoặc xóa vĩnh viễn dữ liệu.</li>
            <li>Quyền từ chối việc thu thập hoặc xử lý dữ liệu cho mục đích tiếp thị.</li>
          </ul>
        </section>

        <section className="pt-6 border-t border-slate-800">
          <p className="text-xs text-slate-400">
            Bằng việc tiếp tục sử dụng website ClearMedia AI, bạn xác nhận đã đọc, hiểu và đồng ý với toàn bộ các điều khoản trong Chính sách bảo mật này.
          </p>
        </section>
      </div>
    </article>
  );
}
