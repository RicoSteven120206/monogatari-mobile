import { colors, radius, size, space } from '@/theme/index';
import type { ReactNode } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '../atoms';
import { TopBar } from '../molecules';

export type StoryTemplateProps = {
  title: string;
  onClose: () => void;
  right?: ReactNode;
  illustrationUrl?: string;
  scene?: ReactNode;       // ilustrasi bawaan (StoryScene) jika illustrationUrl kosong
  dialog: ReactNode;       // biasanya <DialogBox />
  /** porsi tinggi layar untuk kotak dialog (default 0,5 = setengah layar) */
  dialogRatio?: number;
};

export function StoryTemplate({ title, onClose, right, illustrationUrl, scene, dialog, dialogRatio = 0.5 }: StoryTemplateProps) {
  const { height } = useWindowDimensions();
  const dialogH = Math.max(330, Math.round(height * dialogRatio));
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.column}>
        <View style={styles.header}>
          <TopBar title={title} onBack={onClose} backIcon="close" right={right} />
        </View>
        <View style={styles.stage}>
          {illustrationUrl ? (
            <Image source={{ uri: illustrationUrl }} style={styles.image} resizeMode="cover" accessibilityIgnoresInvertColors />
          ) : scene ? (
            scene
          ) : (
            <View style={styles.placeholder}>
              <Text variant="small" tone="muted">latar + tokoh</Text>
            </View>
          )}
        </View>
        <SafeAreaView edges={['bottom']} style={[styles.dialog, { height: dialogH }]}>
          {dialog}
        </SafeAreaView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  column: { flex: 1, width: '100%', maxWidth: size.contentMax, alignSelf: 'center' },
  header: { paddingHorizontal: space.lg + 2, paddingTop: space.sm, paddingBottom: space.xs },
  stage: { flex: 1, marginHorizontal: space.lg + 2, marginTop: space.xs, marginBottom: space.md, borderRadius: radius.xl, overflow: 'hidden' },
  image: { flex: 1, borderRadius: radius.xl },
  placeholder: {
    flex: 1,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CFC6B6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialog: { backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
});