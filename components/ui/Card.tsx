import React from 'react';
import { View, ViewProps } from 'react-native';
import { radius, space } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

// A hairline, not a shadow.
export function Card({ style, ...rest }: ViewProps) {
  const { color } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: color.surface,
          borderRadius: radius.card,
          borderWidth: 1,
          borderColor: color.border,
          padding: space.md,
          marginBottom: space.sm + 2,
          elevation: 0,
        },
        style,
      ]}
      {...rest}
    />
  );
}
