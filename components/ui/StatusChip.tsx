import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { OrderStatus, radius, space } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

const labels: Record<OrderStatus, string> = {
  pending: 'Pending',
  preparing: 'Preparing',
  delivering: 'On the way',
  delivered: 'Delivered',
  completed: 'Completed',
  cancelled: 'Cancelled',
  delivery_failed: 'Delivery failed',
};

// `value` is a plain string because it comes from the server: a status added later must degrade to a
// neutral chip with its raw text, not crash the screen.
export function StatusChip({ value }: { value: string }) {
  const { status } = useTheme();
  const known = Object.prototype.hasOwnProperty.call(status, value);
  const { fg, bg } = known ? status[value as OrderStatus] : status.cancelled;
  return (
    <View style={[styles.chip, { backgroundColor: bg }]}>
      <View style={[styles.dot, { backgroundColor: fg }]} />
      <AppText variant="secondary" weight="bold" style={{ color: fg }}>
        {known ? labels[value as OrderStatus] : value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    borderRadius: radius.tag,
    paddingHorizontal: space.sm + 2,
    paddingVertical: space.xs,
  },
  dot: { width: 7, height: 7, borderRadius: 3.5 },
});
