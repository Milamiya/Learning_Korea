import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { FileSpreadsheet, Upload, X } from 'lucide-react';
import { parseVocabularyText, type ParsedImportRow } from '../lib/importParser';
import type { Deck } from '../types/vocab';

interface ImportWordsModalProps {
  decks: Deck[];
  defaultDeckId?: string;
  onClose: () => void;
  onImport: (options: {
    deckId: string | null;
    newDeckTitle: string;
    rows: ParsedImportRow[];
  }) => Promise<void>;
}

const SAMPLE_TEMPLATE = `Hangul\tNghĩa tiếng Việt\tPhiên âm\tLoại từ\tVí dụ Hàn\tDịch ví dụ\tGhi chú
한국어\tTiếng Hàn Quốc\thangugeo\tDanh từ\t한국어를 공부해요.\tTôi học tiếng Hàn.\tTiếng Hàn Tổng Hợp 1
선생님\tGiáo viên\tseonsaengnim\tDanh từ\t선생님, 감사합니다.\tCảm ơn thầy/cô ạ.\tSeoul Plus 1A`;

export function ImportWordsModal({
  decks,
  defaultDeckId,
  onClose,
  onImport,
}: ImportWordsModalProps) {
  const [targetMode, setTargetMode] = useState<'existing' | 'new'>(
    decks.length > 0 ? 'existing' : 'new'
  );
  const [selectedDeckId, setSelectedDeckId] = useState<string>(
    defaultDeckId && defaultDeckId !== 'all' ? defaultDeckId : decks[0]?.id ?? ''
  );
  const [newDeckTitle, setNewDeckTitle] = useState('');
  const [rawText, setRawText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const parsed = useMemo(() => parseVocabularyText(rawText), [rawText]);

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawText(text);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (parsed.rows.length === 0 || submitting) return;
    if (targetMode === 'existing' && !selectedDeckId) return;
    if (targetMode === 'new' && !newDeckTitle.trim()) return;

    setSubmitting(true);
    try {
      await onImport({
        deckId: targetMode === 'existing' ? selectedDeckId : null,
        newDeckTitle: newDeckTitle.trim(),
        rows: parsed.rows,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="font-bold text-lg text-stone-900 flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
              Nhập hàng loạt từ Excel / Google Sheets / CSV
            </h3>
            <p className="text-xs text-stone-500 mt-1">
              Copy bảng từ vựng (tối thiểu 2 cột: <strong>Chữ Hàn</strong> và{' '}
              <strong>Nghĩa tiếng Việt</strong>) rồi dán trực tiếp vào ô bên dưới, hoặc chọn file{' '}
              <code className="px-1 bg-stone-100 rounded">.csv</code>.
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

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {/* Chọn bộ từ đích */}
          <div className="bg-stone-50 rounded-2xl border border-stone-200 p-3.5 space-y-2.5">
            <div className="flex gap-2">
              <button
                type="button"
                disabled={decks.length === 0}
                onClick={() => setTargetMode('existing')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${
                  targetMode === 'existing'
                    ? 'bg-white text-indigo-700 shadow-xs border border-stone-200'
                    : 'text-stone-600'
                }`}
              >
                Thêm vào bộ từ có sẵn
              </button>
              <button
                type="button"
                onClick={() => setTargetMode('new')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  targetMode === 'new'
                    ? 'bg-white text-indigo-700 shadow-xs border border-stone-200'
                    : 'text-stone-600'
                }`}
              >
                Tạo bộ từ mới
              </button>
            </div>

            {targetMode === 'existing' ? (
              <select
                value={selectedDeckId}
                onChange={(e) => setSelectedDeckId(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
              >
                {decks.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                required
                value={newDeckTitle}
                onChange={(e) => setNewDeckTitle(e.target.value)}
                placeholder="Ví dụ: Tiếng Hàn Tổng Hợp 2 · Bài 1"
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
              />
            )}
          </div>

          {/* Tải file hoặc dán mẫu */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 hover:bg-stone-50 text-xs font-semibold text-stone-700 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-indigo-600" />
              Chọn file .csv / .txt
              <input
                type="file"
                accept=".csv,.txt,.tsv"
                onChange={(e) => void handleFileUpload(e)}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={() => setRawText(SAMPLE_TEMPLATE)}
              className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              Điền thử dữ liệu mẫu
            </button>
          </div>

          <div>
            <textarea
              rows={7}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`Dán từ Excel / Google Sheets hoặc nhập mỗi dòng 1 từ:\n안녕하세요, Xin chào, annyeonghaseyo, Cụm giao tiếp, 안녕하세요!, Xin chào!`}
              className="w-full rounded-2xl border border-stone-300 p-3.5 text-xs font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <p className="text-[11px] text-stone-500 mt-1">
              Thứ tự cột hỗ trợ: <code>Hangul | Nghĩa Việt | Phiên âm | Loại từ | Ví dụ Hàn | Dịch ví dụ | Ghi chú</code> (chỉ cần 2 cột đầu là đủ).
            </p>
          </div>

          {/* Xem trước kết quả đọc */}
          {rawText.trim() && (
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-emerald-700">
                  Nhận diện hợp lệ: {parsed.rows.length} từ
                </span>
                {parsed.skippedLines > 0 && (
                  <span className="text-amber-700">
                    Bỏ qua {parsed.skippedLines} dòng thiếu nghĩa hoặc chữ Hàn
                  </span>
                )}
              </div>

              {parsed.rows.length > 0 && (
                <div className="space-y-1 max-h-32 overflow-y-auto text-xs">
                  {parsed.rows.slice(0, 5).map((r, i) => (
                    <div
                      key={`${r.hangul}-${i}`}
                      className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-stone-200/70"
                    >
                      <span className="font-korean font-bold text-stone-900">{r.hangul}</span>
                      <span className="text-stone-600 truncate ml-3">{r.meaning_vi}</span>
                    </div>
                  ))}
                  {parsed.rows.length > 5 && (
                    <p className="text-[11px] text-stone-400 text-center">
                      ... và {parsed.rows.length - 5} từ nữa
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={parsed.rows.length === 0 || submitting}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
            >
              {submitting ? 'Đang lưu...' : `Nhập ${parsed.rows.length} từ vào Supabase`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
