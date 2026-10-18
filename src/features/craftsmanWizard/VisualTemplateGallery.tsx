// src/features/craftsmanWizard/VisualTemplateGallery.tsx
import React, { useState, useMemo } from 'react';
import { Search, Sparkles, ArrowRight, Layers, Ruler, TrendingUp, Flame, Box } from 'lucide-react';
import { CRAFTSMAN_CORE_TEMPLATES } from './coreTemplates';
import type { CraftsmanCategory, CraftsmanCoreTemplate } from './types';

interface VisualTemplateGalleryProps {
  selectedTemplateId: string;
  onSelectTemplate: (template: CraftsmanCoreTemplate) => void;
  onOpenHV02Guide?: () => void;
}

export const VisualTemplateGallery: React.FC<VisualTemplateGalleryProps> = ({
  selectedTemplateId,
  onSelectTemplate,
  onOpenHV02Guide,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CraftsmanCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const normalize = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase();

  const filteredTemplates = useMemo(() => {
    const q = normalize(searchQuery.trim());
    return CRAFTSMAN_CORE_TEMPLATES.filter((t) => {
      const matchCat = selectedCategory === 'all' || t.category === selectedCategory;
      if (!matchCat) return false;
      if (!q) return true;
      const haystack = normalize(`${t.name} ${t.tagline} ${t.categoryLabel} ${t.pieceCountHint}`);
      return haystack.includes(q);
    });
  }, [selectedCategory, searchQuery]);

  const categories: { id: CraftsmanCategory; label: string; icon: any }[] = [
    { id: 'all', label: 'Tất cả (12)', icon: Sparkles },
    { id: 'stair_landing', label: 'Cầu thang & Chiếu nghỉ', icon: TrendingUp },
    { id: 'tam_cap', label: 'Tam cấp', icon: Ruler },
    { id: 'kitchen', label: 'Mặt bàn bếp', icon: Flame },
    { id: 'column_trim', label: 'Cột & Chỉ phào', icon: Box },
  ];

  // Vẽ hình minh họa SVG đặc trưng cho từng loại kết cấu
  const renderThumbnail = (id: string) => {
    switch (id) {
      case 'chieu_nghi_nhan_vien':
        return (
          <svg viewBox="0 0 100 80" className="w-full h-24 select-none">
            {/* 4 viền ngoài */}
            <polygon points="10,10 90,10 75,22 25,22" fill="#334155" stroke="#f59e0b" strokeWidth="1" />
            <polygon points="10,70 90,70 75,58 25,58" fill="#334155" stroke="#f59e0b" strokeWidth="1" />
            <polygon points="10,10 25,22 25,58 10,70" fill="#1e293b" stroke="#f59e0b" strokeWidth="1" />
            <polygon points="90,10 75,22 75,58 90,70" fill="#1e293b" stroke="#f59e0b" strokeWidth="1" />
            {/* Nhân giữa */}
            <rect x="27" y="24" width="46" height="32" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
            <text x="50" y="42" textAnchor="middle" fill="#38bdf8" fontSize="8" fontWeight="bold">Nhân đá</text>
          </svg>
        );
      case 'thang_2_ve':
      case 'thang_l_chieu_nghi':
        return (
          <svg viewBox="0 0 100 80" className="w-full h-24 select-none">
            {/* Bậc thang trắc dọc */}
            <path
              d="M10,70 L25,70 L25,55 L40,55 L40,40 L55,40 L55,25 L75,25 L75,10 L90,10"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2.5"
            />
            {/* Mũi tên hướng lên */}
            <line x1="15" y1="65" x2="85" y2="15" stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 2" />
            <polygon points="85,15 80,18 82,22" fill="#38bdf8" />
            <text x="50" y="76" textAnchor="middle" fill="#94a3b8" fontSize="7">Bậc & Cổ tự động</text>
          </svg>
        );
      case 'tam_cap_thang':
        return (
          <svg viewBox="0 0 100 80" className="w-full h-24 select-none">
            {/* 3 bậc tam cấp giật cấp */}
            <rect x="10" y="48" width="80" height="18" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.5" rx="1" />
            <rect x="20" y="30" width="60" height="18" fill="#334155" stroke="#f59e0b" strokeWidth="1.5" rx="1" />
            <rect x="30" y="12" width="40" height="18" fill="#475569" stroke="#f59e0b" strokeWidth="1.5" rx="1" />
            <text x="50" y="24" textAnchor="middle" fill="#f8fafc" fontSize="7" fontWeight="bold">Bậc 3</text>
            <text x="50" y="42" textAnchor="middle" fill="#f8fafc" fontSize="7" fontWeight="bold">Bậc 2</text>
            <text x="50" y="60" textAnchor="middle" fill="#f8fafc" fontSize="7" fontWeight="bold">Bậc 1</text>
          </svg>
        );
      case 'tam_cap_chu_u':
        return (
          <svg viewBox="0 0 100 80" className="w-full h-24 select-none">
            {/* Hình chữ U */}
            <polygon points="15,15 85,15 85,70 65,70 65,35 35,35 35,70 15,70" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" />
            <text x="50" y="28" textAnchor="middle" fill="#38bdf8" fontSize="8" fontWeight="bold">Mặt trước</text>
            <text x="25" y="55" textAnchor="middle" fill="#cbd5e1" fontSize="7">Hồi trái</text>
            <text x="75" y="55" textAnchor="middle" fill="#cbd5e1" fontSize="7">Hồi phải</text>
          </svg>
        );
      case 'tam_cap_tron':
        return (
          <svg viewBox="0 0 100 80" className="w-full h-24 select-none">
            {/* Cung tròn đồng tâm */}
            <path d="M15,70 A45,45 0 0,1 85,70" fill="none" stroke="#f59e0b" strokeWidth="3" />
            <path d="M25,70 A35,35 0 0,1 75,70" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
            <path d="M35,70 A25,25 0 0,1 65,70" fill="none" stroke="#cbd5e1" strokeWidth="2" />
            <text x="50" y="40" textAnchor="middle" fill="#f59e0b" fontSize="8" fontWeight="bold">Cung cổ 3</text>
          </svg>
        );
      case 'bep_thang':
        return (
          <svg viewBox="0 0 100 80" className="w-full h-24 select-none">
            {/* Mặt bàn chữ nhật */}
            <rect x="10" y="25" width="80" height="30" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.5" rx="2" />
            {/* Lỗ khoét bếp */}
            <rect x="22" y="32" width="24" height="16" fill="#450a0a" stroke="#ef4444" strokeWidth="1.2" strokeDasharray="2 2" />
            {/* Lỗ khoét chậu */}
            <rect x="56" y="32" width="24" height="16" fill="#082f49" stroke="#38bdf8" strokeWidth="1.2" strokeDasharray="2 2" />
            <text x="34" y="43" textAnchor="middle" fill="#fca5a5" fontSize="6">Bếp từ</text>
            <text x="68" y="43" textAnchor="middle" fill="#bae6fd" fontSize="6">Chậu rửa</text>
          </svg>
        );
      case 'bep_chu_l':
        return (
          <svg viewBox="0 0 100 80" className="w-full h-24 select-none">
            {/* Bàn chữ L */}
            <polygon points="10,15 90,15 90,40 40,40 40,70 10,70" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.8" />
            <line x1="40" y1="15" x2="40" y2="40" stroke="#f59e0b" strokeWidth="1" strokeDasharray="2 2" />
            <rect x="18" y="22" width="16" height="12" fill="#450a0a" stroke="#ef4444" strokeWidth="1" strokeDasharray="2 1" />
            <text x="65" y="30" textAnchor="middle" fill="#cbd5e1" fontSize="7">Cánh chính</text>
            <text x="25" y="58" textAnchor="middle" fill="#cbd5e1" fontSize="7">Cánh phụ</text>
          </svg>
        );
      case 'cot_vuong_4_mat':
        return (
          <svg viewBox="0 0 100 80" className="w-full h-24 select-none">
            <rect x="30" y="15" width="40" height="50" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" />
            <line x1="30" y1="15" x2="35" y2="10" stroke="#f59e0b" strokeWidth="1" />
            <line x1="70" y1="15" x2="75" y2="10" stroke="#f59e0b" strokeWidth="1" />
            <line x1="35" y1="10" x2="75" y2="10" stroke="#f59e0b" strokeWidth="1" />
            <line x1="70" y1="65" x2="75" y2="60" stroke="#f59e0b" strokeWidth="1" />
            <line x1="75" y1="10" x2="75" y2="60" stroke="#f59e0b" strokeWidth="1" />
            <text x="50" y="43" textAnchor="middle" fill="#f59e0b" fontSize="8" fontWeight="bold">Mòi 4 mặt</text>
          </svg>
        );
      case 'cot_ap_tuong_3_mat':
        return (
          <svg viewBox="0 0 100 80" className="w-full h-24 select-none">
            {/* Tường gạch nền */}
            <rect x="15" y="10" width="70" height="10" fill="#475569" stroke="#64748b" strokeWidth="1" />
            <text x="50" y="18" textAnchor="middle" fill="#cbd5e1" fontSize="6">TƯỜNG GẠCH ÁP SAU</text>
            {/* 3 mặt đá */}
            <polygon points="25,20 75,20 75,65 25,65" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" />
            <text x="50" y="45" textAnchor="middle" fill="#38bdf8" fontSize="8" fontWeight="bold">3 Mặt Lộ</text>
            <text x="50" y="55" textAnchor="middle" fill="#94a3b8" fontSize="6">(Không tấm sau)</text>
          </svg>
        );
      case 'chan_cot_phan_tang':
        return (
          <svg viewBox="0 0 100 80" className="w-full h-24 select-none">
            {/* Thân cột */}
            <rect x="35" y="10" width="30" height="30" fill="#1e293b" stroke="#94a3b8" strokeWidth="1" />
            {/* Tầng đế 1 */}
            <rect x="25" y="40" width="50" height="14" fill="#334155" stroke="#f59e0b" strokeWidth="1.5" />
            {/* Tầng đế 2 */}
            <rect x="15" y="54" width="70" height="16" fill="#475569" stroke="#f59e0b" strokeWidth="1.5" />
            <text x="50" y="27" textAnchor="middle" fill="#94a3b8" fontSize="7">Thân cột</text>
            <text x="50" y="65" textAnchor="middle" fill="#f59e0b" fontSize="7" fontWeight="bold">Chân đế giật cấp</text>
          </svg>
        );
      case 'chi_phao_nep_vat':
      default:
        return (
          <svg viewBox="0 0 100 80" className="w-full h-24 select-none">
            {/* Thanh nẹp vát 45 */}
            <polygon points="15,45 85,45 85,25 25,25 15,35" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" />
            <line x1="25" y1="25" x2="15" y2="35" stroke="#38bdf8" strokeWidth="2" />
            <text x="50" y="38" textAnchor="middle" fill="#38bdf8" fontSize="8" fontWeight="bold">Vát mòi 45°</text>
          </svg>
        );
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Tiêu đề & thanh tìm kiếm */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg">
        <div>
          <h2 className="text-base sm:text-lg font-black text-amber-400 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            BƯỚC 1: CHỌN MẪU ĐÁ THỰC CHIẾN
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Nhìn hình chọn đúng món anh chuẩn bị đo. Phần mềm sẽ tự động mở bản vẽ tương ứng.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm nhanh: chiếu nghỉ, bếp, cột, bậc..."
            className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Thanh bộ lọc loại công trình */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {categories.map((cat) => {
          const Icon = cat.icon;
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                isActive
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================= BANNER ĐẶC BIỆT: BÀI HV02 SAO 8 CÁNH ================= */}
      {onOpenHV02Guide && (
        <div className="bg-gradient-to-r from-amber-950/60 via-slate-900 to-sky-950/60 border-2 border-amber-500/70 rounded-3xl p-4 sm:p-5 flex flex-col md:flex-row items-center justify-between gap-4 shadow-2xl">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-2xl shadow-lg shadow-amber-500/30 shrink-0">
              ⭐
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold text-amber-300 bg-amber-950 px-2 py-0.5 rounded-full border border-amber-500/40">
                  CẨM NANG HÌNH HỌC THỰC HÀNH
                </span>
                <span className="text-[10px] text-emerald-400 font-bold bg-emerald-950 px-2 py-0.5 rounded-full border border-emerald-700">
                  16 Viên Ghép Phẳng Sáng/Tối
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-100 mt-1">
                Bài HV02: Sao 8 Cánh Ghép Phẳng (Dưỡng In 1:1 & Animation Từng Bước)
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Hai cách lấy dấu (Thước mét + Ke vuông & Compa + Góc), tự động sinh dưỡng 2 tay trái/phải và 16 thẻ cắt phôi xưởng.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenHV02Guide}
            className="shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition shadow-lg active:scale-95"
          >
            <Sparkles className="w-4 h-4" />
            <span>Mở Cẩm Nang & Dưỡng 1:1</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Lưới thẻ hình vẽ khổ lớn */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filteredTemplates.map((t) => {
          const isSelected = t.id === selectedTemplateId;
          return (
            <div
              key={t.id}
              onClick={() => onSelectTemplate(t)}
              className={`group bg-slate-900 border rounded-2xl p-4 flex flex-col justify-between cursor-pointer transition-all duration-200 hover:border-amber-400/80 hover:shadow-xl hover:shadow-amber-500/10 ${
                isSelected
                  ? 'border-amber-400 ring-2 ring-amber-500/30 bg-slate-900/90'
                  : 'border-slate-800'
              }`}
            >
              <div>
                {/* Header thẻ: Tên + Badge */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-sky-400 uppercase tracking-wider block">
                      {t.categoryLabel}
                    </span>
                    <h3 className="font-black text-sm text-slate-100 group-hover:text-amber-300 transition">
                      {t.name}
                    </h3>
                  </div>
                  {t.badge && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0">
                      {t.badge}
                    </span>
                  )}
                </div>

                {/* Khung hình SVG trực quan */}
                <div className="bg-slate-950/80 rounded-xl p-2 border border-slate-800/80 flex items-center justify-center my-2 group-hover:border-amber-500/40 transition">
                  {renderThumbnail(t.id)}
                </div>

                {/* Mô tả dễ hiểu */}
                <p className="text-xs text-slate-400 leading-relaxed mb-3 line-clamp-2">
                  {t.tagline}
                </p>
              </div>

              {/* Chân thẻ: Số phôi dự kiến + Nút bấm */}
              <div className="pt-2.5 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5" />
                  {t.pieceCountHint}
                </span>

                <button
                  type="button"
                  className="flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 transition shadow"
                >
                  <span>Đo mẫu này</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
