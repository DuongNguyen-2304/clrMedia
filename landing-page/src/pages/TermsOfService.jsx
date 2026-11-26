import React from 'react';
import { FileText, ShieldAlert, Scale, CheckCircle2 } from 'lucide-react';

export default function TermsOfService() {
  return (
    <article className="max-w-4xl mx-auto px-4 py-16 sm:py-24 text-slate-300 leading-relaxed text-sm sm:text-base">
      <header className="text-center mb-16">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold mb-4">
          <FileText className="w-3.5 h-3.5" />
          <span>Văn Bản Pháp Lý</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
          Điều Khoản Dịch Vụ (Terms of Service)
        </h1>
        <p className="mt-4 text-xs sm:text-sm text-slate-400">
          Cập nhật lần cuối: Ngày 20 tháng 11 năm 2026 • Áp dụng cho mọi người dùng
        </p>
      </header>

      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-8 sm:p-12 shadow-xl space-y-8">
        <section>
          <h2 className="text-xl font-bold text-white mb-3 flex items-center space-x-2">
            <span className="text-indigo-400">1.</span>
            <span>Chấp Thuận Các Điều Khoản</span>
          </h2>
          <p>
            Chào mừng bạn đến với <strong>ClearMedia AI</strong>. Khi truy cập hoặc sử dụng trang web và các công cụ trực tuyến của chúng tôi, bạn đồng ý chịu sự ràng buộc của Điều khoản dịch vụ này cùng Chính sách bảo mật của chúng tôi. Nếu bạn không đồng ý với bất kỳ phần nào của các điều khoản này, vui lòng ngừng sử dụng dịch vụ ngay lập tức.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-white mb-3 flex items-center space-x-2">
            <span className="text-indigo-400">2.</span>
            <span>Mục Đích Sử Dụng Hợp Pháp (Fair Use)</span>
          </h2>
          <p>
            ClearMedia AI cung cấp các công cụ đồ họa và xử lý media số nhằm mục đích:
          </p>
          <ul className="list-disc pl-6 space-y-2 mt-2">
            <li>Hỗ trợ người dùng tải và sao lưu nội dung cá nhân phục vụ mục đích học tập, nghiên cứu và xem ngoại tuyến (Fair Use).</li>
            <li>Hỗ trợ nhà sáng tạo nội dung tự chỉnh sửa, gỡ bỏ watermark và nâng cấp độ phân giải cho các video mà họ nắm quyền sở hữu hoặc có sự cho phép của chủ sở hữu bản quyền.</li>
            <li><strong>Nghiêm cấm:</strong> Người dùng không được sử dụng công cụ để vi phạm bản quyền thương mại, phát tán nội dung vi phạm pháp luật, xâm phạm đời tư hoặc re-up tác phẩm của người khác nhằm trục lợi trái phép.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-bold text-white mb-3 flex items-center space-x-2">
            <span className="text-indigo-400">3.</span>
            <span>Quyền Sở Hữu Trí Tuệ & Nhãn Hiệu</span>
          </h2>
          <p>
            Mọi tên gọi của các nền tảng mạng xã hội (như TikTok, Facebook, Instagram) xuất hiện trên website chỉ mang tính chất định tuyến kỹ thuật và mô tả tính tương thích của công cụ. Tất cả các nhãn hiệu, logo và bản quyền video thuộc về chủ sở hữu hợp pháp tương ứng của chúng. ClearMedia AI không tuyên bố bất kỳ quyền sở hữu nào đối với nội dung của bên thứ ba.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-white mb-3 flex items-center space-x-2">
            <span className="text-indigo-400">4.</span>
            <span>Tuyên Bố Từ Chối Bảo Đảm ("As-Is")</span>
          </h2>
          <p>
            Dịch vụ của ClearMedia AI được cung cấp trên cơ sở <strong>"nguyên trạng" (As-Is)</strong> và <strong>"sẵn có" (As-Available)</strong>. Mặc dù chúng tôi nỗ lực tối đa để duy trì thời gian hoạt động và chất lượng xử lý, chúng tôi không bảo đảm rằng dịch vụ sẽ không bao giờ bị gián đoạn, hoàn toàn không có lỗi kỹ thuật hoặc tương thích với 100% các liên kết video do thay đổi thuật toán từ các nền tảng bên thứ ba.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-white mb-3 flex items-center space-x-2">
            <span className="text-indigo-400">5.</span>
            <span>Giới Hạn Trách Nhiệm Pháp Lý</span>
          </h2>
          <p>
            Trong mọi trường hợp được pháp luật cho phép, ClearMedia AI và các nhà phát triển sẽ không chịu trách nhiệm đối với bất kỳ thiệt hại trực tiếp, gián tiếp, ngẫu nhiên hoặc hậu quả nào phát sinh từ việc sử dụng hoặc không thể sử dụng dịch vụ của chúng tôi, bao gồm cả các hành vi vi phạm bản quyền do người dùng tự ý thực hiện.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-white mb-3 flex items-center space-x-2">
            <span className="text-indigo-400">6.</span>
            <span>Thay Đổi Điều Khoản</span>
          </h2>
          <p>
            Chúng tôi bảo lưu quyền cập nhật hoặc thay đổi Điều khoản dịch vụ này bất kỳ lúc nào để phù hợp với các quy định pháp luật và chính sách nền tảng mới. Các thay đổi sẽ có hiệu lực ngay khi được đăng tải trên trang này.
          </p>
        </section>
      </div>
    </article>
  );
}
