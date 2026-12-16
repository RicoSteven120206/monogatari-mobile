import { radius, space } from '@/theme/index';
import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../atoms';
import { TopBar } from '../molecules';
import { ScreenTemplate } from './ScreenTemplate';

export type StoryTemplateProps = {
  title: string;
  onClose: () => void;
  right?: ReactNode;
  illustrationUrl?: string;
  scene?: ReactNode;       // v4.6: ilustrasi bawaan (StoryScene) jika illustrationUrl kosong
  onNext: () => void;
  dialog: ReactNode;       // biasanya <DialogBox />
};

export function StoryTemplate({ title, onClose, right, illustrationUrl, scene, onNext, dialog }: StoryTemplateProps) {
  return (
    <ScreenTemplate scroll={false} gap={0} header={<TopBar title={title} onBack={onClose} backIcon="close" right={right} />}>
      <Pressable style={styles.stage} onPress={onNext} accessibilityRole="button" accessibilityLabel="Dialog berikutnya">
        {illustrationUrl ? (
          <Image source={{ uri: illustrationUrl }} style={styles.image} resizeMode="contain" accessibilityIgnoresInvertColors />
        ) : scene ? (
          scene
        ) : (
          <View style={styles.placeholder}>
            <Text variant="small" tone="muted">latar + tokoh</Text>
          </View>
        )}
      </Pressable>
      <View style={styles.dialog}>{dialog}</View>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, marginBottom: space.md },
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
  dialog: { marginHorizontal: -(space.lg + 2), marginBottom: -space.xxl, borderRadius: 0, overflow: 'hidden' },
});