import { CURRICULUM_PACKS } from '../data/curriculumPacks';
import { calculateNextSrs } from '../lib/srs';
import { supabase } from '../lib/supabase';
import type {
  Deck,
  DeckColor,
  Profile,
  ReviewRating,
  StudyLog,
  StudyProgress,
  Word,
  WordWithProgress,
} from '../types/vocab';

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase chưa được cấu hình. Vui lòng kiểm tra file .env.');
  }
  return supabase;
}

export function getLocalDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface WorkspaceData {
  decks: Deck[];
  words: WordWithProgress[];
  todayLog: StudyLog | null;
}

export async function fetchWorkspaceData(userId: string): Promise<WorkspaceData> {
  const client = requireClient();
  const todayStr = getLocalDateString();

  const [decksRes, wordsRes, progressRes, logRes] = await Promise.all([
    client.from('decks').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    client.from('words').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    client.from('study_progress').select('*').eq('user_id', userId),
    client
      .from('study_logs')
      .select('*')
      .eq('user_id', userId)
      .eq('studied_date', todayStr)
      .maybeSingle(),
  ]);

  if (decksRes.error) throw new Error(decksRes.error.message);
  if (wordsRes.error) throw new Error(wordsRes.error.message);
  if (progressRes.error) throw new Error(progressRes.error.message);
  if (logRes.error) throw new Error(logRes.error.message);

  const decks = (decksRes.data ?? []) as Deck[];
  const rawWords = (wordsRes.data ?? []) as Word[];
  const progressList = (progressRes.data ?? []) as StudyProgress[];

  const deckMap = new Map(decks.map((d) => [d.id, d]));
  const progressMap = new Map(progressList.map((p) => [p.word_id, p]));

  const words: WordWithProgress[] = rawWords.map((word) => ({
    ...word,
    progress: progressMap.get(word.id) ?? null,
    deck: deckMap.get(word.deck_id),
  }));

  return {
    decks,
    words,
    todayLog: (logRes.data as StudyLog | null) ?? null,
  };
}

export interface SeedResult {
  addedDecks: number;
  addedWords: number;
}

export async function seedCurriculumPack(userId: string, packId: string): Promise<SeedResult> {
  const client = requireClient();
  const pack = CURRICULUM_PACKS.find((p) => p.id === packId);
  if (!pack) {
    throw new Error('Không tìm thấy gói từ vựng đã chọn.');
  }

  const { data: existingDecks, error: deckErr } = await client
    .from('decks')
    .select('id, title')
    .eq('user_id', userId);

  if (deckErr) throw new Error(deckErr.message);

  const existingTitles = new Set((existingDecks ?? []).map((d) => d.title.trim().toLowerCase()));
  let addedDecks = 0;
  let addedWords = 0;

  for (const seedDeck of pack.decks) {
    if (existingTitles.has(seedDeck.title.trim().toLowerCase())) {
      continue;
    }

    const { data: insertedDeck, error: insertDeckErr } = await client
      .from('decks')
      .insert({
        user_id: userId,
        title: seedDeck.title,
        title_ko: seedDeck.title_ko,
        description: seedDeck.description,
        level: seedDeck.level,
        color: seedDeck.color,
      })
      .select('*')
      .single();

    if (insertDeckErr || !insertedDeck) {
      throw new Error(insertDeckErr?.message ?? 'Không thể tạo bộ từ mẫu.');
    }

    const wordRows = seedDeck.words.map((w) => ({
      user_id: userId,
      deck_id: insertedDeck.id,
      hangul: w.hangul,
      hanja: w.hanja,
      romanization: w.romanization,
      meaning_vi: w.meaning_vi,
      part_of_speech: w.part_of_speech,
      example_ko: w.example_ko,
      example_vi: w.example_vi,
      notes: w.notes,
    }));

    const { error: wordsErr } = await client.from('words').insert(wordRows);
    if (wordsErr) throw new Error(wordsErr.message);
    addedDecks += 1;
    addedWords += wordRows.length;
  }

  return { addedDecks, addedWords };
}

export async function seedStarterVocabulary(userId: string): Promise<number> {
  const result = await seedCurriculumPack(userId, 'starter');
  return result.addedWords;
}

export interface DeckInput {
  title: string;
  title_ko: string;
  description: string;
  level: string;
  color: DeckColor;
}

export async function createDeck(userId: string, input: DeckInput): Promise<Deck> {
  const client = requireClient();
  const { data, error } = await client
    .from('decks')
    .insert({ user_id: userId, ...input })
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message ?? 'Không thể tạo bộ từ mới.');
  return data as Deck;
}

export async function deleteDeck(deckId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('decks').delete().eq('id', deckId);
  if (error) throw new Error(error.message);
}

export interface WordInput {
  deck_id: string;
  hangul: string;
  hanja: string;
  romanization: string;
  meaning_vi: string;
  part_of_speech: string;
  example_ko: string;
  example_vi: string;
  notes: string;
}

export async function createWord(userId: string, input: WordInput): Promise<Word> {
  const client = requireClient();
  const { data, error } = await client
    .from('words')
    .insert({ user_id: userId, ...input })
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message ?? 'Không thể thêm từ vựng.');
  return data as Word;
}

export async function bulkCreateWords(
  userId: string,
  deckId: string,
  rows: Array<Omit<WordInput, 'deck_id'>>
): Promise<number> {
  if (rows.length === 0) return 0;
  const client = requireClient();

  const payload = rows.map((row) => ({
    user_id: userId,
    deck_id: deckId,
    hangul: row.hangul,
    hanja: row.hanja,
    romanization: row.romanization,
    meaning_vi: row.meaning_vi,
    part_of_speech: row.part_of_speech,
    example_ko: row.example_ko,
    example_vi: row.example_vi,
    notes: row.notes,
  }));

  const { error } = await client.from('words').insert(payload);
  if (error) throw new Error(error.message);
  return payload.length;
}

export async function updateWord(wordId: string, input: Partial<WordInput>): Promise<Word> {
  const client = requireClient();
  const { data, error } = await client
    .from('words')
    .update(input)
    .eq('id', wordId)
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message ?? 'Không thể cập nhật từ vựng.');
  return data as Word;
}

export async function deleteWord(wordId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('words').delete().eq('id', wordId);
  if (error) throw new Error(error.message);
}

export async function recordWordReview(
  userId: string,
  word: WordWithProgress,
  rating: ReviewRating,
  profile: Profile | null
): Promise<StudyProgress> {
  const client = requireClient();
  const now = new Date();
  const srs = calculateNextSrs(word.progress, rating, now);
  const isCorrect = rating !== 'again';

  const nextCorrect = (word.progress?.correct_count ?? 0) + (isCorrect ? 1 : 0);
  const nextWrong = (word.progress?.wrong_count ?? 0) + (isCorrect ? 0 : 1);

  const { data: savedProgress, error: progErr } = await client
    .from('study_progress')
    .upsert(
      {
        user_id: userId,
        word_id: word.id,
        status: srs.status,
        ease_factor: srs.ease_factor,
        interval_days: srs.interval_days,
        repetitions: srs.repetitions,
        next_review_at: srs.next_review_at,
        correct_count: nextCorrect,
        wrong_count: nextWrong,
        last_reviewed_at: now.toISOString(),
      },
      { onConflict: 'user_id,word_id' }
    )
    .select('*')
    .single();

  if (progErr || !savedProgress) {
    throw new Error(progErr?.message ?? 'Không thể lưu tiến độ học.');
  }

  // Cập nhật nhật ký học trong ngày
  const todayStr = getLocalDateString(now);
  const { data: existingLog } = await client
    .from('study_logs')
    .select('*')
    .eq('user_id', userId)
    .eq('studied_date', todayStr)
    .maybeSingle();

  const reviewed = (existingLog?.words_reviewed ?? 0) + 1;
  const correct = (existingLog?.correct_answers ?? 0) + (isCorrect ? 1 : 0);

  await client.from('study_logs').upsert(
    {
      user_id: userId,
      studied_date: todayStr,
      words_reviewed: reviewed,
      correct_answers: correct,
    },
    { onConflict: 'user_id,studied_date' }
  );

  // Cập nhật chuỗi ngày học liên tiếp (streak) trên profile
  if (profile && profile.last_study_date !== todayStr) {
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = getLocalDateString(yesterday);

    const nextStreak =
      profile.last_study_date === yesterdayStr ? (profile.streak_count ?? 0) + 1 : 1;

    await client
      .from('profiles')
      .update({
        streak_count: nextStreak,
        last_study_date: todayStr,
        updated_at: now.toISOString(),
      })
      .eq('id', userId);
  }

  return savedProgress as StudyProgress;
}
