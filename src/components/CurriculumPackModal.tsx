import { useState } from 'react';
import { BookOpenCheck, CheckCircle2, Sparkles, X } from 'lucide-react';
import { CURRICULUM_PACKS } from '../data/curriculumPacks';
import type { Deck } from '../types/vocab';

interface CurriculumPackModalProps {
  decks: Deck[];
  onClose: () => void;
  onImportPack: (packId: string) => Promise<void>;
}

export function CurriculumPackModal({
  decks,
  onClose,
  onImportPack,
}: CurriculumPackModalProps) {
  const [loadingPackId, setLoadingPackId] = useState<string | null>(null);
  const existingTitles = new Set(decks.map((d) => d.title.trim().toLowerCase()));

  const handleImport = async (packId: string) => {
    if (loadingPackId) return;
    setLoadingPackId(packId);
    try {
      await onImportPack(packId);
    } finally {
      setLoadingPackId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h3 className="font-bold text-lg text-stone-900 flex items-center gap-2">
              <BookOpenCheck className="w-5 h-5 text-indigo-600" />
              Chọn bộ từ theo giáo trình &amp; TOPIK
            </h3>
            <p className="text-xs text-stone-500 mt-1">
              Bấm chọn gói giáo trình bạn muốn thêm vào tài khoản. Những bộ đã có sẵn sẽ được tự
              động bỏ qua để không bị trùng.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3.5">
          {CURRICULUM_PACKS.map((pack) => {
            const addedCount = pack.decks.filter((d) =>
              existingTitles.has(d.title.trim().toLowerCase())
            ).length;
            const fullyAdded = addedCount === pack.decks.length;
            const totalWords = pack.decks.reduce((sum, d) => sum + d.words.length, 0);
            const isBusy = loadingPackId === pack.id;

            return (
              <div
                key={pack.id}
                className="rounded-2xl border border-stone-200 p-4 sm:p-5 bg-stone-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                      {pack.badge}
                    </span>
                    <span className="text-[11px] text-stone-500">
                      {pack.decks.length} chủ đề · {totalWords} từ
                    </span>
                  </div>
                  <h4 className="font-bold text-stone-900 text-sm sm:text-base">{pack.name}</h4>
                  <p className="text-xs text-stone-600">{pack.description}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {pack.decks.map((d) => {
                      const hasDeck = existingTitles.has(d.title.trim().toLowerCase());
                      return (
                        <span
                          key={d.title}
                          className={`text-[11px] px-2 py-0.5 rounded-lg border ${
                            hasDeck
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : 'bg-white border-stone-200 text-stone-600'
                          }`}
                        >
                          {d.title}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="shrink-0">
                  {fullyAdded ? (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                      <CheckCircle2 className="w-4 h-4" />
                      Đã nạp đủ
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={Boolean(loadingPackId)}
                      onClick={() => void handleImport(pack.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold transition cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {isBusy ? 'Đang nạp...' : addedCount > 0 ? 'Nạp phần còn thiếu' : 'Nạp gói này'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
