import React, { useEffect, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { formatLeft } from '@/services/menu/todayMenu';
import { radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/ThemeProvider';

type Props = {
  state: 'upcoming' | 'open' | 'closed' | 'empty';
  /** 'Lunch' */
  meal: string;
  /** the session's clock times, already formatted ('11:00 AM') */
  opens?: string;
  closes?: string;
  /** when ordering opens (upcoming) or closes (open), on this phone's clock: the pill counts down to it */
  until?: number;
  /** before opening, invite the customer to look at the menu (Home; the dish list already is the menu) */
  browseHint?: boolean;
};

const ICONS = { upcoming: 'time-outline', open: 'checkmark', closed: 'lock-closed-outline', empty: 'restaurant-outline' } as const;

const copy = ({ state, meal, opens, closes, browseHint }: Props): [title: string, detail: string | null] => {
  switch (state) {
    case 'upcoming':
      return [`Opens at ${opens}`, browseHint ? 'Browse the menu until then' : null];
    case 'open':
      return ['Open now', `Order before ${closes}`];
    case 'closed':
      return ['Closed for today', `Ordering ended at ${closes}`];
    default:
      return [`No ${meal.toLowerCase()} menu today`, null];
  }
};

/** Milliseconds to `until`, redrawn each time the minute shown changes. */
function useTimeLeft(until?: number): number {
  const [, tick] = useState(0);
  const left = until === undefined ? 0 : until - Date.now();
  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => tick((n) => n + 1), (left % 60_000) + 50);
    return () => clearTimeout(timer);
  });
  return left;
}

/** Whether the chosen meal can be ordered now, and if not, when. */
export function OrderingCard(props: Props) {
  const { state, meal, until } = props;
  const { color } = useTheme();
  const styles = useStyles();
  const { fontScale } = useWindowDimensions();
  const left = useTimeLeft(until);
  const [title, detail] = copy(props);
  const live = state === 'open' || state === 'upcoming';
  const pill = live && left > 0 ? (state === 'open' ? `${formatLeft(left)} left` : `in ${formatLeft(left)}`) : null;

  return (
    <View style={styles.card} accessible accessibilityLabel={[meal, title, pill, detail].filter(Boolean).join(', ')}>
      <View style={[styles.disc, !live && styles.quietDisc]}>
        <Ionicons name={ICONS[state]} size={20} color={live ? color.onChip : color.muted} />
      </View>
      {/* the pill drops under the text when large text or a narrow phone leaves no room beside it */}
      <View style={styles.body}>
        <View style={[styles.text, { flexBasis: 132 * fontScale, minWidth: 132 * fontScale }]}>
          <AppText weight="bold">{title}</AppText>
          {detail ? (
            <AppText variant="secondary" tone="muted" style={{ marginTop: 2 }}>
              {detail}
            </AppText>
          ) : null}
        </View>
        {pill ? (
          <View style={styles.pill}>
            <AppText variant="micro" weight="bold" tone="onChip">
              {pill}
            </AppText>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const useStyles = makeStyles(({ color }) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + space.xs,
    marginHorizontal: space.md,
    marginBottom: space.md,
    padding: space.sm + space.xs,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.card,
  },
  disc: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.chip, alignItems: 'center', justifyContent: 'center' },
  quietDisc: { backgroundColor: color.field },
  body: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.sm, rowGap: space.xs + 2 },
  text: { flexGrow: 1, flexShrink: 1 },
  pill: { backgroundColor: color.chip, borderRadius: radius.tag, paddingHorizontal: space.sm, paddingVertical: space.xs },
}));
