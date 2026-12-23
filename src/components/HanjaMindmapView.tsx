import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  CheckCircle2,
  GitFork,
  Link2,
  Puzzle,
  Search,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  HANJA_ROOT_MAPS,
  type HanjaCompoundNode,
  type HanjaRootMap,
} from '../data/hanjaMindmaps';
import { speakKorean } from '../lib/tts';
import type { Deck } from '../types/vocab';

interface HanjaMindmapViewProps {
  decks: Deck[];
  onSaveMindmapDeck: (rootMap: HanjaRootMap) => Promise<void>;
}

const COLOR_STYLES: Record<
  HanjaRootMap['color'],
  { badge: string; centerBg: string; border: string; activeNode: string }
> = {
  indigo: {
    badge: 'bg-indigo-100 text-indigo-800',
    centerBg: 'from-indigo-600 to-indigo-800',
    border: 'border-indigo-300',
    activeNode: 'border-indigo-600 bg-indigo-50/80 ring-2 ring-indigo-200',
  },
  rose: {
    badge: 'bg-rose-100 text-rose-800',
    centerBg: 'from-rose-600 to-rose-800',
    border: 'border-rose-300',
    activeNode: 'border-rose-600 bg-rose-50/80 ring-2 ring-rose-200',
  },
  emerald: {
    badge: 'bg-emerald-100 text-emerald-800',
    centerBg: 'from-emerald-600 to-emerald-800',
    border: 'border-emerald-300',
    activeNode: 'border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-200',
  },
  amber: {
    badge: 'bg-amber-100 text-amber-800',
    centerBg: 'from-amber-500 to-orange-600',
    border: 'border-amber-300',
    activeNode: 'border-amber-600 bg-amber-50/80 ring-2 ring-amber-200',
  },
  sky: {
    badge: 'bg-sky-100 text-sky-800',
    centerBg: 'from-sky-600 to-cyan-700',
    border: 'border-sky-300',
    activeNode: 'border-sky-600 bg-sky-50/80 ring-2 ring-sky-200',
  },
};

export function HanjaMindmapView({ decks, onSaveMindmapDeck }: HanjaMindmapViewProps) {
  const [selectedRootId, setSelectedRootId] = useState<string>(HANJA_ROOT_MAPS[0].id);
  const [rootSearch, setRootSearch] = useState('');
  const [selectedNode, setSelectedNode] = useState<HanjaCompoundNode>(
    HANJA_ROOT_MAPS[0].compounds[0]
  );
  const [savingDeck, setSavingDeck] = useState(false);

  // Mini-game ghép từ Hán-Hàn
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [pickedWord, setPickedWord] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizAnswered, setQuizAnswered] = useState(0);

  const filteredRoots = useMemo(() => {
    const q = rootSearch.trim().toLowerCase();
    if (!q) return HANJA_ROOT_MAPS;
    return HANJA_ROOT_MAPS.filter(
      (r) =>
        r.rootHangul.toLowerCase().includes(q) ||
        r.hanViet.toLowerCase().includes(q) ||
        r.rootMeaning.toLowerCase().includes(q) ||
        r.compounds.some(
          (c) => c.word.toLowerCase().includes(q) || c.meaningVi.toLowerCase().includes(q)
        )
    );
  }, [rootSearch]);

  const rootMap = useMemo(
    () => HANJA_ROOT_MAPS.find((r) => r.id === selectedRootId) ?? HANJA_ROOT_MAPS[0],
    [selectedRootId]
  );

  const linkedPartnerRoot = useMemo(
    () =>
      HANJA_ROOT_MAPS.find(
        (r) =>
          r.id !== rootMap.id &&
          r.rootHangul === selectedNode.partnerHangul &&
          r.rootHanja === selectedNode.partnerHanja
      ) ?? null,
    [rootMap.id, selectedNode]
  );

  const styles = COLOR_STYLES[rootMap.color];

  const prefixNodes = useMemo(
    () => rootMap.compounds.filter((c) => c.position === 'prefix'),
    [rootMap]
  );
  const suffixNodes = useMemo(
    () => rootMap.compounds.filter((c) => c.position === 'suffix'),
    [rootMap]
  );

  useEffect(() => {
    setSelectedNode(rootMap.compounds[0]);
    setQuizIndex(0);
    setPickedWord(null);
    setQuizScore(0);
    setQuizAnswered(0);
  }, [rootMap]);

  const deckTitleForRoot = `Sơ đồ Hán-Hàn · ${rootMap.rootHangul} (${rootMap.hanViet})`;
  const alreadySaved = decks.some(
    (d) => d.title.trim().toLowerCase() === deckTitleForRoot.toLowerCase()
  );

  const handleSaveDeck = async () => {
    if (savingDeck || alreadySaved) return;
    setSavingDeck(true);
    try {
      await onSaveMindmapDeck(rootMap);
    } finally {
      setSavingDeck(false);
    }
  };

  // Tạo câu hỏi ghép từ cho mini-game
  const quizTarget = rootMap.compounds[quizIndex % rootMap.compounds.length];
  const quizChoices = useMemo(() => {
    const others = rootMap.compounds
      .filter((c) => c.word !== quizTarget.word)
      .slice(0, 3);
    return [quizTarget, ...others].sort((a, b) => a.word.localeCompare(b.word));
  }, [rootMap, quizTarget]);

  const handleSelectNode = (node: HanjaCompoundNode) => {
    setSelectedNode(node);
    speakKorean(node.word, 0.9);
  };

  return (
    <div className="space-y-6">
      {/* Tiêu đề & chọn chữ gốc */}
      <div className="bg-white rounded-3xl border border-stone-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-stone-900 flex items-center gap-2">
              <GitFork className="w-5 h-5 text-indigo-600" />
              Sơ đồ từ vựng Hán-Hàn (Ghép từ theo gốc)
            </h1>
            <p className="text-xs sm:text-sm text-stone-500 mt-1">
              Chọn 1 chữ gốc Hán-Hàn để xem cách nó ghép với các âm khác tạo thành hàng loạt từ
              mới. Bấm vào từng nhánh để nghe phát âm và xem công thức ghép.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setQuizOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                quizOpen
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-white border-stone-200 hover:bg-stone-50 text-stone-700'
              }`}
            >
              <Puzzle className="w-4 h-4 text-amber-500" />
              {quizOpen ? 'Đóng ghép thử' : 'Thử tài ghép Hán-Hàn'}
            </button>

            {alreadySaved ? (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                Đã lưu vào Flashcard
              </span>
            ) : (
              <button
                type="button"
                disabled={savingDeck}
                onClick={() => void handleSaveDeck()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold transition cursor-pointer"
              >
                <BookmarkPlus className="w-4 h-4" />
                {savingDeck
                  ? 'Đang lưu...'
                  : `Lưu ${rootMap.compounds.length} từ vào Flashcard`}
              </button>
            )}
          </div>
        </div>

        {/* Tìm kiếm & Thanh chọn gốc Hán-Hàn */}
        <div className="space-y-3 pt-1">
          <div className="relative max-w-sm">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={rootSearch}
              onChange={(e) => setRootSearch(e.target.value)}
              placeholder="Tìm gốc (학, HỌC...) hoặc nghĩa từ..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {filteredRoots.map((item) => {
              const active = item.id === rootMap.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedRootId(item.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl border text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                      : 'bg-stone-50 hover:bg-stone-100 text-stone-700 border-stone-200'
                  }`}
                >
                  <span className="font-korean text-base font-bold">{item.rootHangul}</span>
                  <span>
                    {item.rootHanja} · {item.hanViet}
                  </span>
                </button>
              );
            })}
            {filteredRoots.length === 0 && (
              <span className="text-xs text-stone-400">Không tìm thấy gốc Hán-Hàn phù hợp.</span>
            )}
          </div>
        </div>
      </div>

      {/* Mini-game Thử tài ghép Hán-Hàn */}
      {quizOpen && (
        <div className="bg-gradient-to-br from-amber-50 to-orange-50/60 rounded-3xl border border-amber-200 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                Thử tài ghép với gốc {rootMap.rootHangul} ({rootMap.hanViet})
              </span>
            </div>
            <span className="text-xs text-amber-700 font-medium">
              Đúng {quizScore}/{quizAnswered} · Câu {(quizIndex % rootMap.compounds.length) + 1}/
              {rootMap.compounds.length}
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-amber-200/80 p-4 sm:p-5 space-y-3">
            <p className="text-sm text-stone-600">
              Muốn nói <strong className="text-stone-900 text-base">"{quizTarget.meaningVi}"</strong>{' '}
              (âm Hán-Việt: <span className="font-semibold text-indigo-700">{quizTarget.hanViet}</span>), ta
              ghép gốc <span className="font-korean font-bold">{rootMap.rootHangul}</span> với{' '}
              <span className="font-korean font-bold">{quizTarget.partnerHangul}</span> ({quizTarget.partnerHanViet}) thành từ nào?
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {quizChoices.map((choice) => {
                const isPicked = pickedWord === choice.word;
                const isRight = choice.word === quizTarget.word;
                let cls = 'border-stone-200 bg-white hover:border-indigo-300 text-stone-800';
                if (pickedWord) {
                  if (isRight) cls = 'border-emerald-500 bg-emerald-50 text-emerald-900';
                  else if (isPicked) cls = 'border-rose-400 bg-rose-50 text-rose-900';
                  else cls = 'border-stone-200 opacity-50';
                }
                return (
                  <button
                    key={choice.word}
                    type="button"
                    disabled={Boolean(pickedWord)}
                    onClick={() => {
                      setPickedWord(choice.word);
                      setQuizAnswered((n) => n + 1);
                      if (choice.word === quizTarget.word) {
                        setQuizScore((s) => s + 1);
                      }
                      speakKorean(choice.word);
                    }}
                    className={`rounded-xl border p-3 text-center transition cursor-pointer ${cls}`}
                  >
                    <p className="font-korean text-xl font-bold">{choice.word}</p>
                    <p className="text-[11px] text-stone-500 mt-0.5">{choice.hanja}</p>
                  </button>
                );
              })}
            </div>

            {pickedWord && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <span className="text-stone-700">
                  Giải thích: <strong className="font-korean">{quizTarget.word}</strong> ={' '}
                  {quizTarget.position === 'prefix'
                    ? `${rootMap.rootHangul} (${rootMap.hanViet}) + ${quizTarget.partnerHangul} (${quizTarget.partnerHanViet})`
                    : `${quizTarget.partnerHangul} (${quizTarget.partnerHanViet}) + ${rootMap.rootHangul} (${rootMap.hanViet})`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setQuizIndex((i) => i + 1);
                    setPickedWord(null);
                  }}
                  className="px-4 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-semibold cursor-pointer"
                >
                  Câu tiếp theo
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SƠ ĐỒ TƯ DUY TRỰC QUAN: Trái (Hậu tố) <-> Giữa (Chữ gốc) <-> Phải (Tiền tố) */}
      <div className="bg-white rounded-3xl border border-stone-200 p-5 sm:p-8">
        <div className="grid lg:grid-cols-[1fr_230px_1fr] gap-6 items-center">
          {/* Nhánh trái: Âm khác + Gốc (? + gốc) */}
          <div className="space-y-2.5 order-2 lg:order-1">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-400 lg:text-right mb-2">
              Gốc đứng sau (? + {rootMap.rootHangul})
            </p>
            {suffixNodes.map((node) => {
              const active = selectedNode.word === node.word;
              return (
                <div key={node.word} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectNode(node)}
                    className={`flex-1 rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                      active
                        ? styles.activeNode
                        : 'border-stone-200 hover:border-stone-300 bg-stone-50/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-baseline gap-2">
                        <span className="font-korean text-lg font-bold text-stone-900">
                          <span className="text-indigo-700">{node.partnerHangul}</span>
                          <span>{rootMap.rootHangul}</span>
                        </span>
                        <span className="text-[11px] text-stone-400">{node.hanja}</span>
                      </div>
                      <span className="text-[11px] font-semibold text-stone-500">
                        {node.partnerHanViet} + {rootMap.hanViet}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-stone-700 mt-1">{node.meaningVi}</p>
                  </button>
                  {/* Đường nối trên desktop */}
                  <div className="hidden lg:flex items-center shrink-0">
                    <div className={`w-6 h-0.5 ${active ? 'bg-indigo-500' : 'bg-stone-200'}`} />
                    <div
                      className={`w-2 h-2 rounded-full ${active ? 'bg-indigo-500' : 'bg-stone-300'}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Nút gốc ở trung tâm */}
          <div className="order-1 lg:order-2 flex flex-col items-center">
            <div
              className={`w-full max-w-[230px] rounded-3xl bg-gradient-to-br ${styles.centerBg} text-white p-6 text-center shadow-lg`}
            >
              <span className="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/20 mb-2">
                GỐC HÁN-HÀN
              </span>
              <p className="font-korean text-6xl font-extrabold leading-none">
                {rootMap.rootHangul}
              </p>
              <p className="mt-2 text-lg font-bold tracking-wide">
                {rootMap.rootHanja} · {rootMap.hanViet}
              </p>
              <p className="text-xs text-white/85 mt-1.5 leading-relaxed">{rootMap.rootMeaning}</p>

              <button
                type="button"
                onClick={() => speakKorean(rootMap.rootHangul, 0.85)}
                className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 hover:bg-white/30 text-xs font-semibold transition cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Nghe âm gốc
              </button>
            </div>
          </div>

          {/* Nhánh phải: Gốc + Âm khác (gốc + ?) */}
          <div className="space-y-2.5 order-3">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">
              Gốc đứng trước ({rootMap.rootHangul} + ?)
            </p>
            {prefixNodes.map((node) => {
              const active = selectedNode.word === node.word;
              return (
                <div key={node.word} className="flex items-center gap-2">
                  {/* Đường nối trên desktop */}
                  <div className="hidden lg:flex items-center shrink-0">
                    <div
                      className={`w-2 h-2 rounded-full ${active ? 'bg-indigo-500' : 'bg-stone-300'}`}
                    />
                    <div className={`w-6 h-0.5 ${active ? 'bg-indigo-500' : 'bg-stone-200'}`} />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectNode(node)}
                    className={`flex-1 rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                      active
                        ? styles.activeNode
                        : 'border-stone-200 hover:border-stone-300 bg-stone-50/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-baseline gap-2">
                        <span className="font-korean text-lg font-bold text-stone-900">
                          <span>{rootMap.rootHangul}</span>
                          <span className="text-indigo-700">{node.partnerHangul}</span>
                        </span>
                        <span className="text-[11px] text-stone-400">{node.hanja}</span>
                      </div>
                      <span className="text-[11px] font-semibold text-stone-500">
                        {rootMap.hanViet} + {node.partnerHanViet}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-stone-700 mt-1">{node.meaningVi}</p>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Chi tiết công thức ghép của từ đang chọn */}
      <div className="bg-white rounded-3xl border border-stone-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${styles.badge}`}>
              Phân tích cấu tạo từ
            </span>
            <span className="text-xs text-stone-500">{selectedNode.partOfSpeech}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {linkedPartnerRoot && (
              <button
                type="button"
                onClick={() => setSelectedRootId(linkedPartnerRoot.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-semibold cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" />
                Nhảy sang sơ đồ {linkedPartnerRoot.rootHangul} ({linkedPartnerRoot.hanViet})
              </button>
            )}
            <button
              type="button"
              onClick={() => speakKorean(selectedNode.word, 0.9)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              Nghe từ "{selectedNode.word}"
            </button>
          </div>
        </div>

        {/* Công thức từng mảnh ghép */}
        <div className="flex flex-wrap items-center gap-3 bg-stone-50 rounded-2xl border border-stone-200/80 p-4">
          {selectedNode.position === 'prefix' ? (
            <>
              <div className="px-4 py-2.5 rounded-xl bg-white border border-stone-200 text-center">
                <p className="font-korean text-2xl font-bold text-stone-900">
                  {rootMap.rootHangul}
                </p>
                <p className="text-[11px] font-bold text-indigo-700">
                  {rootMap.rootHanja} · {rootMap.hanViet}
                </p>
                <p className="text-[11px] text-stone-500">{rootMap.rootMeaning}</p>
              </div>
              <span className="text-xl font-bold text-stone-400">+</span>
              <div className="px-4 py-2.5 rounded-xl bg-white border border-stone-200 text-center">
                <p className="font-korean text-2xl font-bold text-indigo-700">
                  {selectedNode.partnerHangul}
                </p>
                <p className="text-[11px] font-bold text-stone-700">
                  {selectedNode.partnerHanja} · {selectedNode.partnerHanViet}
                </p>
                <p className="text-[11px] text-stone-500">{selectedNode.partnerMeaning}</p>
              </div>
            </>
          ) : (
            <>
              <div className="px-4 py-2.5 rounded-xl bg-white border border-stone-200 text-center">
                <p className="font-korean text-2xl font-bold text-indigo-700">
                  {selectedNode.partnerHangul}
                </p>
                <p className="text-[11px] font-bold text-stone-700">
                  {selectedNode.partnerHanja} · {selectedNode.partnerHanViet}
                </p>
                <p className="text-[11px] text-stone-500">{selectedNode.partnerMeaning}</p>
              </div>
              <span className="text-xl font-bold text-stone-400">+</span>
              <div className="px-4 py-2.5 rounded-xl bg-white border border-stone-200 text-center">
                <p className="font-korean text-2xl font-bold text-stone-900">
                  {rootMap.rootHangul}
                </p>
                <p className="text-[11px] font-bold text-indigo-700">
                  {rootMap.rootHanja} · {rootMap.hanViet}
                </p>
                <p className="text-[11px] text-stone-500">{rootMap.rootMeaning}</p>
              </div>
            </>
          )}

          <ArrowRight className="w-5 h-5 text-stone-400" />

          <div className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white">
            <p className="font-korean text-2xl font-extrabold">
              {selectedNode.word}{' '}
              <span className="text-sm font-normal text-indigo-200">
                [{selectedNode.romanization}]
              </span>
            </p>
            <p className="text-sm font-semibold">
              {selectedNode.meaningVi}{' '}
              <span className="text-xs text-indigo-200">({selectedNode.hanViet})</span>
            </p>
          </div>
        </div>

        {/* Ví dụ */}
        <div className="rounded-2xl border border-stone-200 p-4 flex items-center justify-between gap-3">
          <div>
            <p className="font-korean text-base font-semibold text-stone-900">
              {selectedNode.exampleKo}
            </p>
            <p className="text-sm text-stone-600 mt-0.5">{selectedNode.exampleVi}</p>
          </div>
          <button
            type="button"
            onClick={() => speakKorean(selectedNode.exampleKo, 0.9)}
            className="p-2 rounded-xl hover:bg-stone-100 text-stone-600 shrink-0 cursor-pointer"
            title="Nghe câu ví dụ"
          >
            <Volume2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
