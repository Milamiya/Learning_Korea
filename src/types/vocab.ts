export type WordStatus = 'new' | 'learning' | 'mastered';

export type DeckColor = 'indigo' | 'rose' | 'emerald' | 'amber' | 'sky';

export interface Profile {
  id: string;
  email: string | null;
  display_name: string;
  daily_goal: number;
  streak_count: number;
  last_study_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface Deck {
  id: string;
  user_id: string;
  title: string;
  title_ko: string;
  description: string;
  level: string;
  color: DeckColor;
  created_at: string;
}

export interface Word {
  id: string;
  user_id: string;
  deck_id: string;
  hangul: string;
  hanja: string;
  romanization: string;
  meaning_vi: string;
  part_of_speech: string;
  example_ko: string;
  example_vi: string;
  notes: string;
  created_at: string;
}

export interface StudyProgress {
  id: string;
  user_id: string;
  word_id: string;
  status: WordStatus;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  next_review_at: string;
  correct_count: number;
  wrong_count: number;
  last_reviewed_at: string | null;
}

export interface StudyLog {
  id: string;
  user_id: string;
  studied_date: string;
  words_reviewed: number;
  correct_answers: number;
}

export interface WordWithProgress extends Word {
  progress: StudyProgress | null;
  deck?: Deck;
}

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

export type AppView = 'dashboard' | 'flashcards' | 'quiz' | 'hanja-map' | 'library' | 'guide';
