import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from './AppText';
import { radius } from '@/theme';
import { makeStyles, useTheme } from '@/theme/ThemeProvider';

/** − quantity +, in one 48-high box. `filled` is the green one that replaces an Add button. */
export function Stepper({
  name,
  quantity,
  onDecrease,
  onIncrease,
  filled = false,
}: {
  /** the dish, for screen readers */
  name: string;
  quantity: number;
  onDecrease: () => void;
  onIncrease: () => void;
  filled?: boolean;
}) {
  const { color } = useTheme();
  const styles = useStyles();
  const icon = filled ? color.onBrand : color.brandStrong;
  return (
    <View style={[styles.box, filled && styles.filled]}>
      <TouchableOpacity onPress={onDecrease} style={styles.button} accessibilityRole="button" accessibilityLabel={`Decrease quantity of ${name}`}>
        <Ionicons name="remove" size={20} color={icon} />
      </TouchableOpacity>
      <AppText weight="bold" tone={filled ? 'onBrand' : 'ink'} style={styles.quantity}>
        {quantity}
      </AppText>
      <TouchableOpacity onPress={onIncrease} style={styles.button} accessibilityRole="button" accessibilityLabel={`Increase quantity of ${name}`}>
        <Ionicons name="add" size={20} color={icon} />
      </TouchableOpacity>
    </View>
  );
}

const useStyles = makeStyles(({ color }) => ({
  // The hairline is an outline over the box, not a border inside it: the buttons keep their full 48.
  box: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', height: 48, borderRadius: radius.ctl, outlineWidth: 1, outlineOffset: -1, outlineColor: color.border, outlineStyle: 'solid' },
  filled: { backgroundColor: color.brand, outlineWidth: 0 },
  button: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  quantity: { minWidth: 20, textAlign: 'center' },
}));
