import { speakJa } from '@/lib/speech';
import { colors, fonts, jpFont, radius } from '@/theme/index';
import type { StoryAlternative, StoryGuide, StoryLine, StoryToken as Token } from '@/types/content';
import { useEffect, useRef, useState } from 'react';
import {
    Animated,
    Easing,
    Modal,
    PanResponder,
    Platform,
    Pressable,
    Text as RNText,
    ScrollView,
    StyleSheet,
    useWindowDimensions,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon } from '../atoms';
import { StoryToken } from '../molecules';

export type LineDetailSheetProps = {
  visible: boolean;
  line: StoryLine;
  index: number;
  total: number;
  guide?: StoryGuide;
  newChars: Set<string>;
  onClose: () => void;
};

type Tab = 'panduan' | 'alternatif' | 'budaya';
const TABS: { key: Tab; label: string }[] = [
  { key: 'panduan', label: '📘 Panduan' },
  { key: 'alternatif', label: '🔁 Alternatif' },
  { key: 'budaya', label: '🎌 Budaya' },
];

const TONE: Record<StoryAlternative['tone'], { bg: string; fg: string; icon: string }> = {
  santai: { bg: colors.greenSoft, fg: colors.green, icon: '😄' },
  sopan: { bg: colors.blueSoft, fg: colors.blue, icon: '🙇' },
  netral: { bg: colors.hotBg, fg: colors.hotText, icon: '💬' },
  kaget: { bg: colors.redSoft, fg: colors.red, icon: '😲' },
};

const native = Platform.OS !== 'web';
const lineText = (l: StoryLine) => l.tokens.map((t) => t.text).join('');

/** Teks dengan huruf baru diberi warna merah. */
function Chars({ text, newChars, style }: { text: string; newChars: Set<string>; style: object }) {
  return (
    <RNText style={style}>
      {[...text].map((ch, i) => (
        <RNText key={i} style={newChars.has(ch) ? { color: colors.red } : null}>{ch}</RNText>
      ))}
    </RNText>
  );
}

export function LineDetailSheet({ visible, line, index, total, guide, newChars, onClose }: LineDetailSheetProps) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sheetH = Math.round(height * 0.86);
  const y = useRef(new Animated.Value(sheetH)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);
  const [tab, setTab] = useState<Tab>('panduan');

  // buka / tutup dengan animasi
  useEffect(() => {
    if (visible) {
      setMounted(true);
      setTab('panduan');
      y.setValue(sheetH);
      Animated.parallel([
        Animated.timing(y, { toValue: 0, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
        Animated.timing(fade, { toValue: 1, duration: 300, useNativeDriver: native }),
      ]).start();
    } else if (mounted) {
      Animated.parallel([
        Animated.timing(y, { toValue: sheetH, duration: 220, easing: Easing.in(Easing.cubic), useNativeDriver: native }),
        Animated.timing(fade, { toValue: 0, duration: 220, useNativeDriver: native }),
      ]).start(() => setMounted(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // geser ke bawah untuk menutup (dari pegangan / kepala papan)
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy > 90 || g.vy > 0.8) onClose();
        else Animated.spring(y, { toValue: 0, useNativeDriver: native }).start();
      },
    }),
  ).current;

  if (!mounted) return null;

  const words = line.tokens.filter((t): t is Token & { type: 'kotoba' | 'bunpo' } => !!t.type);
  const romaji = line.tokens.map((t) => t.romaji).filter(Boolean).join(' ');
  const text = lineText(line);

  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: fade }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Tutup detail" />
      </Animated.View>

      <Animated.View style={[styles.sheet, { height: sheetH, paddingBottom: insets.bottom + 14, transform: [{ translateY: y }] }]}>
        {/* kepala: pegangan, judul, kalimat */}
        <View {...pan.panHandlers}>
          <View style={styles.handle} />
          <View style={styles.between}>
            <RNText style={styles.label}>DETAIL KALIMAT · {index + 1}/{total}</RNText>
            <Pressable onPress={onClose} hitSlop={10} style={styles.close} accessibilityRole="button" accessibilityLabel="Tutup">
              <Icon name="close" size={18} color={colors.ink2} />
            </Pressable>
          </View>
          <View style={[styles.between, { marginTop: 6, alignItems: 'flex-start' }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <View style={styles.tokens}>
                {line.tokens.map((t, i) => (
                  <StoryToken key={i} token={t} newChars={newChars} size={24} />
                ))}
              </View>
              <RNText style={styles.small}>
                {romaji ? `${romaji} · ` : ''}
                <RNText style={{ fontFamily: fonts.bold, color: colors.ink }}>{line.meaning}</RNText> — {line.speaker}
              </RNText>
            </View>
            <Pressable onPress={() => speakJa(text)} style={styles.round} accessibilityRole="button" accessibilityLabel="Dengarkan kalimat">
              <Icon name="volume-high" size={20} color={colors.ink} />
            </Pressable>
          </View>

          {/* tab */}
          <View style={styles.seg} accessibilityRole="tablist">
            {TABS.map((t) => (
              <Pressable
                key={t.key}
                onPress={() => setTab(t.key)}
                style={[styles.segItem, tab === t.key && styles.segOn]}
                accessibilityRole="tab"
                accessibilityState={{ selected: tab === t.key }}>
                <RNText style={[styles.segText, tab === t.key && { color: colors.ink }]}>{t.label}</RNText>
              </Pressable>
            ))}
          </View>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 16, gap: 10 }} showsVerticalScrollIndicator={false}>
          {tab === 'panduan' ? (
            <>
              {words.length > 0 ? (
                <>
                  <RNText style={[styles.label, { marginTop: 14 }]}>ARTI PER KATA</RNText>
                  <View style={styles.wordRow}>
                    {words.map((w, i) => {
                      const k = w.type === 'kotoba';
                      return (
                        <Pressable
                          key={i}
                          onPress={() => speakJa(w.furigana ?? w.text)}
                          style={[styles.wordCard, k ? styles.wordK : styles.wordG]}
                          accessibilityRole="button"
                          accessibilityLabel={`${w.text}, ${w.romaji ?? ''}, ${w.meaning ?? ''}`}>
                          <Chars text={w.text} newChars={newChars} style={styles.wordJp} />
                          {w.romaji ? <RNText style={styles.wordRo}>{w.romaji}</RNText> : null}
                          {w.meaning ? <RNText style={styles.wordMean}>{w.meaning}</RNText> : null}
                          <RNText style={[styles.wordType, { color: k ? colors.kotobaText : colors.blue }]}>{k ? 'KOTOBA' : 'BUNPŌ'}</RNText>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              ) : null}

              <RNText style={[styles.label, { marginTop: 6 }]}>PENJELASAN KALIMAT</RNText>
              <RNText style={styles.body}>
                {guide?.explain ?? (words.find((w) => w.note)?.note || `${line.speaker} berkata: "${line.meaning}"`)}
              </RNText>
              {words
                .filter((w) => w.note && w.note !== guide?.explain)
                .map((w, i) => (
                  <RNText key={i} style={styles.small}>
                    <RNText style={{ fontFamily: jpFont, color: colors.blue }}>{w.text}</RNText> — {w.note}
                  </RNText>
                ))}

              {guide?.pattern ? (
                <View style={styles.pattern}>
                  <RNText style={[styles.label, { color: colors.red }]}>POLA KALIMAT</RNText>
                  <RNText style={styles.patternRule}>{guide.pattern.rule}</RNText>
                  <RNText style={styles.small}>{guide.pattern.examples}</RNText>
                </View>
              ) : null}

              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable onPress={() => speakJa(text, 0.55)} style={styles.chip} accessibilityRole="button">
                  <RNText style={styles.chipText}>🐢 Dengar pelan</RNText>
                </Pressable>
                <Pressable onPress={() => speakJa(text)} style={styles.chip} accessibilityRole="button">
                  <RNText style={styles.chipText}>🔊 Dengar normal</RNText>
                </Pressable>
              </View>
            </>
          ) : null}

          {tab === 'alternatif' ? (
            guide?.alternatives?.length ? (
              <>
                <RNText style={[styles.small, { marginTop: 12 }]}>
                  Kalimat lain, <RNText style={{ fontFamily: fonts.bold, color: colors.ink }}>tergantung siapa lawan bicara dan situasinya</RNText>:
                </RNText>
                {guide.alternatives.map((a, i) => {
                  const t = TONE[a.tone];
                  return (
                    <View key={i} style={[styles.alt, a.tone === 'sopan' && { borderColor: colors.blueSoft }]}>
                      <View style={styles.between}>
                        <View style={[styles.toneTag, { backgroundColor: t.bg }]}>
                          <RNText style={[styles.toneText, { color: t.fg }]}>{t.icon} {a.situation}</RNText>
                        </View>
                        <Pressable onPress={() => speakJa(a.text)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Dengar: ${a.meaning}`}>
                          <Icon name="volume-high" size={18} color={colors.ink2} />
                        </Pressable>
                      </View>
                      <RNText style={styles.altJp}>{a.text}</RNText>
                      <RNText style={styles.small}>{a.romaji} · "{a.meaning}"</RNText>
                      {a.note ? <RNText style={styles.altNote}>{a.note}</RNText> : null}
                    </View>
                  );
                })}
              </>
            ) : (
              <RNText style={[styles.small, { marginTop: 14 }]}>Belum ada kalimat alternatif untuk kalimat ini.</RNText>
            )
          ) : null}

          {tab === 'budaya' ? (
            guide?.culture?.length ? (
              guide.culture.map((c, i) => (
                <View key={i} style={[styles.culture, i === 0 ? styles.cultureFirst : null, i === 0 ? { marginTop: 14 } : null]}>
                  <RNText style={styles.cultureTitle}>{i === 0 ? '🎌 ' : '💬 '}{c.title}</RNText>
                  <RNText style={styles.body}>{c.body}</RNText>
                </View>
              ))
            ) : (
              <RNText style={[styles.small, { marginTop: 14 }]}>Belum ada catatan budaya untuk kalimat ini.</RNText>
            )
          ) : null}
        </ScrollView>

        <Button title="Tutup & lanjut cerita" onPress={onClose} />
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(28,33,54,0.45)' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 10,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: colors.line2, alignSelf: 'center', marginBottom: 10 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontFamily: fonts.extrabold, fontSize: 11, letterSpacing: 0.9, color: colors.ink3 },
  close: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
  tokens: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end' },
  small: { fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 18, color: colors.ink2 },
  body: { fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 21, color: colors.ink },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.muted,
    borderWidth: 1,
    borderColor: colors.line2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seg: { flexDirection: 'row', backgroundColor: colors.muted, borderRadius: 14, padding: 4, gap: 4, marginTop: 12 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 11 },
  segOn: { backgroundColor: colors.surface, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  segText: { fontFamily: fonts.extrabold, fontSize: 12.5, color: colors.ink2 },
  wordRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  wordCard: { flexGrow: 1, flexBasis: '30%', borderRadius: 14, borderWidth: 1.5, paddingVertical: 9, paddingHorizontal: 6, alignItems: 'center' },
  wordK: { backgroundColor: colors.kotobaSoft, borderColor: colors.warningLine },
  wordG: { backgroundColor: '#EAF1FF', borderColor: colors.blueSoft },
  wordJp: { fontFamily: jpFont, fontSize: 20, lineHeight: 28, fontWeight: '700', color: colors.ink },
  wordRo: { fontFamily: fonts.extrabold, fontSize: 11, color: colors.ink },
  wordMean: { fontFamily: fonts.regular, fontSize: 11, color: colors.ink2, textAlign: 'center' },
  wordType: { fontFamily: fonts.extrabold, fontSize: 9.5, marginTop: 3 },
  pattern: { borderRadius: 14, backgroundColor: colors.paper, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.line2, padding: 12, gap: 3 },
  patternRule: { fontFamily: fonts.extrabold, fontSize: 14, color: colors.ink },
  chip: { backgroundColor: colors.muted, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 },
  chipText: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.ink },
  alt: { borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 12, gap: 3, backgroundColor: colors.surface },
  toneTag: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  toneText: { fontFamily: fonts.bold, fontSize: 12 },
  altJp: { fontFamily: jpFont, fontSize: 18, lineHeight: 26, fontWeight: '700', color: colors.ink, marginTop: 4 },
  altNote: { fontFamily: fonts.regular, fontSize: 11.5, lineHeight: 16, color: colors.ink2 },
  culture: { borderRadius: radius.lg, backgroundColor: colors.paper, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.line2, padding: 13, gap: 4 },
  cultureFirst: { backgroundColor: colors.warningSoft, borderStyle: 'solid', borderColor: colors.warningLine },
  cultureTitle: { fontFamily: fonts.extrabold, fontSize: 13.5, color: colors.ink },
});