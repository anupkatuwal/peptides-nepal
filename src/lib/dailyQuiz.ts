import { QuizQuestion } from '../types';

export const MAX_DAILY_QUIZ_QUESTIONS = 5;

function getNepalDateKey(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kathmandu',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministically selects up to `maxCount` (never more than 5) quiz questions
 * for the current Nepal calendar day (rotates automatically at EOD / midnight NPT).
 */
export function selectDailyQuizQuestions(
  allQuestions: QuizQuestion[],
  date: Date = new Date(),
  maxCount: number = MAX_DAILY_QUIZ_QUESTIONS
): QuizQuestion[] {
  const cap = Math.min(Math.max(1, maxCount), MAX_DAILY_QUIZ_QUESTIONS);
  if (allQuestions.length <= cap) return allQuestions;

  const dateKey = getNepalDateKey(date);
  const rng = createRng(hashSeed(`peptides-nepal-quiz:${dateKey}`));
  const pool = [...allQuestions];

  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.slice(0, cap);
}
