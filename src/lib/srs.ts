import type { ReviewRating, StudyProgress, WordStatus } from '../types/vocab';

export interface SrsResult {
  status: WordStatus;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  next_review_at: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

/**
 * Tính toán lịch ôn tập tiếp theo dựa trên thuật toán SM-2 tinh giản.
 */
export function calculateNextSrs(
  current: Pick<StudyProgress, 'ease_factor' | 'interval_days' | 'repetitions'> | null,
  rating: ReviewRating,
  now = new Date()
): SrsResult {
  let ease = Number(current?.ease_factor ?? 2.5);
  let interval = current?.interval_days ?? 0;
  let reps = current?.repetitions ?? 0;

  if (rating === 'again') {
    reps = 0;
    interval = 0;
    ease = Math.max(1.3, Number((ease - 0.2).toFixed(2)));
    return {
      status: 'learning',
      ease_factor: ease,
      interval_days: interval,
      repetitions: reps,
      next_review_at: new Date(now.getTime() + 10 * MINUTE_MS).toISOString(),
    };
  }

  if (rating === 'hard') {
    reps = Math.max(1, reps);
    interval = interval <= 1 ? 1 : Math.max(2, Math.round(interval * 1.2));
    ease = Math.max(1.3, Number((ease - 0.15).toFixed(2)));
  } else if (rating === 'good') {
    reps += 1;
    if (reps === 1) interval = 1;
    else if (reps === 2) interval = 3;
    else interval = Math.round(interval * ease);
  } else {
    // easy
    reps += 1;
    if (reps === 1) interval = 4;
    else if (reps === 2) interval = 7;
    else interval = Math.round(interval * ease * 1.3);
    ease = Math.min(3.0, Number((ease + 0.15).toFixed(2)));
  }

  const status: WordStatus = interval >= 7 && reps >= 3 ? 'mastered' : 'learning';

  return {
    status,
    ease_factor: ease,
    interval_days: interval,
    repetitions: reps,
    next_review_at: new Date(now.getTime() + interval * DAY_MS).toISOString(),
  };
}

export function previewNextIntervalLabel(
  current: Pick<StudyProgress, 'ease_factor' | 'interval_days' | 'repetitions'> | null,
  rating: ReviewRating
): string {
  if (rating === 'again') return '10 phút';
  const result = calculateNextSrs(current, rating);
  if (result.interval_days <= 1) return '1 ngày';
  return `${result.interval_days} ngày`;
}
