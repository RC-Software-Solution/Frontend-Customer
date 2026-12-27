import React from 'react';
import { View } from 'react-native';
import { PlatformPressable } from 'expo-router/react-navigation';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/ThemeProvider';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

// outline when idle, filled when selected
const icons: Record<string, [IconName, IconName]> = {
  index: ['restaurant-outline', 'restaurant'],
  'order-status/index': ['time-outline', 'time'],
  'pending-payments/index': ['receipt-outline', 'receipt'],
  'notification/index': ['notifications-outline', 'notifications'],
  'profile/index': ['person-outline', 'person'],
};

const TabBarButton = ({
  onPress,
  onLongPress,
  isFocused,
  routeName,
  label,
  shortLabel = label,
  badge = 0,
}: {
  onPress: () => void;
  onLongPress: () => void;
  isFocused: boolean;
  routeName: string;
  /** Full name, read by screen readers. */
  label: string;
  /** The word shown under the icon. */
  shortLabel?: string;
  badge?: number;
}) => {
  const { color } = useTheme();
  const styles = useStyles();
  const [idle, active] = icons[routeName] ?? icons.index;
  return (
    <PlatformPressable
      android_ripple={{ borderless: false, color: 'transparent' }}
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={badge > 0 ? `${label}, ${badge} unread` : label}
      accessibilityState={{ selected: isFocused }}
      style={styles.item}
    >
      <View>
        <Ionicons
          name={isFocused ? active : idle}
          size={isFocused ? 30 : 22}
          color={isFocused ? color.onChip : color.muted}
        />
        {badge > 0 ? (
          <View
            style={styles.badge}
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
          >
            <AppText variant="micro" weight="bold" tone="onDanger" allowFontScaling={false}>
              {badge > 9 ? '9+' : String(badge)}
            </AppText>
          </View>
        ) : null}
      </View>
      {/* The current tab shows a larger icon alone: the screen's own title already names it */}
      {isFocused ? null : (
        <AppText variant="micro" weight="semibold" tone="muted" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
          {shortLabel}
        </AppText>
      )}
    </PlatformPressable>
  );
};

export default TabBarButton;

const useStyles = makeStyles(({ color }) => ({
  item: {
    flex: 1,
    alignSelf: 'stretch',
    minHeight: 56,
    // keeps the longest label inside the highlight, which is inset by space.xs
    paddingHorizontal: space.xs + 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: space.xs,
  },
  badge: {
    position: 'absolute',
    top: -space.xs,
    right: -space.sm - space.xs,
    minWidth: 16,
    height: 16,
    borderRadius: radius.tag,
    paddingHorizontal: space.xs,
    backgroundColor: color.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
