import { JFT, N4, type AttemptResult } from '@/lib/exam';
import { colors } from '@/theme/index';
import type { Question } from '@/types/content';
import { StyleSheet, View } from 'react-native';
import { JpText, Pill, ProgressBar, Surface, Text } from '../atoms';
import { ListRow } from '../molecules';

export type ExamResultProps = {
  result: AttemptResult;
  questions: Question[];
  premium: boolean;
  onUpgrade?: () => void;
};

export function ExamResult({ result, questions, premium, onUpgrade }: ExamResultProps) {
  const isJft = result.exam === 'JFT';
  const max = isJft ? JFT.max : N4.total;
  const pass = isJft ? JFT.pass : N4.pass;
  const gap = pass - result.score;
  const wrong = questions.filter((q) => result.wrongQuestionIds.includes(q.id));

  return (
    <View style={styles.wrap}>
      {/* skor */}
      <Surface gap={4} style={styles.center}>
        <Text variant="label">Skor perkiraan</Text>
        <Text style={styles.score}>{result.score}</Text>
        <Text variant="small" tone="muted" align="center">
          dari {max} · {result.level} · benar {result.correct}/{result.total}
        </Text>
        <View style={styles.full}>
          <ProgressBar value={result.score / max} marker={pass / max} height={9} color={result.passed ? colors.green : colors.red} label={`Skor ${result.score} dari ${max}`} />
          <Text variant="small" tone="muted" align="right">batas lulus {pass} ▴</Text>
        </View>
        <Pill
          text={result.passed ? 'Di atas batas lulus' : gap > 0 ? `Butuh +${gap} lagi` : 'Ada bagian di bawah batas minimal'}
          tone={result.passed ? 'green' : 'red'}
        />
      </Surface>
      <Text variant="small" tone="muted">
        Ini perkiraan dari {result.total} soal latihan, bukan skor resmi.
        {!isJft ? ' Lulus N4 butuh total ≥ 90 dan setiap bagian di atas batas minimal.' : ''}
      </Text>

      {/* per bagian */}
      <Text variant="label">Per bagian</Text>
      <Surface gap={10}>
        {result.perSection.map((s) => {
          const pct = s.total ? s.correct / s.total : 0;
          const weak = pct < 0.5;
          return (
            <View key={s.name} style={styles.section}>
              <View style={styles.sectionHead}>
                <Text style={styles.flex}>{s.name}</Text>
                <Text variant="h3" tone={weak ? 'red' : 'default'}>{s.correct}/{s.total}</Text>
              </View>
              <ProgressBar value={pct} height={6} color={weak ? colors.red : colors.green} />
            </View>
          );
        })}
      </Surface>

      {/* pembahasan */}
      {premium ? (
        <>
          <Text variant="label">Pembahasan soal salah</Text>
          {wrong.length === 0 ? <Text variant="small" tone="muted">Semua benar 🎉</Text> : null}
          {wrong.map((q) => (
            <Surface key={q.id} gap={4}>
              <Text>{q.prompt}</Text>
              {q.textJp ? <JpText size={17}>{q.textJp}</JpText> : null}
              {q.audioText ? <JpText size={17}>🔊 {q.audioText}</JpText> : null}
              <Text variant="h3" tone="green">Jawaban: {q.options[q.answerIndex]}</Text>
              {q.explanation ? <Text variant="small" tone="muted">{q.explanation}</Text> : null}
            </Surface>
          ))}
        </>
      ) : (
        <ListRow
          icon="star"
          badgeTone="premium"
          title={`Lihat pembahasan ${wrong.length} soal salah`}
          subtitle="Premium: pembahasan, analisis bagian lemah, rencana belajar"
          onPress={onUpgrade}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  center: { alignItems: 'center' },
  score: { fontSize: 46, lineHeight: 54, fontWeight: '800', color: colors.ink },
  full: { width: '100%', marginTop: 6 },
  section: { gap: 4 },
  sectionHead: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});