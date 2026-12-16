import { useMemo, useState, type FormEvent } from 'react';
import {
  FileSpreadsheet,
  FolderPlus,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import type { ParsedImportRow } from '../lib/importParser';
import { speakKorean } from '../lib/tts';
import type { DeckInput, WordInput } from '../services/vocabService';
import type { Deck, DeckColor, WordStatus, WordWithProgress } from '../types/vocab';
import { ImportWordsModal } from './ImportWordsModal';

interface LibraryViewProps {
  decks: Deck[];
  words: WordWithProgress[];
  onOpenPackModal: () => void;
  onBulkImportWords: (options: {
    deckId: string | null;
    newDeckTitle: string;
    rows: ParsedImportRow[];
  }) => Promise<void>;
  onCreateDeck: (input: DeckInput) => Promise<void>;
  onDeleteDeck: (deckId: string) => Promise<void>;
  onCreateWord: (input: WordInput) => Promise<void>;
  onUpdateWord: (wordId: string, input: Partial<WordInput>) => Promise<void>;
  onDeleteWord: (wordId: string) => Promise<void>;
}

const STATUS_BADGE: Record<WordStatus, { label: string; className: string }> = {
  new: { label: 'Chưa học', className: 'bg-stone-100 text-stone-600' },
  learning: { label: 'Đang học', className: 'bg-amber-100 text-amber-800' },
  mastered: { label: 'Đã thuộc', className: 'bg-emerald-100 text-emerald-700' },
};

const EMPTY_WORD_FORM: WordInput = {
  deck_id: '',
  hangul: '',
  hanja: '',
  romanization: '',
  meaning_vi: '',
  part_of_speech: 'Danh từ',
  example_ko: '',
  example_vi: '',
  notes: '',
};

export function LibraryView({
  decks,
  words,
  onOpenPackModal,
  onBulkImportWords,
  onCreateDeck,
  onDeleteDeck,
  onCreateWord,
  onUpdateWord,
  onDeleteWord,
}: LibraryViewProps) {
  const [search, setSearch] = useState('');
  const [deckFilter, setDeckFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | WordStatus>('all');
  const [showImportModal, setShowImportModal] = useState(false);

  const [showDeckModal, setShowDeckModal] = useState(false);
  const [deckTitle, setDeckTitle] = useState('');
  const [deckTitleKo, setDeckTitleKo] = useState('');
  const [deckLevel, setDeckLevel] = useState('TOPIK I');
  const [deckDesc, setDeckDesc] = useState('');
  const [deckColor, setDeckColor] = useState<DeckColor>('indigo');

  const [showWordModal, setShowWordModal] = useState(false);
  const [editingWordId, setEditingWordId] = useState<string | null>(null);
  const [wordForm, setWordForm] = useState<WordInput>(EMPTY_WORD_FORM);
  const [submitting, setSubmitting] = useState(false);

  const filteredWords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return words.filter((w) => {
      if (deckFilter !== 'all' && w.deck_id !== deckFilter) return false;
      const status: WordStatus = w.progress?.status ?? 'new';
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (!q) return true;
      return (
        w.hangul.toLowerCase().includes(q) ||
        w.meaning_vi.toLowerCase().includes(q) ||
        w.romanization.toLowerCase().includes(q)
      );
    });
  }, [words, search, deckFilter, statusFilter]);

  const openAddWordModal = () => {
    setEditingWordId(null);
    setWordForm({
      ...EMPTY_WORD_FORM,
      deck_id: deckFilter !== 'all' ? deckFilter : decks[0]?.id ?? '',
    });
    setShowWordModal(true);
  };

  const openEditWordModal = (word: WordWithProgress) => {
    setEditingWordId(word.id);
    setWordForm({
      deck_id: word.deck_id,
      hangul: word.hangul,
      hanja: word.hanja,
      romanization: word.romanization,
      meaning_vi: word.meaning_vi,
      part_of_speech: word.part_of_speech,
      example_ko: word.example_ko,
      example_vi: word.example_vi,
      notes: word.notes,
    });
    setShowWordModal(true);
  };

  const handleSaveDeck = async (e: FormEvent) => {
    e.preventDefault();
    if (!deckTitle.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onCreateDeck({
        title: deckTitle.trim(),
        title_ko: deckTitleKo.trim(),
        description: deckDesc.trim(),
        level: deckLevel.trim() || 'TOPIK I',
        color: deckColor,
      });
      setDeckTitle('');
      setDeckTitleKo('');
      setDeckDesc('');
      setShowDeckModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveWord = async (e: FormEvent) => {
    e.preventDefault();
    if (!wordForm.hangul.trim() || !wordForm.meaning_vi.trim() || !wordForm.deck_id || submitting) {
      return;
    }
    setSubmitting(true);
    try {
      const payload: WordInput = {
        ...wordForm,
        hangul: wordForm.hangul.trim(),
        hanja: wordForm.hanja.trim(),
        romanization: wordForm.romanization.trim(),
        meaning_vi: wordForm.meaning_vi.trim(),
        part_of_speech: wordForm.part_of_speech.trim() || 'Danh từ',
        example_ko: wordForm.example_ko.trim(),
        example_vi: wordForm.example_vi.trim(),
        notes: wordForm.notes.trim(),
      };
      if (editingWordId) {
        await onUpdateWord(editingWordId, payload);
      } else {
        await onCreateWord(payload);
      }
      setShowWordModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header hành động */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-stone-900">Kho từ vựng &amp; Chủ đề</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Quản lý {decks.length} bộ từ và {words.length} từ vựng được lưu trên Supabase.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenPackModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-700 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            Nạp theo giáo trình
          </button>
          <button
            type="button"
            onClick={() => setShowImportModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Nhập từ Excel / CSV
          </button>
          <button
            type="button"
            onClick={() => setShowDeckModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-800 cursor-pointer"
          >
            <FolderPlus className="w-4 h-4 text-indigo-600" />
            Tạo bộ từ mới
          </button>
          <button
            type="button"
            disabled={decks.length === 0}
            onClick={openAddWordModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Thêm từ vựng
          </button>
        </div>
      </div>

      {/* Bộ lọc bộ từ (chips) */}
      {decks.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setDeckFilter('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              deckFilter === 'all'
                ? 'bg-stone-900 text-white'
                : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
            }`}
          >
            Tất cả ({words.length})
          </button>
          {decks.map((d) => {
            const count = words.filter((w) => w.deck_id === d.id).length;
            const active = deckFilter === d.id;
            return (
              <div
                key={d.id}
                className={`inline-flex items-center gap-1.5 pl-3.5 pr-2 py-1.5 rounded-full text-xs font-semibold transition ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white border border-stone-200 text-stone-700'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setDeckFilter(d.id)}
                  className="cursor-pointer"
                >
                  {d.title} ({count})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Xóa bộ "${d.title}" và toàn bộ từ bên trong?`)) {
                      if (deckFilter === d.id) setDeckFilter('all');
                      void onDeleteDeck(d.id);
                    }
                  }}
                  className={`p-0.5 rounded-full transition cursor-pointer ${
                    active ? 'hover:bg-indigo-500 text-indigo-100' : 'hover:bg-rose-50 text-stone-400 hover:text-rose-600'
                  }`}
                  title="Xóa bộ từ này"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Thanh tìm kiếm & lọc trạng thái */}
      <div className="bg-white rounded-2xl border border-stone-200 p-3.5 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo Hangul, nghĩa tiếng Việt hoặc phiên âm..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | WordStatus)}
          className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm font-medium text-stone-700"
        >
          <option value="all">Mọi trạng thái</option>
          <option value="new">Chưa học</option>
          <option value="learning">Đang học</option>
          <option value="mastered">Đã thuộc</option>
        </select>
      </div>

      {/* Danh sách từ vựng */}
      {filteredWords.length === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200 p-10 text-center text-sm text-stone-500">
          Không tìm thấy từ vựng phù hợp.
        </div>
      ) : (
        <div className="grid gap-3">
          {filteredWords.map((word) => {
            const status = word.progress?.status ?? 'new';
            const badge = STATUS_BADGE[status];
            return (
              <div
                key={word.id}
                className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-stone-300 transition"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-korean text-xl font-bold text-stone-900">
                      {word.hangul}
                    </span>
                    {word.romanization && (
                      <span className="text-xs text-indigo-600 font-medium">
                        [{word.romanization}]
                      </span>
                    )}
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${badge.className}`}>
                      {badge.label}
                    </span>
                    <span className="text-[11px] text-stone-400">{word.part_of_speech}</span>
                  </div>

                  <p className="text-sm font-semibold text-stone-800">{word.meaning_vi}</p>

                  {word.example_ko && (
                    <p className="text-xs text-stone-500">
                      <span className="font-korean text-stone-700">{word.example_ko}</span>
                      {word.example_vi ? ` — ${word.example_vi}` : ''}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => speakKorean(word.hangul)}
                    className="p-2 rounded-xl border border-stone-200 hover:bg-indigo-50 hover:text-indigo-700 text-stone-600 cursor-pointer"
                    title="Nghe phát âm"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditWordModal(word)}
                    className="p-2 rounded-xl border border-stone-200 hover:bg-stone-100 text-stone-600 cursor-pointer"
                    title="Chỉnh sửa"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Xóa từ "${word.hangul}"?`)) {
                        void onDeleteWord(word.id);
                      }
                    }}
                    className="p-2 rounded-xl border border-stone-200 hover:bg-rose-50 hover:text-rose-600 text-stone-500 cursor-pointer"
                    title="Xóa từ"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal tạo bộ từ mới */}
      {showDeckModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg text-stone-900">Tạo bộ từ vựng mới</h3>
              <button
                type="button"
                onClick={() => setShowDeckModal(false)}
                className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSaveDeck(e)} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Tên bộ từ (tiếng Việt) *
                </label>
                <input
                  type="text"
                  required
                  value={deckTitle}
                  onChange={(e) => setDeckTitle(e.target.value)}
                  placeholder="Ví dụ: Du lịch & Sân bay"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Tên tiếng Hàn
                  </label>
                  <input
                    type="text"
                    value={deckTitleKo}
                    onChange={(e) => setDeckTitleKo(e.target.value)}
                    placeholder="여행과 공항"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm font-korean"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Trình độ
                  </label>
                  <input
                    type="text"
                    value={deckLevel}
                    onChange={(e) => setDeckLevel(e.target.value)}
                    placeholder="TOPIK I"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Màu thẻ</label>
                <select
                  value={deckColor}
                  onChange={(e) => setDeckColor(e.target.value as DeckColor)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                >
                  <option value="indigo">Xanh chàm (Indigo)</option>
                  <option value="rose">Đỏ hoa (Rose)</option>
                  <option value="emerald">Xanh ngọc (Emerald)</option>
                  <option value="amber">Vàng hổ phách (Amber)</option>
                  <option value="sky">Xanh trời (Sky)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Mô tả</label>
                <textarea
                  rows={2}
                  value={deckDesc}
                  onChange={(e) => setDeckDesc(e.target.value)}
                  placeholder="Ghi chú ngắn về chủ đề này..."
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeckModal(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Đang lưu...' : 'Tạo bộ từ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal thêm/sửa từ vựng */}
      {showWordModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg text-stone-900">
                {editingWordId ? 'Cập nhật từ vựng' : 'Thêm từ vựng mới'}
              </h3>
              <button
                type="button"
                onClick={() => setShowWordModal(false)}
                className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSaveWord(e)} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Bộ từ vựng *
                </label>
                <select
                  required
                  value={wordForm.deck_id}
                  onChange={(e) => setWordForm((f) => ({ ...f, deck_id: e.target.value }))}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                >
                  {decks.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Chữ Hangul *
                  </label>
                  <input
                    type="text"
                    required
                    value={wordForm.hangul}
                    onChange={(e) => setWordForm((f) => ({ ...f, hangul: e.target.value }))}
                    placeholder="한국어"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm font-korean"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Phiên âm (Romanization)
                  </label>
                  <input
                    type="text"
                    value={wordForm.romanization}
                    onChange={(e) => setWordForm((f) => ({ ...f, romanization: e.target.value }))}
                    placeholder="hangugeo"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Nghĩa tiếng Việt *
                </label>
                <input
                  type="text"
                  required
                  value={wordForm.meaning_vi}
                  onChange={(e) => setWordForm((f) => ({ ...f, meaning_vi: e.target.value }))}
                  placeholder="Tiếng Hàn Quốc"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Loại từ</label>
                  <select
                    value={wordForm.part_of_speech}
                    onChange={(e) => setWordForm((f) => ({ ...f, part_of_speech: e.target.value }))}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  >
                    <option value="Danh từ">Danh từ</option>
                    <option value="Động từ">Động từ</option>
                    <option value="Tính từ">Tính từ</option>
                    <option value="Trạng từ">Trạng từ</option>
                    <option value="Cụm giao tiếp">Cụm giao tiếp</option>
                    <option value="Câu hỏi">Câu hỏi</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Hán tự (nếu có)
                  </label>
                  <input
                    type="text"
                    value={wordForm.hanja}
                    onChange={(e) => setWordForm((f) => ({ ...f, hanja: e.target.value }))}
                    placeholder="韓國語"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Câu ví dụ (tiếng Hàn)
                </label>
                <input
                  type="text"
                  value={wordForm.example_ko}
                  onChange={(e) => setWordForm((f) => ({ ...f, example_ko: e.target.value }))}
                  placeholder="저는 한국어를 열심히 공부해요."
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm font-korean"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Dịch nghĩa câu ví dụ
                </label>
                <input
                  type="text"
                  value={wordForm.example_vi}
                  onChange={(e) => setWordForm((f) => ({ ...f, example_vi: e.target.value }))}
                  placeholder="Tôi chăm chỉ học tiếng Hàn."
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Ghi chú</label>
                <input
                  type="text"
                  value={wordForm.notes}
                  onChange={(e) => setWordForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Mẹo nhớ hoặc cách chia đuôi câu..."
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowWordModal(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Đang lưu...' : editingWordId ? 'Lưu thay đổi' : 'Thêm từ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showImportModal && (
        <ImportWordsModal
          decks={decks}
          defaultDeckId={deckFilter}
          onClose={() => setShowImportModal(false)}
          onImport={onBulkImportWords}
        />
      )}
    </div>
  );
}
