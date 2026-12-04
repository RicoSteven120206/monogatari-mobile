import { createEmptyCard, fsrs, generatorParameters, Rating, type Card, type Grade } from 'ts-fsrs';
import { daysBetween, parseDayKey } from './date';

export type StoredCard = Omit<Card, 'due' | 'last_review'> & { due: string; last_review?: string };

export const MASTERED_STABILITY = 21;

export const GRADES: { grade: Grade; label: string; color: string }[] = [
    { grade: Rating.Again, label: 'Lupa', color: '#B33A2A' },
    { grade: Rating.Hard, label: 'Sulit', color: '#E0812A' },
    { grade: Rating.Good, label: 'Bisa', color: '#2E8B57' },
    { grade: Rating.Easy, label: 'Mudah', color: '#2F6FDB' },
];

type SchedulerOpts = { premium: boolean; examDate: string | null };

export function makeScheduler({ premium, examDate }: SchedulerOpts) {
    let maximum_interval = 36500;
    if (premium && examDate) {
        const left = daysBetween(new Date(), parseDayKey(examDate));
        if (left > 0) maximum_interval = left;
    }
    return fsrs(
        generatorParameters({
            request_retention: 0.9,
            enable_fuzz: true,
            enable_short_term: false,
            maximum_interval,
        }),
    );
}

export function toStored(card: Card): StoredCard {
  return {
    ...card,
    due: card.due.toISOString(),
    last_review: card.last_review ? card.last_review.toISOString() : undefined,
  };
}

export function fromStored(c: StoredCard): Card {
  return { ...c, due: new Date(c.due), last_review: c.last_review ? new Date(c.last_review) : undefined };
}

export function newStoredCard(now = new Date()): StoredCard {
  return toStored(createEmptyCard(now));
}

export function isMastered(c: StoredCard): boolean {
  return c.stability >= MASTERED_STABILITY;
}

export function intervalLabel(days: number): string {
  if (days < 1) return 'hari ini';
  if (days < 30) return `${days} hr`;
  if (days < 365) return `${Math.round(days / 30)} bln`;
  return `${(days / 365).toFixed(1)} th`;
}