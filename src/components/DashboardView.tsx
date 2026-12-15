import { useState } from 'react';
import {
  Award,
  BookMarked,
  Clock,
  Flame,
  GraduationCap,
  Layers,
  Play,
  Sparkles,
  Target,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppView, Deck, DeckColor, StudyLog, WordWithProgress } from '../types/vocab';

interface DashboardViewProps {
  decks: Deck[];
  words: WordWithProgress[];
  todayLog: StudyLog | null;
  seeding: boolean;
  onSeedStarter: () => Promise<void>;
  onStartFlashcards: (deckId?: string) => void;
  onStartQuiz: (deckId?: string) => void;
  onNavigate: (view: AppView) => void;
}

const DECK_ACCENT: Record<DeckColor, string> = {
  indigo: 'from-indigo-500 to-indigo-600',
  rose: 'from-rose-500 to-rose-600',
  emerald: 'from-emerald-500 to-emerald-600',
  amber: 'from-amber-500 to-orange-500',
  sky: 'from-sky-500 to-cyan-600',
};

export function DashboardView({
  decks,
  words,
  todayLog,
  seeding,
  onSeedStarter,
  onStartFlashcards,
  onStartQuiz,
  onNavigate,
}: DashboardViewProps) {
  const { profile, updateProfile } = useAuth();
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(profile?.daily_goal ?? 15));

  const now = Date.now();
  const dueWords = words.filter(
    (w) => !w.progress || new Date(w.progress.next_review_at).getTime() <= now
  );
  const masteredWords = words.filter((w) => w.progress?.status === 'mastered');
  const learningWords = words.filter((w) => w.progress?.status === 'learning');

  const dailyGoal = profile?.daily_goal ?? 15;
  const reviewedToday = todayLog?.words_reviewed ?? 0;
  const goalPct = Math.min(100, Math.round((reviewedToday / Math.max(1, dailyGoal)) * 100));

  const handleSaveGoal = async () => {
    const parsed = Math.max(1, Math.min(200, Number.parseInt(goalDraft, 10) || 15));
    await updateProfile({ daily_goal: parsed });
    setGoalDraft(String(parsed));
    setEditingGoal(false);
  };

  return (
    <div className="space-y-6">
      {/* Banner chào mừng + CTA ôn tập */}
      <section className="rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-900 text-white p-6 sm:p-8 shadow-lg shadow-indigo-900/10">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-indigo-200 text-xs font-semibold uppercase tracking-wider">
              Xin chào, {profile?.display_name ?? 'bạn'} ·{' '}
              <span className="font-korean">오늘도 화이팅!</span>
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {dueWords.length > 0
                ? `Bạn có ${dueWords.length} từ cần ôn tập hôm nay`
                : words.length > 0
                  ? 'Tuyệt vời! Bạn đã hoàn thành hết từ đến hạn hôm nay'
                  : 'Bắt đầu xây dựng kho từ vựng tiếng Hàn của bạn'}
            </h1>
            <p className="text-indigo-100/85 text-sm">
              Hệ thống sử dụng thuật toán SRS giúp bạn ghi nhớ mặt chữ Hangul, phát âm và ngữ cảnh
              nhanh hơn gấp nhiều lần.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            {words.length > 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => onStartFlashcards()}
                  className="inline-flex items-center gap-2 rounded-xl bg-white text-indigo-800 hover:bg-indigo-50 font-semibold px-5 py-3 text-sm shadow-sm transition cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Ôn Flashcard ngay
                </button>
                <button
                  type="button"
                  onClick={() => onStartQuiz()}
                  className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold px-5 py-3 text-sm transition cursor-pointer"
                >
                  <GraduationCap className="w-4 h-4" />
                  Làm bài Quiz
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={seeding}
                onClick={() => void onSeedStarter()}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-900 font-bold px-5 py-3 text-sm shadow-sm transition cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                {seeding ? 'Đang nạp dữ liệu...' : 'Nạp ngay 40 từ vựng mẫu TOPIK I'}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Thống kê tổng quan */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-stone-200 p-5">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>CẦN ÔN HÔM NAY</span>
            <Clock className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-3xl font-bold text-stone-900 mt-2">{dueWords.length}</p>
          <p className="text-xs text-stone-500 mt-1">Từ mới &amp; từ đến hạn</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>ĐÃ THUỘC LÒNG</span>
            <Award className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-bold text-stone-900 mt-2">{masteredWords.length}</p>
          <p className="text-xs text-stone-500 mt-1">
            Trên tổng {words.length} từ ({learningWords.length} đang học)
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>CHUỖI NGÀY HỌC</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-3xl font-bold text-stone-900 mt-2">{profile?.streak_count ?? 0}</p>
          <p className="text-xs text-stone-500 mt-1">Ngày học liên tiếp</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>MỤC TIÊU HÔM NAY</span>
            <Target className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="flex items-baseline justify-between mt-2">
            <p className="text-3xl font-bold text-stone-900">
              {reviewedToday}
              <span className="text-base font-medium text-stone-400">/{dailyGoal}</span>
            </p>
            {!editingGoal ? (
              <button
                type="button"
                onClick={() => {
                  setGoalDraft(String(dailyGoal));
                  setEditingGoal(true);
                }}
                className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
              >
                Đổi mục tiêu
              </button>
            ) : (
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={goalDraft}
                  onChange={(e) => setGoalDraft(e.target.value)}
                  className="w-14 border border-stone-300 rounded-lg px-2 py-0.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => void handleSaveGoal()}
                  className="text-xs bg-indigo-600 text-white px-2 py-0.5 rounded-lg cursor-pointer"
                >
                  Lưu
                </button>
              </div>
            )}
          </div>
          <div className="mt-2.5 h-2 rounded-full bg-stone-100 overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full transition-all duration-300"
              style={{ width: `${goalPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Danh sách bộ từ vựng */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
              <BookMarked className="w-5 h-5 text-indigo-600" />
              Bộ từ vựng của bạn ({decks.length})
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Chọn một chủ đề để học flashcard hoặc kiểm tra nhanh.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={seeding}
              onClick={() => void onSeedStarter()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-700 transition cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              {seeding ? 'Đang nạp...' : 'Nạp bộ từ mẫu TOPIK'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-xs font-semibold text-white transition cursor-pointer"
            >
              Quản lý từ vựng
            </button>
          </div>
        </div>

        {decks.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-stone-300 p-10 text-center">
            <Layers className="w-10 h-10 text-stone-400 mx-auto mb-3" />
            <h3 className="font-bold text-stone-900">Chưa có bộ từ vựng nào</h3>
            <p className="text-sm text-stone-500 mt-1 max-w-md mx-auto">
              Nhấn nút <strong>Nạp bộ từ mẫu TOPIK</strong> ở trên để có ngay 4 chủ đề và 40 từ
              vựng tiếng Hàn thiết yếu, hoặc vào <strong>Kho từ vựng</strong> để tự tạo bộ từ riêng.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {decks.map((deck) => {
              const deckWords = words.filter((w) => w.deck_id === deck.id);
              const deckMastered = deckWords.filter((w) => w.progress?.status === 'mastered').length;
              const deckDue = deckWords.filter(
                (w) => !w.progress || new Date(w.progress.next_review_at).getTime() <= now
              ).length;
              const pct =
                deckWords.length > 0 ? Math.round((deckMastered / deckWords.length) * 100) : 0;

              return (
                <div
                  key={deck.id}
                  className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col justify-between hover:shadow-md transition"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 mb-2">
                          {deck.level}
                        </span>
                        <h3 className="font-bold text-stone-900 text-base">{deck.title}</h3>
                        {deck.title_ko && (
                          <p className="text-xs text-indigo-600 font-korean font-medium">
                            {deck.title_ko}
                          </p>
                        )}
                      </div>
                      <div
                        className={`w-3 h-10 rounded-full bg-gradient-to-b ${
                          DECK_ACCENT[deck.color] ?? DECK_ACCENT.indigo
                        }`}
                      />
                    </div>

                    {deck.description && (
                      <p className="text-xs text-stone-500 mt-2 line-clamp-2">{deck.description}</p>
                    )}

                    <div className="mt-4">
                      <div className="flex justify-between text-xs text-stone-500 mb-1">
                        <span>
                          {deckMastered}/{deckWords.length} từ đã thuộc
                        </span>
                        <span className="font-semibold text-rose-600">{deckDue} cần ôn</span>
                      </div>
                      <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-stone-100 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={deckWords.length === 0}
                      onClick={() => onStartFlashcards(deck.id)}
                      className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
                    >
                      Học Flashcard
                    </button>
                    <button
                      type="button"
                      disabled={deckWords.length < 2}
                      onClick={() => onStartQuiz(deck.id)}
                      className="py-2 px-3 rounded-xl border border-stone-200 hover:bg-stone-50 disabled:opacity-50 text-stone-700 text-xs font-semibold transition cursor-pointer"
                    >
                      Quiz
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
