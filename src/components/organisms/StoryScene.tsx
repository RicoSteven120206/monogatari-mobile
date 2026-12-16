import { colors, fonts } from '@/theme/index';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { Text } from '../atoms';

export type SceneKind = 'asrama' | 'kota' | 'kerja';

export type StorySceneProps = {
  title: string;
  speakers: string[];      // urutan tokoh (kiri, kanan)
  speaking?: string;       // nama tokoh yang sedang bicara
};

/** Tebak latar dari judul cerita. Admin tetap bisa mengganti dengan illustrationUrl. */
export function sceneFor(title: string): SceneKind {
  const t = title.toLowerCase();
  if (/(asrama|kamar|pagi|rumah)/.test(t)) return 'asrama';
  if (/(kerja|pabrik|kantor|rekan|istirahat)/.test(t)) return 'kerja';
  return 'kota';
}

const WALL: Record<SceneKind, string> = { asrama: '#FBEFE2', kerja: '#EEF1F6', kota: '#DDEEFA' };
const SKIN = ['#F2C9A5', '#E7B48C'];
const HAIR = ['#2B2B38', '#3B2A22'];
const SHIRT = ['#2D5BB8', '#D23B30'];

function Person({ x, i, active }: { x: number; i: number; active: boolean }) {
  return (
    <G opacity={active ? 1 : 0.5} transform={`translate(${x} ${active ? 108 : 113}) scale(0.8)`}>
      {/* badan */}
      <Path d="M-34 240 C-34 190 -22 170 0 170 C22 170 34 190 34 240 Z" fill={SHIRT[i % 2]} />
      <Rect x={-8} y={150} width={16} height={24} rx={6} fill={SKIN[i % 2]} />
      {/* rambut panjang (tokoh kedua) di belakang kepala */}
      {i % 2 === 1 ? <Path d="M-38 168 C-48 84 48 84 38 168 Z" fill={HAIR[1]} /> : null}
      {/* kepala */}
      <Circle cx={0} cy={128} r={30} fill={SKIN[i % 2]} />
      {i % 2 === 0 ? (
        <Path d="M-31 124 C-31 92 31 92 31 124 C24 108 -24 108 -31 124 Z" fill={HAIR[0]} />
      ) : (
        <Path d="M-31 122 C-30 90 30 90 31 122 C20 108 6 106 0 114 C-8 106 -22 108 -31 122 Z" fill={HAIR[1]} />
      )}
      <Circle cx={-10} cy={130} r={3} fill="#1C2136" />
      <Circle cx={10} cy={130} r={3} fill="#1C2136" />
      <Path d={active ? 'M-8 142 Q0 150 8 142' : 'M-7 144 L7 144'} stroke="#1C2136" strokeWidth={2.4} fill="none" strokeLinecap="round" />
    </G>
  );
}

function Background({ kind }: { kind: SceneKind }) {
  if (kind === 'asrama') {
    return (
      <G>
        <Rect x={0} y={0} width={320} height={240} fill="#FBEFE2" />
        <Rect x={0} y={188} width={320} height={52} fill="#E9D3B9" />
        {/* jendela pagi */}
        <Rect x={112} y={26} width={96} height={76} rx={6} fill="#CDE6F7" stroke="#C9AE8D" strokeWidth={5} />
        <Circle cx={182} cy={52} r={14} fill="#FFD66B" />
        <Path d="M160 26 L160 102 M112 64 L208 64" stroke="#C9AE8D" strokeWidth={4} />
        {/* tempat tidur & payung */}
        <Rect x={232} y={140} width={78} height={50} rx={6} fill="#FFFFFF" stroke="#E0CDB6" strokeWidth={2} />
        <Rect x={232} y={132} width={30} height={14} rx={5} fill="#F2B8B3" />
        <Path d="M30 150 Q48 120 66 150 Z" fill="#D23B30" />
        <Path d="M48 150 L48 188" stroke="#7A5C40" strokeWidth={3} />
      </G>
    );
  }
  if (kind === 'kerja') {
    return (
      <G>
        <Rect x={0} y={0} width={320} height={240} fill="#EEF1F6" />
        <Rect x={0} y={188} width={320} height={52} fill="#CBD2DE" />
        <Rect x={20} y={40} width={120} height={70} rx={6} fill="#FFFFFF" stroke="#B8C1D1" strokeWidth={3} />
        <Path d="M32 60 H128 M32 76 H110 M32 92 H120" stroke="#D6DCE6" strokeWidth={5} strokeLinecap="round" />
        <Rect x={200} y={110} width={100} height={80} rx={6} fill="#F6C343" />
        <Rect x={212} y={122} width={76} height={18} rx={4} fill="#FFFFFF" opacity={0.7} />
      </G>
    );
  }
  return (
    <G>
      <Rect x={0} y={0} width={320} height={240} fill="#DDEEFA" />
      <Circle cx={262} cy={42} r={18} fill="#FFFFFF" opacity={0.8} />
      <Rect x={14} y={70} width={60} height={120} fill="#B9C7DA" />
      <Rect x={84} y={96} width={48} height={94} fill="#C9D4E4" />
      <Rect x={226} y={84} width={70} height={106} fill="#B9C7DA" />
      {/* gerbang merah khas Jepang */}
      <Path d="M138 70 H222 M144 84 H216" stroke="#D23B30" strokeWidth={8} strokeLinecap="round" />
      <Path d="M152 70 V190 M208 70 V190" stroke="#D23B30" strokeWidth={7} />
      <Rect x={0} y={188} width={320} height={52} fill="#C8CDD6" />
    </G>
  );
}

export function StoryScene({ title, speakers, speaking }: StorySceneProps) {
  const kind = sceneFor(title);
  const [left, right] = [speakers[0], speakers[1]];
  return (
    <View style={styles.wrap} accessibilityLabel={`Ilustrasi: ${speakers.join(' dan ')}`}>
      {/* kanvas potret 240×300; sisi kiri/kanan boleh terpotong di HP sempit, tokoh tetap di area aman (x 24–216) */}
      <Svg width="100%" height="100%" viewBox="0 0 240 300" preserveAspectRatio="xMidYMax slice">
        <Rect x={0} y={0} width={240} height={300} fill={WALL[kind]} />
        <G transform="translate(-40 60)">
          <Background kind={kind} />
        </G>
        {left ? <Person x={78} i={0} active={!speaking || speaking === left} /> : null}
        {right ? <Person x={162} i={1} active={!speaking || speaking === right} /> : null}
      </Svg>
      {speaking ? (
        <View style={[styles.name, speaking === right ? { right: 14 } : { left: 14 }]}>
          <Text variant="small" color="#FFFFFF" style={{ fontFamily: fonts.bold }}>{speaking}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.muted },
  name: { position: 'absolute', top: 12, backgroundColor: 'rgba(28,33,54,0.85)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
});