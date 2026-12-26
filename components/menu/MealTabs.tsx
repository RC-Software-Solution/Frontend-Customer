import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { space } from '@/theme';
import { makeStyles } from '@/theme/ThemeProvider';

type Tab<K extends string> = { key: K; label: string; hint: string };

/** Text tabs with a green underline on the chosen one; the hint says whether that meal is open. */
export function MealTabs<K extends string>({ tabs, selected, onSelect }: { tabs: Tab<K>[]; selected: K; onSelect: (key: K) => void }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      {tabs.map(({ key, label, hint }) => {
        const on = key === selected;
        return (
          <TouchableOpacity key={key} onPress={() => onSelect(key)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.tab, on && styles.on]}>
            <AppText weight={on ? 'bold' : 'regular'} tone={on ? 'ink' : 'muted'} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
              {label}
            </AppText>
            <AppText variant="micro" tone="muted" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
              {hint}
            </AppText>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(({ color }) => ({
  row: { flexDirection: 'row', gap: space.lg, marginHorizontal: space.md + space.xs, marginBottom: space.md, borderBottomWidth: 1, borderBottomColor: color.border },
  tab: { flexShrink: 1, minHeight: 52, justifyContent: 'center', paddingVertical: space.xs + 2, borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -1 },
  on: { borderBottomColor: color.brand },
}));
