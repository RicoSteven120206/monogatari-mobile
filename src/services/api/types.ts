export type LoginRequest = { email: string, password: string };
export type RegisterRequest = LoginRequest & { name: string };

export type AuthResponse = {
    token: string;
    user: UserDto;
};

export type UserDto = {
    id: string;
    name: string;
    email: string;
};

export type ProfileDto = {
    exam: 'JFT' | 'N4';
    exam_data: string | null;
    daily_minutes: 10 | 15 | 20;
    help_mode: 'auto' | 1 | 2 | 3;
    started_at: string;
};

export type SubscriptionDto = {
    active: boolean;
    plan_mode: string | null;
    expires_at: string | null;
};

export type MeResponse = {
    user: UserDto;
    profile: ProfileDto;
    subscription: SubscriptionDto;
};

export type ContentVersionResponse = { 
    version: number;
    published_at: string;
};

export type KanaDto = {
    id: string;
    chat: string;
    romaji: string;
    meaning?: string | null;
};

export type WordDto = {
    id: string;
    kana: string;
    kanji: string | null;
    romaji: string;
    meaning_id: string;
    part_of_speech: string;
};

export type MeetingDto = {
    id: string;
    code: string;
    phase: 1 | 2 | 3;
    kind: 'materi' | 'tes';
    title: string;
    order: number;
    kana_ids: string[];
    word_ids: string[];
    example?: {
        text: string;
        romaji: string;
        meaning: string;
    } | null;
};

export type TokenDto = {
    text: string;
    furigana?: string | null;
    romaji?: string | null;
    meaning?: string | null;
    type?: 'kotoba' | 'bunpo' | null;
    wortd_id?: string | null;
    note?: string | null;
};

export type StoryDto = {
    id: string;
    code: string;
    title: string;
    part: number;
    unlock_after_meeting_id: string;
    highlight_meeting_id: string;
    illustration_url?: string | null;
    lines: {
        speaker: string;
        meaning: string;
        tokens: TokenDto[]
    }[];
};

export type QuestionDto = {
    id: string;
    section: number;
    prompt: string;
    text_jp?: string | null;
    audio_text?: string | null;
    audio_url?: string | null;
    options: string[];
    answer_index: number;
    explanation?: string | null; 
};

export type QuestionSetDto = {
    id: string;
    exam: 'JFT' | 'N4';
    title: string;
    minutes: number;
    sections: string[];
    questions: QuestionDto[];
};

export type ContentBundle = {
    version: number;
    kana: KanaDto[];
    words: WordDto[];
    meetings: MeetingDto[];
    stories: StoryDto[];
    question_sets: QuestionSetDto[];
};
export type CardDto = {
    card_id: string;
    state: number;
    due: string;
    stability: number;
    difficulty: number;
    elapsed_days: number;
    scheduled_days: number;
    learning_steps: number;
    reps: number;
    lapses: number;
    last_review: string | null;
};

export type SyncEventDto = {
    event_id: string;
    type: 'review' | 'meeting' | 'story' | 'attempt' | 'profile';
    occured_at: string;
    payload: Record<string, unknown>;
};

export type SyncRequest = {
    device_id: string;
    events: SyncEventDto[];
};

export type SyncResponse = {
    accepted: string[];
    server_time: string;
};

export type ProgressResponse = {
    cards: CardDto[];
    meetings_done: {
        meeting_id: string;
        done_on: string;
    }[];
    stories_done: {
        story_id: string;
        done_on: string;
    }[];
};

export type PlanDto = {
    code: string;
    title: string;
    price: number;
    months: number;
};

export type CheckoutResponse = {
    payment_id: string;
    redirect_url: string;
};