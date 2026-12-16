import { FLUENT_EMOJI, type FluentEmojiName } from '@/data/fluentEmoji';
import { memo } from 'react';
import { SvgXml } from 'react-native-svg';

export type FluentEmojiProps = {
  name: FluentEmojiName;
  size?: number;
};

export const FluentEmoji = memo(function FluentEmoji({ name, size = 32 }: FluentEmojiProps) {
  return <SvgXml xml={FLUENT_EMOJI[name]} width={size} height={size} />;
});