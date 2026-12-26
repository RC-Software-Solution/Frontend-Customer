import React from 'react';
import { ActivityIndicator, StyleProp, TouchableOpacity, ViewStyle } from 'react-native';
import { AppText, Tone } from './AppText';
import { Colors, radius, space } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

type Variant = 'primary' | 'secondary' | 'danger' | 'outline' | 'dangerOutline';

// Filled or outlined, never both. The outline is drawn in the label colour.
const looks: Record<Variant, { fill?: keyof Colors; tone: Tone & keyof Colors; outlined?: boolean }> = {
  primary: { fill: 'brand', tone: 'onBrand' },
  secondary: { tone: 'ink', outlined: true },
  outline: { tone: 'ink', outlined: true },
  danger: { fill: 'danger', tone: 'onDanger' },
  dangerOutline: { tone: 'danger', outlined: true },
};

export function AppButton({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { color } = useTheme();
  const { fill, tone, outlined } = looks[variant];
  const inert = disabled || loading;
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={inert}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: inert, busy: loading }}
      style={[
        {
          backgroundColor: fill ? color[fill] : 'transparent',
          ...(outlined ? { borderWidth: 1.5, borderColor: color[tone] } : null),
          paddingVertical: space.sm,
          paddingHorizontal: space.lg,
          borderRadius: radius.ctl,
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: 52,
          opacity: disabled ? 0.4 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={color[tone]} />
      ) : (
        <AppText variant="control" weight="bold" tone={tone} style={{ textAlign: 'center' }}>
          {title}
        </AppText>
      )}
    </TouchableOpacity>
  );
}
