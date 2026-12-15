import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  RotateCw,
  Shuffle,
  Volume2,
  Zap,
} from 'lucide-react';
import { previewNextIntervalLabel } from '../lib/srs';
import { speakKorean } from '../lib/tts';
import type { Deck, ReviewRating, WordWithProgress } from '../types/vocab';

interface FlashcardViewProps {
  decks: Deck[];
  words: WordWithProgress[];
  initialDeckId?: string;
  onRateWord: (word: WordWithProgress, rating: ReviewRating) => Promise<void>;
}

const RATING_BUTTONS: Array<{
  rating: ReviewRating;
  label: string;
  shortcut: string;
  className: string;
}> = [
  {
    rating: 'again',
    label: 'Quên',
    shortcut: '1',
    className: 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200',
  },
  {
    rating: 'hard',
    label: 'Khó',
    shortcut: '2',
    className: 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200',
  },
  {
    rating: 'good',
    label: 'Nhớ',
    shortcut: '3',
    className: 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200',
  },
  {
    rating: 'easy',
    label: 'Thuộc lòng',
    shortcut: '4',
    className: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200',
  },
];

export function FlashcardView({
  decks,
  words,
  initialDeckId = 'all',
  onRateWord,
}: FlashcardViewProps) {
  const [selectedDeckId, setSelectedDeckId] = useState<string>(initialDeckId);
  const [studyMode, setStudyMode] = useState<'due' | 'all'>('due');
  const [flipped, setFlipped] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [shuffleSeed, setShuffleSeed] = useState(0);

  // Giữ danh sách queue ổn định trong phiên học hiện tại
  const [queueIds, setQueueIds] = useState<string[]>([]);

  useEffect(() => {
    setSelectedDeckId(initialDeckId);
  }, [initialDeckId]);

  const matchingWords = useMemo(() => {
    const now = Date.now();
    const filtered = words.filter((w) => {
      if (selectedDeckId !== 'all' && w.deck_id !== selectedDeckId) return false;
      if (studyMode === 'due') {
        return !w.progress || new Date(w.progress.next_review_at).getTime() <= now;
      }
      return true;
    });

    if (shuffleSeed > 0) {
      return [...filtered].sort(() => Math.random() - 0.5);
    }
    return filtered;
  }, [words, selectedDeckId, studyMode, shuffleSeed]);

  // Khởi tạo hoặc làm mới hàng đợi khi đổi bộ từ / chế độ / xáo trộn
  useEffect(() => {
    setQueueIds(matchingWords.map((w) => w.id));
    setFlipped(false);
    setReviewedCount(0);
    // Chỉ reset khi đổi bộ lọc hoặc xáo trộn, không reset mỗi lần words cập nhật sau khi rate
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDeckId, studyMode, shuffleSeed, words.length]);

  const wordMap = useMemo(() => new Map(words.map((w) => [w.id, w])), [words]);
  const currentWord = queueIds.length > 0 ? wordMap.get(queueIds[0]) ?? null : null;

  const handleRate = async (rating: ReviewRating) => {
    if (!currentWord || saving) return;
    setSaving(true);
    try {
      await onRateWord(currentWord, rating);
      setReviewedCount((c) => c + 1);
      setFlipped(false);
      setQueueIds((prev) => {
        const [, ...rest] = prev;
        // Nếu bấm Quên (again), đưa thẻ về cuối hàng đợi để ôn lại ngay trong phiên
        if (rating === 'again') {
          return [...rest, currentWord.id];
        }
        return rest;
      });
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!currentWord) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key.toLowerCase() === 'a') {
        speakKorean(currentWord.hangul);
      } else if (flipped) {
        if (e.key === '1') void handleRate('again');
        if (e.key === '2') void handleRate('hard');
        if (e.key === '3') void handleRate('good');
        if (e.key === '4') void handleRate('easy');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Thanh điều khiển bộ lọc */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedDeckId}
            onChange={(e) => setSelectedDeckId(e.target.value)}
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm font-medium text-stone-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">Tất cả bộ từ ({words.length})</option>
            {decks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-xl bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => setStudyMode('due')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                studyMode === 'due' ? 'bg-white text-indigo-700 shadow-sm' : 'text-stone-600'
              }`}
            >
              Đến hạn ôn
            </button>
            <button
              type="button"
              onClick={() => setStudyMode('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                studyMode === 'all' ? 'bg-white text-indigo-700 shadow-sm' : 'text-stone-600'
              }`}
            >
              Ôn toàn bộ
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-stone-500">
            Còn lại: <strong className="text-stone-900">{queueIds.length}</strong> · Đã ôn:{' '}
            <strong className="text-indigo-600">{reviewedCount}</strong>
          </span>
          <button
            type="button"
            onClick={() => setShuffleSeed((s) => s + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 hover:bg-stone-50 text-xs font-semibold text-stone-700 cursor-pointer"
            title="Xáo trộn lại hàng đợi"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Xáo trộn
          </button>
        </div>
      </div>

      {/* Khu vực Flashcard */}
      {!currentWord ? (
        <div className="bg-white rounded-3xl border border-stone-200 p-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-stone-900">
            {words.length === 0
              ? 'Kho từ vựng của bạn đang trống'
              : studyMode === 'due'
                ? 'Bạn đã ôn xong toàn bộ từ đến hạn!'
                : 'Đã hoàn thành hết danh sách từ!'}
          </h2>
          <p className="text-sm text-stone-500 max-w-md mx-auto">
            {words.length === 0
              ? 'Hãy vào Tổng quan để nạp bộ từ mẫu hoặc vào Kho từ vựng để thêm từ mới.'
              : studyMode === 'due'
                ? 'Bạn có thể chuyển sang chế độ "Ôn toàn bộ" để luyện thêm bất cứ lúc nào.'
                : 'Bấm Xáo trộn để học lại một vòng nữa.'}
          </p>
          {words.length > 0 && (
            <div className="flex justify-center gap-2 pt-2">
              {studyMode === 'due' && (
                <button
                  type="button"
                  onClick={() => setStudyMode('all')}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Chuyển sang Ôn toàn bộ
                </button>
              )}
              <button
                type="button"
                onClick={() => setShuffleSeed((s) => s + 1)}
                className="px-4 py-2.5 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-700 text-sm font-semibold cursor-pointer"
              >
                Học lại từ đầu
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <div
            onClick={() => setFlipped((f) => !f)}
            className="perspective-1200 cursor-pointer select-none"
          >
            <div
              className={`relative w-full min-h-[340px] transition-transform duration-500 transform-style-3d ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Mặt trước: Tiếng Hàn */}
              <div className="absolute inset-0 backface-hidden bg-white rounded-3xl border border-stone-200 shadow-sm p-8 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700">
                    {currentWord.deck?.title ?? 'Từ vựng'}
                  </span>
                  <span className="text-xs font-medium text-stone-400">
                    {currentWord.part_of_speech}
                  </span>
                </div>

                <div className="text-center space-y-3 my-auto">
                  <p className="font-korean text-5xl sm:text-6xl font-bold text-stone-900 tracking-tight">
                    {currentWord.hangul}
                  </p>
                  {currentWord.hanja && (
                    <p className="text-sm text-stone-400">Hán tự: {currentWord.hanja}</p>
                  )}
                  <div className="flex items-center justify-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakKorean(currentWord.hangul, 0.9);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-stone-100 hover:bg-indigo-50 hover:text-indigo-700 text-stone-700 text-xs font-semibold transition cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                      Nghe phát âm (A)
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakKorean(currentWord.hangul, 0.6);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 text-xs font-medium transition cursor-pointer"
                    >
                      0.6x Chậm
                    </button>
                  </div>
                </div>

                <div className="text-center text-xs text-stone-400 flex items-center justify-center gap-1.5">
                  <RotateCw className="w-3.5 h-3.5" />
                  Nhấn vào thẻ hoặc phím Space để xem nghĩa
                </div>
              </div>

              {/* Mặt sau: Nghĩa & Ví dụ */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 bg-gradient-to-br from-white to-indigo-50/40 rounded-3xl border border-indigo-200 shadow-sm p-8 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-korean text-2xl font-bold text-stone-900">
                      {currentWord.hangul}
                    </span>
                    {currentWord.romanization && (
                      <span className="ml-2 text-sm text-indigo-600 font-medium">
                        [{currentWord.romanization}]
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakKorean(currentWord.hangul, 0.9);
                    }}
                    className="p-2 rounded-xl bg-indigo-100 text-indigo-700 hover:bg-indigo-200 transition cursor-pointer"
                    aria-label="Phát âm từ"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="my-auto space-y-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                      Nghĩa tiếng Việt
                    </p>
                    <p className="text-2xl sm:text-3xl font-bold text-indigo-900 mt-1">
                      {currentWord.meaning_vi}
                    </p>
                  </div>

                  {currentWord.example_ko && (
                    <div className="rounded-2xl bg-white/90 border border-stone-200/80 p-4 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-korean text-base font-semibold text-stone-900">
                          {currentWord.example_ko}
                        </p>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            speakKorean(currentWord.example_ko, 0.9);
                          }}
                          className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-500 shrink-0 cursor-pointer"
                          title="Nghe câu ví dụ"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                      {currentWord.example_vi && (
                        <p className="text-sm text-stone-600">{currentWord.example_vi}</p>
                      )}
                    </div>
                  )}

                  {currentWord.notes && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200/70 rounded-xl px-3 py-2">
                      Ghi chú: {currentWord.notes}
                    </p>
                  )}
                </div>

                <div className="text-center text-xs text-stone-400">
                  Đánh giá mức độ ghi nhớ bên dưới (phím 1–4)
                </div>
              </div>
            </div>
          </div>

          {/* Nút đánh giá SRS */}
          {flipped ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {RATING_BUTTONS.map((btn) => (
                <button
                  key={btn.rating}
                  type="button"
                  disabled={saving}
                  onClick={() => void handleRate(btn.rating)}
                  className={`border rounded-2xl py-3 px-3 flex flex-col items-center transition cursor-pointer disabled:opacity-60 ${btn.className}`}
                >
                  <span className="font-bold text-sm">
                    {btn.label}{' '}
                    <span className="opacity-60 text-xs font-normal">({btn.shortcut})</span>
                  </span>
                  <span className="text-xs opacity-80 mt-0.5">
                    {previewNextIntervalLabel(currentWord.progress, btn.rating)}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setFlipped(true)}
              className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              Lật thẻ xem đáp án
            </button>
          )}
        </div>
      )}
    </div>
  );
}
