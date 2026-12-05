import { space } from '@/theme/index';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ProgressBar } from '../atoms';
import { TopBar } from '../molecules';
import { ScreenTemplate } from './ScreenTemplate';

export type SessionTemplateProps = {
  title: string;
  onClose: () => void;
  progress?: number;       // 0..1; kosongkan untuk menyembunyikan bar
  right?: ReactNode;
  subheader?: ReactNode;   // misalnya bar per bagian simulasi
  footer?: ReactNode;
  scroll?: boolean;
  children: ReactNode;
};

export function SessionTemplate({ title, onClose, progress, right, subheader, footer, scroll = true, children }: SessionTemplateProps) {
  return (
    <ScreenTemplate
      scroll={scroll}
      footer={footer}
      header={
        <View style={styles.header}>
          <TopBar title={title} backIcon="close" onBack={onClose} right={right} />
          {progress !== undefined ? <ProgressBar value={progress} label="Kemajuan sesi" /> : null}
          {subheader}
        </View>
      }>
      {children}
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  header: { gap: space.sm },
});