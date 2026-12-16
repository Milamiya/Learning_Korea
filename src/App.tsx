import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { CurriculumPackModal } from './components/CurriculumPackModal';
import { DashboardView } from './components/DashboardView';
import { FlashcardView } from './components/FlashcardView';
import { HanjaMindmapView } from './components/HanjaMindmapView';
import { LibraryView } from './components/LibraryView';
import { Navbar } from './components/Navbar';
import { QuizView } from './components/QuizView';
import { SupabaseSetupScreen } from './components/SupabaseSetupScreen';
import { AuthProvider, useAuth } from './context/AuthContext';
import type { HanjaRootMap } from './data/hanjaMindmaps';
import type { ParsedImportRow } from './lib/importParser';
import {
  bulkCreateWords,
  createDeck,
  createWord,
  deleteDeck,
  deleteWord,
  fetchWorkspaceData,
  recordWordReview,
  seedCurriculumPack,
  updateWord,
  type DeckInput,
  type WordInput,
} from './services/vocabService';
import type { AppView, Deck, ReviewRating, StudyLog, WordWithProgress } from './types/vocab';

function MainApp() {
  const { user, profile, loading: authLoading, isConfigured, refreshProfile } = useAuth();
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [studyDeckId, setStudyDeckId] = useState<string>('all');

  const [decks, setDecks] = useState<Deck[]>([]);
  const [words, setWords] = useState<WordWithProgress[]>([]);
  const [todayLog, setTodayLog] = useState<StudyLog | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [showPackModal, setShowPackModal] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    setErrorBanner(null);
    try {
      const data = await fetchWorkspaceData(user.id);
      setDecks(data.decks);
      setWords(data.words);
      setTodayLog(data.todayLog);
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? `${err.message}. Hãy đảm bảo bạn đã chạy file supabase/schema.sql trong Supabase SQL Editor.`
          : 'Không thể tải dữ liệu từ Supabase.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      void loadWorkspace();
    } else {
      setDecks([]);
      setWords([]);
      setTodayLog(null);
    }
  }, [user, loadWorkspace]);

  const dueCount = useMemo(() => {
    const now = Date.now();
    return words.filter(
      (w) => !w.progress || new Date(w.progress.next_review_at).getTime() <= now
    ).length;
  }, [words]);

  const handleImportPack = async (packId: string) => {
    if (!user) return;
    setErrorBanner(null);
    setStatusNotice(null);
    try {
      const result = await seedCurriculumPack(user.id, packId);
      await loadWorkspace();
      setStatusNotice(
        result.addedWords > 0
          ? `Đã nạp thêm ${result.addedDecks} bộ từ (${result.addedWords} từ mới) vào tài khoản của bạn.`
          : 'Các bộ từ trong gói này đã có sẵn trong tài khoản của bạn.'
      );
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Lỗi khi nạp gói từ vựng.');
    }
  };

  const handleBulkImportWords = async (options: {
    deckId: string | null;
    newDeckTitle: string;
    rows: ParsedImportRow[];
  }) => {
    if (!user) return;
    setErrorBanner(null);
    setStatusNotice(null);
    let targetDeckId = options.deckId;
    if (!targetDeckId) {
      const created = await createDeck(user.id, {
        title: options.newDeckTitle,
        title_ko: '',
        description: 'Bộ từ nhập từ file / bảng tính',
        level: 'Tự tạo',
        color: 'indigo',
      });
      targetDeckId = created.id;
    }
    const inserted = await bulkCreateWords(user.id, targetDeckId, options.rows);
    await loadWorkspace();
    setStatusNotice(`Đã nhập thành công ${inserted} từ vựng vào kho của bạn.`);
  };

  const handleSaveMindmapDeck = async (rootMap: HanjaRootMap) => {
    if (!user) return;
    setErrorBanner(null);
    setStatusNotice(null);
    const title = `Sơ đồ Hán-Hàn · ${rootMap.rootHangul} (${rootMap.hanViet})`;
    const createdDeck = await createDeck(user.id, {
      title,
      title_ko: `${rootMap.rootHangul} (${rootMap.rootHanja})`,
      description: rootMap.description,
      level: 'Hán-Hàn',
      color: rootMap.color,
    });
    const rows: ParsedImportRow[] = rootMap.compounds.map((c) => ({
      hangul: c.word,
      hanja: c.hanja,
      romanization: c.romanization,
      meaning_vi: c.meaningVi,
      part_of_speech: c.partOfSpeech,
      example_ko: c.exampleKo,
      example_vi: c.exampleVi,
      notes: `Hán-Việt: ${c.hanViet} (${
        c.position === 'prefix'
          ? `${rootMap.rootHangul} + ${c.partnerHangul}`
          : `${c.partnerHangul} + ${rootMap.rootHangul}`
      })`,
    }));
    const inserted = await bulkCreateWords(user.id, createdDeck.id, rows);
    await loadWorkspace();
    setStatusNotice(`Đã lưu bộ "${title}" (${inserted} từ) vào Supabase để ôn Flashcard.`);
  };

  const handleRateWord = async (word: WordWithProgress, rating: ReviewRating) => {
    if (!user) return;
    try {
      const updatedProgress = await recordWordReview(user.id, word, rating, profile);
      setWords((prev) =>
        prev.map((w) => (w.id === word.id ? { ...w, progress: updatedProgress } : w))
      );
      setTodayLog((prev) => ({
        id: prev?.id ?? 'today',
        user_id: user.id,
        studied_date: prev?.studied_date ?? '',
        words_reviewed: (prev?.words_reviewed ?? 0) + 1,
        correct_answers: (prev?.correct_answers ?? 0) + (rating === 'again' ? 0 : 1),
      }));
      await refreshProfile();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Không thể lưu tiến độ.');
    }
  };

  const handleCreateDeck = async (input: DeckInput) => {
    if (!user) return;
    await createDeck(user.id, input);
    await loadWorkspace();
  };

  const handleDeleteDeck = async (deckId: string) => {
    await deleteDeck(deckId);
    await loadWorkspace();
  };

  const handleCreateWord = async (input: WordInput) => {
    if (!user) return;
    await createWord(user.id, input);
    await loadWorkspace();
  };

  const handleUpdateWord = async (wordId: string, input: Partial<WordInput>) => {
    await updateWord(wordId, input);
    await loadWorkspace();
  };

  const handleDeleteWord = async (wordId: string) => {
    await deleteWord(wordId);
    await loadWorkspace();
  };

  if (!isConfigured) {
    return <SupabaseSetupScreen />;
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="flex items-center gap-2.5 text-stone-600 text-sm font-medium">
          <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
          Đang kiểm tra phiên đăng nhập...
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <Navbar
        activeView={activeView}
        onChangeView={(view) => {
          setStudyDeckId('all');
          setActiveView(view);
        }}
        dueCount={dueCount}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {errorBanner && (
          <div className="mb-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 text-sm flex items-center justify-between gap-3">
            <span>{errorBanner}</span>
            <button
              type="button"
              onClick={() => void loadWorkspace()}
              className="px-3 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-xs font-semibold shrink-0 cursor-pointer"
            >
              Thử lại
            </button>
          </div>
        )}

        {statusNotice && (
          <div className="mb-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 text-sm flex items-center justify-between gap-3">
            <span>{statusNotice}</span>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              className="px-3 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-xs font-semibold shrink-0 cursor-pointer"
            >
              Đóng
            </button>
          </div>
        )}

        {loadingData && words.length === 0 && decks.length === 0 ? (
          <div className="py-20 flex items-center justify-center text-stone-500 text-sm gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
            Đang tải dữ liệu học tập...
          </div>
        ) : (
          <>
            {activeView === 'dashboard' && (
              <DashboardView
                decks={decks}
                words={words}
                todayLog={todayLog}
                onOpenPackModal={() => setShowPackModal(true)}
                onStartFlashcards={(deckId) => {
                  setStudyDeckId(deckId ?? 'all');
                  setActiveView('flashcards');
                }}
                onStartQuiz={(deckId) => {
                  setStudyDeckId(deckId ?? 'all');
                  setActiveView('quiz');
                }}
                onNavigate={setActiveView}
              />
            )}

            {activeView === 'flashcards' && (
              <FlashcardView
                decks={decks}
                words={words}
                initialDeckId={studyDeckId}
                onRateWord={handleRateWord}
              />
            )}

            {activeView === 'quiz' && (
              <QuizView
                decks={decks}
                words={words}
                initialDeckId={studyDeckId}
                onRateWord={handleRateWord}
              />
            )}

            {activeView === 'hanja-map' && (
              <HanjaMindmapView decks={decks} onSaveMindmapDeck={handleSaveMindmapDeck} />
            )}

            {activeView === 'library' && (
              <LibraryView
                decks={decks}
                words={words}
                onOpenPackModal={() => setShowPackModal(true)}
                onBulkImportWords={handleBulkImportWords}
                onCreateDeck={handleCreateDeck}
                onDeleteDeck={handleDeleteDeck}
                onCreateWord={handleCreateWord}
                onUpdateWord={handleUpdateWord}
                onDeleteWord={handleDeleteWord}
              />
            )}
          </>
        )}
      </main>

      {showPackModal && (
        <CurriculumPackModal
          decks={decks}
          onClose={() => setShowPackModal(false)}
          onImportPack={handleImportPack}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
