import { View, LayoutChangeEvent } from 'react-native';
import { BottomTabBarProps } from 'expo-router/js-tabs';
import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius, shadow, space } from '@/theme';
import { makeStyles } from '@/theme/ThemeProvider';
import { TAB_BAR_GAP, TAB_BAR_HEIGHT } from '@/theme/layout';
import TabBarButton from '../tabBarButton/tabBarButton';

export function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const [dimensions, setDimensions] = useState<{ height: number; width: number } | null>(null);
  const buttonWidth = dimensions ? dimensions.width / state.routes.length : 0;
  const tabPositionX = useSharedValue(0);
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const unread = useSelector((s: RootState) => s.notices.unread);

  useEffect(() => {
    if (!dimensions) return;
    tabPositionX.value = withSpring(buttonWidth * state.index, { damping: 95, stiffness: 180 });
  }, [state.index, buttonWidth, dimensions]);

  const onTabbarLayout = (e: LayoutChangeEvent) => {
    const { height, width } = e.nativeEvent.layout;
    const first = dimensions === null;
    setDimensions({ height, width });
    if (first) {
      tabPositionX.value = (width / state.routes.length) * state.index;
    }
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tabPositionX.value }],
  }));

  return (
    <View
      onLayout={onTabbarLayout}
      style={[styles.tabbar, { bottom: insets.bottom + TAB_BAR_GAP }]}
    >
      {dimensions ? (
        <Animated.View
          style={[
            animatedStyle,
            styles.highlight,
            { width: buttonWidth - space.sm, height: dimensions.height - space.md },
          ]}
        />
      ) : null}
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label = options.title ?? route.name;
        const shortLabel = typeof options.tabBarLabel === 'string' ? options.tabBarLabel : label;
        const isFocused = state.index === index;

        const onPress = () => {
          tabPositionX.value = withSpring(buttonWidth * index, { damping: 95, stiffness: 180 });
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!isFocused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        return (
          <TabBarButton
            key={route.key}
            onPress={onPress}
            onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
            isFocused={isFocused}
            routeName={route.name}
            label={label}
            shortLabel={shortLabel}
            badge={route.name === 'notification/index' ? unread : 0}
          />
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(({ color }) => ({
  highlight: { position: 'absolute', marginHorizontal: space.xs, backgroundColor: color.chip, borderRadius: radius.ctl },
  tabbar: {
    position: 'absolute',
    left: space.md,
    right: space.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: color.surface,
    borderRadius: radius.card,
    // drawn over the edge, so it does not shift the tabs or the measured width
    outlineWidth: 1,
    outlineStyle: 'solid',
    outlineColor: color.border,
    height: TAB_BAR_HEIGHT,
    ...shadow.bar,
  },
}));
