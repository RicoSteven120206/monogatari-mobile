import { space } from '@/theme/index';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ProgressBar, Text } from '../atoms';
import { CloseButton, TopBar } from '../molecules';
import { ScreenTemplate } from './ScreenTemplate';

export type SessionTemplateProps = {
  title: string;
  onClose: () => void;
  progress?: number;       // 0..1; kosongkan untuk menyembunyikan bar
  right?: ReactNode;
  subheader?: ReactNode;   // misalnya pil mode kembali / bar per bagian simulasi
  footer?: ReactNode;
  scroll?: boolean;
  /** sembunyikan judul kecil (flashcard memakai label sendiri) */
  hideTitle?: boolean;
  children: ReactNode;
};

export function SessionTemplate({ title, onClose, progress, right, subheader, footer, scroll = true, hideTitle = false, children }: SessionTemplateProps) {
  return (
    <ScreenTemplate
      scroll={scroll}
      footer={footer}
      header={
        <View style={styles.header}>
          {progress !== undefined ? (
            <>
              <View style={styles.top}>
                <CloseButton onPress={onClose} />
                <ProgressBar value={progress} label="Kemajuan sesi" />
                {right}
              </View>
              {!hideTitle ? <Text variant="small" tone="muted" align="center">{title}</Text> : null}
            </>
          ) : (
            <TopBar title={title} backIcon="close" onBack={onClose} right={right} />
          )}
          {subheader}
        </View>
      }>
      {children}
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  header: { gap: space.sm },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
});