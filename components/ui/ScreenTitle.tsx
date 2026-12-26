import React from 'react';
import { View } from 'react-native';
import { AppText } from './AppText';
import { space } from '@/theme';

/** The screen's one big title, with at most one small caps line above it. */
export function ScreenTitle({ eyebrow, title, center = false }: { eyebrow?: string; title: string; center?: boolean }) {
  return (
    <View style={{ marginHorizontal: space.md + space.xs, marginBottom: space.sm + space.xs, alignItems: center ? 'center' : 'flex-start' }}>
      {eyebrow ? (
        <AppText variant="eyebrow" weight="bold" tone="muted" style={{ marginBottom: space.xs }}>
          {eyebrow}
        </AppText>
      ) : null}
      <AppText variant="title" weight="bold" accessibilityRole="header">
        {title}
      </AppText>
    </View>
  );
}
