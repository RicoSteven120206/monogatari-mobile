import { colors, fonts, jpFont } from '@/theme/index';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

/** Warna latar splash native (app.json → splash.backgroundColor). Harus sama. */
export const SPLASH_BG = '#FBF3EA';

const STAMP = 118;         // ukuran stempel (dp), sama dengan APK
const MIN_SHOW_MS = 1500;  // APK: splash tampil 1,5 detik
const FADE_MS = 450;       // APK: transition .45s
const native = Platform.OS !== 'web';

// kurva animasi APK
const EASE = Easing.bezier(0.2, 0.8, 0.2, 1);

export type AnimatedSplashProps = {
  /** true jika data, konten, dan font sudah siap */
  ready: boolean;
  /** dipanggil setelah splash selesai memudar */
  onDone: () => void;
};

export function AnimatedSplash({ ready, onDone }: AnimatedSplashProps) {
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  const [minTimeDone, setMinTimeDone] = useState(false);
  const leaving = useRef(false);

  // nilai animasi
  const bgIn = useRef(new Animated.Value(0)).current;
  const lift = useRef(new Animated.Value(0)).current;
  const rings = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  const name = useRef(new Animated.Value(0)).current;
  const tag = useRef(new Animated.Value(0)).current;
  const dotsIn = useRef(new Animated.Value(0)).current;
  const dots = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  const out = useRef(new Animated.Value(0)).current;

  // cek pengaturan "Kurangi gerakan"
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => alive && setReduceMotion(v))
      .catch(() => alive && setReduceMotion(false));
    return () => {
      alive = false;
    };
  }, []);

  // animasi masuk
  useEffect(() => {
    if (reduceMotion === null) return;
    const timer = setTimeout(() => setMinTimeDone(true), reduceMotion ? 200 : MIN_SHOW_MS);
    if (reduceMotion) {
      [bgIn, lift, name, tag, dotsIn].forEach((v) => v.setValue(1));
      return () => clearTimeout(timer);
    }

    const rise = (v: Animated.Value, delay: number, duration = 500) =>
      Animated.timing(v, { toValue: 1, duration, delay, easing: EASE, useNativeDriver: native });

    Animated.parallel([
      Animated.timing(bgIn, { toValue: 1, duration: 300, useNativeDriver: native }),
      rise(lift, 250, 600),
      ...rings.map((r, i) =>
        Animated.timing(r, { toValue: 1, duration: 1600, delay: [350, 600, 850][i], easing: Easing.out(Easing.quad), useNativeDriver: native }),
      ),
      rise(name, 450),
      rise(tag, 600),
      rise(dotsIn, 800, 400),
    ]).start();

    // titik loading naik-turun terus (APK: @keyframes dot)
    const loops = dots.map((d, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 150),
          Animated.timing(d, { toValue: 1, duration: 500, easing: Easing.inOut(Easing.ease), useNativeDriver: native }),
          Animated.timing(d, { toValue: 0, duration: 500, easing: Easing.inOut(Easing.ease), useNativeDriver: native }),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => {
      clearTimeout(timer);
      loops.forEach((l) => l.stop());
    };
  }, [reduceMotion, bgIn, lift, rings, name, tag, dotsIn, dots]);

  // animasi keluar: setelah siap + waktu minimal
  useEffect(() => {
    if (!ready || !minTimeDone || leaving.current) return;
    leaving.current = true;
    Animated.timing(out, { toValue: 1, duration: reduceMotion ? 150 : FADE_MS, easing: Easing.out(Easing.ease), useNativeDriver: native }).start(() => onDone());
  }, [ready, minTimeDone, reduceMotion, out, onDone]);

  const fadeUp = (v: Animated.Value) => ({
    opacity: v,
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
  });

  // stempel mulai tepat di tengah layar (= posisi gambar splash native), lalu naik sedikit
  const liftY = lift.interpolate({ inputRange: [0, 1], outputRange: [0, -64] });

  return (
    <Animated.View
      pointerEvents={ready && minTimeDone ? 'none' : 'auto'}
      accessibilityLabel="Monogatari sedang dibuka"
      accessibilityRole="progressbar"
      onLayout={() => void SplashScreen.hideAsync().catch(() => {})}
      style={[
        StyleSheet.absoluteFill,
        styles.root,
        { opacity: out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ scale: out.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }) }] },
      ]}>
      {/* latar: warna splash native → gradasi radial APK (memudar masuk agar tidak "loncat") */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: bgIn }]}>
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id="splashBg" cx="50%" cy="35%" rx="65%" ry="40%" fx="50%" fy="35%" gradientUnits="objectBoundingBox">
              <Stop offset="0" stopColor="#FFFFFF" />
              <Stop offset="0.55" stopColor={SPLASH_BG} />
              <Stop offset="1" stopColor="#F6E7DA" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#splashBg)" />
        </Svg>
      </Animated.View>

      <Animated.View style={[styles.center, { transform: [{ translateY: liftY }] }]}>
        {/* cincin menyebar dari stempel */}
        {rings.map((r, i) => (
          <Animated.View
            key={i}
            style={[
              styles.ring,
              {
                opacity: r.interpolate({ inputRange: [0, 0.01, 1], outputRange: [0, 1, 0] }),
                transform: [{ scale: r.interpolate({ inputRange: [0, 1], outputRange: [0.6, 2.6] }) }],
              },
            ]}
          />
        ))}

        {/* stempel 物/語 */}
        <View style={styles.stamp}>
          <Text style={styles.stampText} allowFontScaling={false}>物</Text>
          <Text style={styles.stampText} allowFontScaling={false}>語</Text>
        </View>

        {/* nama, tagline, titik loading (diletakkan di bawah stempel) */}
        <View style={styles.below}>
          <Animated.Text style={[styles.name, fadeUp(name)]} allowFontScaling={false}>Monogatari</Animated.Text>
          <Animated.Text style={[styles.tag, fadeUp(tag)]}>Belajar lewat cerita, ingat lebih lama</Animated.Text>
          <Animated.View style={[styles.dots, fadeUp(dotsIn)]}>
            {dots.map((d, i) => (
              <Animated.View
                key={i}
                style={[
                  styles.dot,
                  {
                    opacity: d.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
                    transform: [{ translateY: d.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }],
                  },
                ]}
              />
            ))}
          </Animated.View>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: SPLASH_BG, zIndex: 100, elevation: 100 },
  // titik (0,0) di tengah layar; semua isi diposisikan relatif terhadap titik ini
  center: { position: 'absolute', left: '50%', top: '50%', width: 0, height: 0, alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
  ring: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    borderColor: 'rgba(210,59,48,0.25)',
  },
  stamp: {
    position: 'absolute',
    width: STAMP,
    height: STAMP,
    borderRadius: 30,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    transform: [{ rotate: '-4deg' }],
    // sama persis dengan APK: bayangan merah + garis gelap tipis di bagian bawah
    boxShadow: '0 14px 34px rgba(210,59,48,0.35), inset 0 -4px 0 rgba(0,0,0,0.12)',
  },
  stampText: { color: '#FFFFFF', fontSize: 40, lineHeight: 44, fontWeight: '900', fontFamily: jpFont, includeFontPadding: false },
  below: { position: 'absolute', top: STAMP / 2 + 22, width: 320, alignItems: 'center' },
  name: { fontFamily: fonts.extrabold, fontSize: 28, lineHeight: 34, letterSpacing: 0.3, color: colors.ink },
  tag: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.ink2, marginTop: 4, textAlign: 'center' },
  dots: { flexDirection: 'row', gap: 6, marginTop: 34 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.red },
});