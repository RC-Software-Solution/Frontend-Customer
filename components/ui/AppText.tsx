import React from 'react';
import { Text, TextProps } from 'react-native';
import { Colors, type, typeDetail } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

const tones = {
  ink: 'ink',
  muted: 'muted',
  subtle: 'subtle',
  brand: 'brandStrong', // text-safe green; the fill green fails contrast on a light ground
  danger: 'danger',
  inverse: 'brandInk', // over a photo
  onInk: 'onInk',
  onDanger: 'onDanger',
  onBrand: 'onBrand',
  onChip: 'onChip',
  onTotalCard: 'onTotalCard',
  totalCardSub: 'totalCardSub',
  note: 'noteFg',
} as const satisfies Record<string, keyof Colors>;

// One family, three files. Do not pass fontWeight: on Android a custom family plus fontWeight fake-bolds.
export const families = {
  regular: 'Inter_400Regular',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export type Tone = keyof typeof tones;

type AppTextProps = TextProps & {
  variant?: keyof typeof type;
  tone?: Tone;
  weight?: keyof typeof families;
};

export function AppText({
  variant = 'body',
  tone = 'ink',
  weight = 'regular',
  style,
  ...rest
}: AppTextProps) {
  const { color } = useTheme();
  return (
    <Text
      style={[{ fontSize: type[variant], ...typeDetail[variant], color: color[tones[tone]], fontFamily: families[weight] }, style]}
      {...rest}
    />
  );
}
