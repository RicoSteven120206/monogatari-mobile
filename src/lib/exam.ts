export const JFT_MIN = 10;
export const JFT_MAX = 250;
export const JFT_PASS = 200;

export function jftScore(correct: number, total: number): number {
    if (total === 0) return JFT_MIN;
    return Math.round(JFT_MIN + (correct / total) * (JFT_MAX - JFT_MIN));
}

export function jftLevel(score: number): string {
    return score >= JFT_PASS ? 'A2' : 'A1';
}

export const N4 = {
    total: 180,
    pass: 90,
    sections: [
        { name: 'Pengetahuan bahasa & membaca', max: 120, min: 38 },
        { name: 'Mendengar', max: 60, min: 19 },
    ],
};

export function n4Pass(scores: number[]): boolean {
    const total = scores.reduce((a, b) => a + b, 0);
    return total >= N4.pass && N4.sections.every((s, i) => (scores[i] ?? 0) >= s.min);
}