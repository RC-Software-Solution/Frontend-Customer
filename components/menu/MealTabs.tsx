import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { space } from '@/theme';
import { makeStyles } from '@/theme/ThemeProvider';

type Tab<K extends string> = { key: K; label: string; open: boolean };

/** Text tabs with a green underline on the chosen one; a green dot marks a meal that is open now. */
export function MealTabs<K extends string>({ tabs, selected, onSelect }: { tabs: Tab<K>[]; selected: K; onSelect: (key: K) => void }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      {tabs.map(({ key, label, open }) => {
        const on = key === selected;
        return (
          <TouchableOpacity key={key} onPress={() => onSelect(key)} accessibilityRole="button" accessibilityLabel={open ? `${label}, open now` : label} accessibilityState={{ selected: on }} style={[styles.tab, on && styles.on]}>
            <AppText weight={on ? 'bold' : 'regular'} tone={on ? 'ink' : 'muted'} style={{ flexShrink: 1 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
              {label}
            </AppText>
            {open ? <View testID={`open-${key}`} style={styles.dot} /> : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(({ color }) => ({
  row: { flexDirection: 'row', gap: space.lg, marginHorizontal: space.md + space.xs, marginBottom: space.md, borderBottomWidth: 1, borderBottomColor: color.border },
  tab: { flexShrink: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -1 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.brandStrong },
  on: { borderBottomColor: color.brand },
}));
