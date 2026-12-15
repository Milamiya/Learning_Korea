import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Headphones,
  Keyboard,
  RefreshCw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { speakKorean } from '../lib/tts';
import type { Deck, ReviewRating, WordWithProgress } from '../types/vocab';

interface QuizViewProps {
  decks: Deck[];
  words: WordWithProgress[];
  initialDeckId?: string;
  onRateWord: (word: WordWithProgress, rating: ReviewRating) => Promise<void>;
}

type QuizMode = 'meaning' | 'listening' | 'typing';

interface QuestionItem {
  target: WordWithProgress;
  choices: WordWithProgress[];
}

function buildQuestions(pool: WordWithProgress[], limit = 10): QuestionItem[] {
  const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, limit);
  return shuffled.map((target) => {
    const distractors = [...pool]
      .filter((w) => w.id !== target.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    const choices = [target, ...distractors].sort(() => Math.random() - 0.5);
    return { target, choices };
  });
}

export function QuizView({
  decks,
  words,
  initialDeckId = 'all',
  onRateWord,
}: QuizViewProps) {
  const [selectedDeckId, setSelectedDeckId] = useState(initialDeckId);
  const [mode, setMode] = useState<QuizMode>('meaning');
  const [roundSeed, setRoundSeed] = useState(0);
  const [index, setIndex] = useState(0);
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [typedResult, setTypedResult] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    setSelectedDeckId(initialDeckId);
  }, [initialDeckId]);

  const pool = useMemo(
    () =>
      words.filter((w) => selectedDeckId === 'all' || w.deck_id === selectedDeckId),
    [words, selectedDeckId]
  );

  const questions = useMemo(() => {
    if (pool.length < 2) return [];
    return buildQuestions(pool, Math.min(10, pool.length));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDeckId, mode, roundSeed, pool.length]);

  useEffect(() => {
    setIndex(0);
    setSelectedChoiceId(null);
    setTypedAnswer('');
    setTypedResult('idle');
    setScore(0);
    setFinished(false);
  }, [selectedDeckId, mode, roundSeed]);

  const currentQuestion = questions[index];

  // Tự động đọc tiếng Hàn khi chuyển sang câu mới ở chế độ Nghe
  useEffect(() => {
    if (mode === 'listening' && currentQuestion && !finished) {
      speakKorean(currentQuestion.target.hangul, 0.85);
    }
  }, [mode, index, currentQuestion, finished]);

  const handleSelectChoice = async (choice: WordWithProgress) => {
    if (!currentQuestion || selectedChoiceId) return;
    setSelectedChoiceId(choice.id);
    const isCorrect = choice.id === currentQuestion.target.id;
    if (isCorrect) setScore((s) => s + 1);
    await onRateWord(currentQuestion.target, isCorrect ? 'good' : 'again');
  };

  const handleCheckTyping = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentQuestion || typedResult !== 'idle') return;
    const normalizedInput = typedAnswer.trim().replace(/\s+/g, ' ');
    const normalizedTarget = currentQuestion.target.hangul.trim().replace(/\s+/g, ' ');
    const isCorrect = normalizedInput === normalizedTarget;
    setTypedResult(isCorrect ? 'correct' : 'wrong');
    if (isCorrect) setScore((s) => s + 1);
    speakKorean(currentQuestion.target.hangul);
    await onRateWord(currentQuestion.target, isCorrect ? 'good' : 'again');
  };

  const handleNext = () => {
    if (index + 1 >= questions.length) {
      setFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    setSelectedChoiceId(null);
    setTypedAnswer('');
    setTypedResult('idle');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Thanh chọn chế độ & bộ từ */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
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

        <div className="flex flex-wrap gap-1 bg-stone-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setMode('meaning')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              mode === 'meaning' ? 'bg-white text-indigo-700 shadow-sm' : 'text-stone-600'
            }`}
          >
            Trắc nghiệm nghĩa
          </button>
          <button
            type="button"
            onClick={() => setMode('listening')}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              mode === 'listening' ? 'bg-white text-indigo-700 shadow-sm' : 'text-stone-600'
            }`}
          >
            <Headphones className="w-3.5 h-3.5" />
            Nghe &amp; Chọn
          </button>
          <button
            type="button"
            onClick={() => setMode('typing')}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              mode === 'typing' ? 'bg-white text-indigo-700 shadow-sm' : 'text-stone-600'
            }`}
          >
            <Keyboard className="w-3.5 h-3.5" />
            Gõ Hangul
          </button>
        </div>
      </div>

      {pool.length < 2 ? (
        <div className="bg-white rounded-3xl border border-stone-200 p-10 text-center">
          <p className="font-bold text-stone-900">Cần ít nhất 2 từ vựng để bắt đầu Quiz</p>
          <p className="text-sm text-stone-500 mt-1">
            Hãy chọn bộ từ khác hoặc thêm từ mới trong Kho từ vựng.
          </p>
        </div>
      ) : finished ? (
        <div className="bg-white rounded-3xl border border-stone-200 p-10 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto font-bold text-2xl">
            {score}/{questions.length}
          </div>
          <h2 className="text-2xl font-bold text-stone-900">Hoàn thành bài kiểm tra!</h2>
          <p className="text-sm text-stone-600">
            Bạn trả lời đúng <strong>{score}</strong> trên <strong>{questions.length}</strong> câu (
            {Math.round((score / questions.length) * 100)}%). Kết quả đã được cập nhật vào lịch ôn
            tập SRS.
          </p>
          <button
            type="button"
            onClick={() => setRoundSeed((s) => s + 1)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Làm lượt Quiz mới
          </button>
        </div>
      ) : (
        currentQuestion && (
          <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between text-xs font-semibold text-stone-500">
              <span>
                Câu {index + 1} / {questions.length}
              </span>
              <span className="text-emerald-600">Đúng: {score}</span>
            </div>

            <div className="h-1.5 rounded-full bg-stone-100 overflow-hidden">
              <div
                className="h-full bg-indigo-600 transition-all"
                style={{ width: `${((index + 1) / questions.length) * 100}%` }}
              />
            </div>

            {/* Câu hỏi */}
            <div className="text-center py-4 space-y-3">
              {mode === 'meaning' && (
                <>
                  <p className="text-xs uppercase tracking-wider text-stone-400 font-semibold">
                    Chọn nghĩa tiếng Việt đúng
                  </p>
                  <p className="font-korean text-4xl sm:text-5xl font-bold text-stone-900">
                    {currentQuestion.target.hangul}
                  </p>
                  <button
                    type="button"
                    onClick={() => speakKorean(currentQuestion.target.hangul)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-100 hover:bg-indigo-50 text-xs font-semibold text-stone-700 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                    Nghe phát âm
                  </button>
                </>
              )}

              {mode === 'listening' && (
                <>
                  <p className="text-xs uppercase tracking-wider text-stone-400 font-semibold">
                    Nghe và chọn từ tiếng Hàn đúng
                  </p>
                  <button
                    type="button"
                    onClick={() => speakKorean(currentQuestion.target.hangul, 0.85)}
                    className="mx-auto w-20 h-20 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shadow-lg shadow-indigo-200 transition cursor-pointer"
                    aria-label="Phát lại âm thanh"
                  >
                    <Volume2 className="w-9 h-9" />
                  </button>
                  <p className="text-xs text-stone-500">
                    Gợi ý nghĩa: <strong>{currentQuestion.target.meaning_vi}</strong>
                  </p>
                </>
              )}

              {mode === 'typing' && (
                <>
                  <p className="text-xs uppercase tracking-wider text-stone-400 font-semibold">
                    Gõ lại từ tiếng Hàn (Hangul)
                  </p>
                  <p className="text-2xl sm:text-3xl font-bold text-stone-900">
                    {currentQuestion.target.meaning_vi}
                  </p>
                  {currentQuestion.target.romanization && (
                    <p className="text-xs text-stone-400">
                      Phiên âm gợi ý: [{currentQuestion.target.romanization}]
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Vùng trả lời */}
            {mode !== 'typing' ? (
              <div className="grid sm:grid-cols-2 gap-3">
                {currentQuestion.choices.map((choice) => {
                  const isSelected = selectedChoiceId === choice.id;
                  const isTarget = choice.id === currentQuestion.target.id;
                  let style =
                    'border-stone-200 hover:border-indigo-300 hover:bg-indigo-50/40 text-stone-800';
                  if (selectedChoiceId) {
                    if (isTarget) {
                      style = 'border-emerald-500 bg-emerald-50 text-emerald-900';
                    } else if (isSelected) {
                      style = 'border-rose-400 bg-rose-50 text-rose-900';
                    } else {
                      style = 'border-stone-200 opacity-50 text-stone-500';
                    }
                  }

                  return (
                    <button
                      key={choice.id}
                      type="button"
                      disabled={Boolean(selectedChoiceId)}
                      onClick={() => void handleSelectChoice(choice)}
                      className={`p-4 rounded-2xl border text-left transition flex items-center justify-between gap-2 cursor-pointer ${style}`}
                    >
                      <span
                        className={
                          mode === 'listening'
                            ? 'font-korean text-xl font-bold'
                            : 'text-sm font-semibold'
                        }
                      >
                        {mode === 'listening' ? choice.hangul : choice.meaning_vi}
                      </span>
                      {selectedChoiceId && isTarget && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      )}
                      {selectedChoiceId && isSelected && !isTarget && (
                        <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <form onSubmit={(e) => void handleCheckTyping(e)} className="space-y-3">
                <input
                  type="text"
                  value={typedAnswer}
                  disabled={typedResult !== 'idle'}
                  onChange={(e) => setTypedAnswer(e.target.value)}
                  placeholder="Nhập chữ Hangul (ví dụ: 안녕하세요)"
                  className="w-full text-center font-korean text-2xl rounded-2xl border border-stone-300 px-4 py-3.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  autoFocus
                />
                {typedResult === 'idle' ? (
                  <button
                    type="submit"
                    disabled={!typedAnswer.trim()}
                    className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold text-sm cursor-pointer"
                  >
                    Kiểm tra đáp án
                  </button>
                ) : (
                  <div
                    className={`rounded-2xl p-4 text-sm flex items-center justify-between ${
                      typedResult === 'correct'
                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border border-rose-200 text-rose-900'
                    }`}
                  >
                    <div>
                      <p className="font-bold">
                        {typedResult === 'correct' ? 'Chính xác!' : 'Chưa đúng rồi'}
                      </p>
                      <p className="mt-0.5">
                        Đáp án: <strong className="font-korean text-base">{currentQuestion.target.hangul}</strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakKorean(currentQuestion.target.hangul)}
                      className="p-2 rounded-xl bg-white/80 hover:bg-white text-stone-700 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </form>
            )}

            {(selectedChoiceId || typedResult !== 'idle') && (
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-6 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold cursor-pointer"
                >
                  {index + 1 >= questions.length ? 'Xem kết quả' : 'Câu tiếp theo'}
                </button>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}
