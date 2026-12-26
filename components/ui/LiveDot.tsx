import React from 'react';
import { View } from 'react-native';
import { AppText } from './AppText';
import { space } from '@/theme';
import { makeStyles } from '@/theme/ThemeProvider';

/** A green dot and one line: ordering is open. */
export function LiveDot({ text }: { text: string }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <View style={styles.halo}>
        <View style={styles.dot} />
      </View>
      <AppText variant="caption" style={{ flexShrink: 1 }}>
        {text}
      </AppText>
    </View>
  );
}

const useStyles = makeStyles(({ color }) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginHorizontal: space.md + space.xs, marginBottom: space.md },
  halo: { width: 16, height: 16, borderRadius: 8, backgroundColor: `${color.brand}47`, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.brand },
}));
