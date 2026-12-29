import { View, TouchableOpacity, ScrollView, Alert, AppState } from 'react-native';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { router } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import { setMenu } from '@/store/menuSlice';
import { RootState } from '@/store';
import { menuService, useAuth } from '@/services';
import { useScreenFocusEffect } from '@/services/hooks/useScreenFocusEffect';
import { MealType, MEAL_TYPES, buildTabs, longDate, mealLabel, nextTransitionMs, startMeal } from '@/services/menu/todayMenu';
import { useScreenPadding, StatusBarScrim } from '@/components/ui/Screen';
import { AppText } from '@/components/ui/AppText';
import { ScreenTitle } from '@/components/ui/ScreenTitle';
import { MealTabs } from '@/components/menu/MealTabs';
import { MealOrderingCard } from '@/components/menu/MealOrderingCard';
import { PhotoCard } from '@/components/menu/PhotoCard';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { Ionicons } from '@expo/vector-icons';
import { space, radius, shadow } from '@/theme';
import { makeStyles, useTheme } from '@/theme/ThemeProvider';

const CART_FAB_SIZE = 56;

// A server and phone whose clocks differ by more than this are asked again after RECHECK_MS: one of them may be
// about to correct itself (a server just resumed from sleep), and a single bad reading must not stay on screen.
const CLOCK_DOUBT_MS = 60_000;
const RECHECK_MS = 5_000;

const HomeScreen = () => {
  const { color } = useTheme();
  const styles = useStyles();
  const { isAuthenticated } = useAuth();
  const [activeButton, setActiveButton] = useState<MealType>('breakfast');
  const [loading, setLoading] = useState(true);
  const hasLoaded = useRef(false);
  const alerted = useRef(false); // the failure alert shows once per outage, so a retry that fails again is not met by a second popup
  const [loadError, setLoadError] = useState<unknown>(null);

  const padding = useScreenPadding({ tabBar: true, gutters: false });
  const dispatch = useDispatch();
  const cartCount = useSelector((state: RootState) => state.cart.items.reduce((acc, item) => acc + item.quantity, 0));
  // kept in the store so the Menu list screen follows the same refreshes
  const { menu, clockAhead } = useSelector((state: RootState) => state.menu);

  // What each meal tab shows is decided by the server (today's date in Sri Lanka, each
  // session upcoming/open/closed). Other days are never shown.
  const tabs = useMemo(() => (menu ? buildTabs(menu) : null), [menu]);

  const loadMenuData = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    try {
      // spinner only for the first load; later refreshes update quietly
      if (!hasLoaded.current) setLoading(true);
      const sentAt = Date.now();
      const today = await menuService.getTodaysMenu();
      // only the first load picks the meal; after that it is the customer's choice
      if (!hasLoaded.current) setActiveButton(startMeal(today));
      dispatch(setMenu(today, sentAt));
      hasLoaded.current = true;
      alerted.current = false;
      setLoadError(null);
    } catch (error) {
      console.error('Failed to load menu data:', error);
      if (!hasLoaded.current) {
        setLoadError(error);
        if (!alerted.current) Alert.alert('Error', 'Failed to load menu items. Please try again.');
        alerted.current = true;
      }
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, dispatch]);

  // Refresh when this screen is focused (also runs on first mount)
  useScreenFocusEffect(
    useCallback(() => {
      loadMenuData();
    }, [loadMenuData])
  );

  // ...when the app returns from the background (the day may have changed overnight)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && loadMenuData());
    return () => sub.remove();
  }, [loadMenuData]);

  // ...and exactly when a session opens/closes or the day rolls over, so nothing goes stale on screen
  useEffect(() => {
    if (!menu) return;
    const ms = nextTransitionMs(menu, Date.now() + clockAhead);
    if (ms === null) return;
    const timer = setTimeout(loadMenuData, Math.min(ms, 2 ** 31 - 1) + 1000);
    return () => clearTimeout(timer);
  }, [menu, clockAhead, loadMenuData]);

  // ...and once more when the clock difference is large and new; a second reading that agrees is believed
  const believedAhead = useRef(0);
  useEffect(() => {
    if (!menu || Math.abs(clockAhead - believedAhead.current) <= CLOCK_DOUBT_MS) return;
    const timer = setTimeout(() => {
      believedAhead.current = clockAhead;
      loadMenuData();
    }, RECHECK_MS);
    return () => clearTimeout(timer);
  }, [menu, clockAhead, loadMenuData]);

  const openMenu = (kind: 'veg' | 'nonveg') => router.push({ pathname: '/(routes)/menu', params: { meal: activeButton, kind } });

  const renderContent = () => {
    if (loading) {
      // the Home layout drawn in bars: heading, tab row, two photo cards
      return (
        <SkeletonGroup>
          <View style={{ marginTop: padding.paddingTop, marginHorizontal: space.md + space.xs }}>
            <Skeleton width={220} height={34} />
          </View>
          <View style={{ marginVertical: space.lg, marginHorizontal: space.md + space.xs }}>
            <Skeleton width="80%" height={36} />
          </View>
          <View style={{ gap: space.md, marginHorizontal: space.md }}>
            <Skeleton width="100%" height={186} radius={radius.card} />
            <Skeleton width="100%" height={186} radius={radius.card} />
          </View>
        </SkeletonGroup>
      );
    }

    if (!isAuthenticated) {
      return (
        <View style={styles.loadingContainer}>
          <AppText variant="body" tone="brand" weight="semibold" style={styles.loadingText}>
            Please log in to view menu items
          </AppText>
        </View>
      );
    }

    if (!tabs) {
      return (
        <View style={styles.loadingContainer}>
          <ErrorState title="Couldn't load the menu" error={loadError} onRetry={loadMenuData} />
        </View>
      );
    }

    const tab = tabs[activeButton];

    return (
      <View style={{ paddingTop: padding.paddingTop }}>
        <ScreenTitle eyebrow={menu ? longDate(menu.date) : undefined} title="RC Caterings" />
        <MealTabs
          tabs={MEAL_TYPES.map((meal) => ({ key: meal, label: mealLabel(meal), open: tabs[meal].state === 'open' }))}
          selected={activeButton}
          onSelect={setActiveButton}
        />

        <MealOrderingCard meal={activeButton} browseHint />

        {tab.state === 'empty' ? null : (
          <View style={{ gap: space.md }}>
            <PhotoCard
              title="Vegetarian"
              count={tab.veg.length}
              photo={require('../../../assets/veg-band.jpg')}
              onPress={() => openMenu('veg')}
              accessibilityLabel="Open Vegetarian Items"
            />
            <PhotoCard
              title="Non-Vegetarian"
              count={tab.nonVeg.length}
              photo={require('../../../assets/nonveg-band.jpg')}
              onPress={() => openMenu('nonveg')}
              accessibilityLabel="Open Non-Vegetarian Items"
            />
          </View>
        )}
      </View>
    );
  };

  return (
    <GestureHandlerRootView style={styles.page}>
      {/* Extra bottom room (FAB height + gap) so the last row can scroll clear of the cart button */}
      <ScrollView
        contentContainerStyle={{ paddingBottom: padding.paddingBottom + CART_FAB_SIZE + space.lg }}
        showsVerticalScrollIndicator={false}
      >
        {renderContent()}
      </ScrollView>
      <StatusBarScrim background={color.bg} />
      <TouchableOpacity
        style={[styles.cart, { bottom: padding.paddingBottom - space.xs }]}
        onPress={() => router.push('/(routes)/cart')}
        accessibilityRole="button"
        accessibilityLabel={cartCount > 0 ? `View cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}` : 'View cart'}
      >
        <Ionicons name="cart-outline" size={28} color={color.onBrand} />
        {cartCount > 0 ? (
          <View style={styles.cartBadge}>
            <AppText variant="micro" weight="bold" tone="onInk">
              {cartCount}
            </AppText>
          </View>
        ) : null}
      </TouchableOpacity>
    </GestureHandlerRootView>
  );
};

const useStyles = makeStyles(({ color }) => ({
  page: { flex: 1, backgroundColor: color.bg },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 100 },
  loadingText: { marginTop: 10 },
  cart: {
    position: 'absolute',
    right: space.md,
    width: CART_FAB_SIZE,
    height: CART_FAB_SIZE,
    borderRadius: CART_FAB_SIZE / 2,
    backgroundColor: color.brand,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.bar,
  },
  cartBadge: {
    position: 'absolute',
    top: -space.xs,
    right: -space.xs,
    minWidth: 24,
    paddingHorizontal: space.xs + 2,
    paddingVertical: 2,
    borderRadius: radius.tag,
    backgroundColor: color.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));

export default HomeScreen;
