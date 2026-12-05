import type { StoredCard } from '@/lib/fsrs';

export type { StoredCard };

export type OutboxEventType = 'review' | 'meeting' | 'story' | 'attempt' | 'profile' | 'activity';

export type OutboxEvent = {
    eventId: string;
    type: OutboxEventType;
    occurredAt: string;
    payload: Record<string, unknown>;
};

export type SyncedProgress = {
    cards: Record<string, StoredCard>;
    meetingsDone: Record<string, string>;
    storiesDone: Record<string, string>;
};