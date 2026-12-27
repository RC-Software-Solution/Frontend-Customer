import React, { useCallback, useMemo, useState } from 'react';
import { View, FlatList, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '@/store';
import { addToCart, clearCart } from '@/store/cartSlice';
import { FoodItem } from '@/services/types/api.types';
import { MealType, MEAL_TYPES, buildTabs, formatClock, mealLabel } from '@/services/menu/todayMenu';
import { DishSheet } from '@/components/menu/DishSheet';
import { MealOrderingCard } from '@/components/menu/MealOrderingCard';
import MenuRow from '@/components/menu/MenuRow';
import { useScreenPadding } from '@/components/ui/Screen';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { BackRow } from '@/components/ui/BackRow';
import { ScreenTitle } from '@/components/ui/ScreenTitle';
import { radius, space } from '@/theme';
import { makeStyles } from '@/theme/ThemeProvider';

type Param = string | string[] | undefined;

const MenuListScreen = (params: { meal: Param; kind: Param }) => {
  // route params come from links too: a missing, repeated or unknown value falls back instead of crashing
  const first = (p: Param) => (Array.isArray(p) ? p[0] : p);
  const rawMeal = first(params.meal);
  const meal: MealType = MEAL_TYPES.includes(rawMeal as MealType) ? (rawMeal as MealType) : 'breakfast';
  const kind = first(params.kind) === 'nonveg' ? 'nonveg' : 'veg';

  const styles = useStyles();
  const padding = useScreenPadding({ gutters: false });
  const dispatch = useDispatch();
  const cartItems = useSelector((state: RootState) => state.cart.items);
  // Home keeps this current (focus, AppState and session-transition refreshes), so the list follows it live
  const menu = useSelector((state: RootState) => state.menu.menu);
  const tab = useMemo(() => (menu ? buildTabs(menu)[meal] : null), [menu, meal]);

  const veg = kind === 'veg';
  const items = (veg ? tab?.veg : tab?.nonVeg) ?? [];
  const totalQuantity = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const totalAmount = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

  const handleAdd = useCallback(
    (foodItem: FoodItem, onAdded?: () => void) => {
      if (!tab?.orderable) return;
      const item = {
        id: String(foodItem.id),
        food_item_id: foodItem.id,
        name: foodItem.name,
        price: parseFloat(foodItem.price),
        quantity: 1,
        image: foodItem.image_url ? { uri: foodItem.image_url } : require('../../assets/plate.jpeg'),
        meal_type: (veg ? 'veg' : 'non-veg') as 'veg' | 'non-veg',
        meal_time: meal,
        description: foodItem.description,
        // the session's own date (today), sent as the order's target_date
        session_date: tab.sessionDate,
      };

      // one meal per order: a dish from another meal replaces the cart, after asking
      const other = cartItems.find((i) => i.meal_time !== meal);
      if (!other) {
        dispatch(addToCart(item));
        onAdded?.();
        return;
      }
      Alert.alert(
        'Start a new cart?',
        `Your cart has ${mealLabel(other.meal_time as MealType)} items. An order can only hold one meal, so adding this will clear it.`,
        [
          { text: 'Keep cart', style: 'cancel' },
          {
            text: 'Start new cart',
            onPress: () => {
              dispatch(clearCart());
              dispatch(addToCart(item));
              onAdded?.();
            },
          },
        ]
      );
    },
    [tab, veg, meal, cartItems, dispatch]
  );

  // The dish whose details are up. It stays set while the panel fades out, and is looked up so it follows a menu refresh.
  const [openId, setOpenId] = useState<number | null>(null);
  const [sheetUp, setSheetUp] = useState(false);
  const opened = items.find((i) => i.id === openId);
  const openDish = useCallback((food: FoodItem) => {
    setOpenId(food.id);
    setSheetUp(true);
  }, []);
  const addFromRow = useCallback((food: FoodItem) => handleAdd(food), [handleAdd]);
  const session = menu?.sessions[meal];
  const unavailable = tab?.orderable ? null : session?.state === 'upcoming' ? `Opens at ${formatClock(session.start_time)}` : 'Closed for today';

  const quantityOf = (food: FoodItem) =>
    cartItems.find((i) => i.name === food.name && i.meal_time === meal)?.quantity ?? 0;

  return (
    <View style={[styles.container, { paddingTop: padding.paddingTop }]}>
      <BackRow onPress={() => router.back()} />
      <ScreenTitle title={`${veg ? 'Vegetarian' : 'Non-Vegetarian'} Items (${items.length})`} />
      <AppText variant="caption" tone="muted" style={styles.sub}>
        {mealLabel(meal)}, today
      </AppText>

      <MealOrderingCard meal={meal} />

      {menu === null ? (
        <View style={styles.empty}>
          <EmptyState
            tone="error"
            icon="restaurant-outline"
            title="Menu not loaded"
            message="Open Home to load today's menu."
            actionLabel="Go to Home"
            onAction={() => router.replace('/(tabs)')}
          />
        </View>
      ) : (
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <MenuRow item={item} quantity={quantityOf(item)} orderable={!!tab?.orderable} onAdd={addFromRow} onOpen={openDish} />
        )}
        ItemSeparatorComponent={Separator}
        ListEmptyComponent={
          <View style={styles.empty}>
            <EmptyState icon="restaurant-outline" title="No items" />
          </View>
        }
      />
      )}

      {opened ? (
        <DishSheet
          visible={sheetUp}
          item={opened}
          quantity={quantityOf(opened)}
          unavailable={unavailable}
          onAdd={() => handleAdd(opened, () => setSheetUp(false))}
          onClose={() => setSheetUp(false)}
        />
      ) : null}

      {totalQuantity > 0 ? (
        <View style={{ paddingHorizontal: space.md, paddingTop: space.sm, paddingBottom: padding.paddingBottom }}>
          <TouchableOpacity
            style={styles.bar}
            onPress={() => router.push('/(routes)/cart')}
            accessibilityRole="button"
            accessibilityLabel={`View cart (${totalQuantity}) Rs. ${totalAmount.toFixed(2)}`}
          >
            <View style={styles.disc}>
              <AppText variant="caption" weight="bold" tone="onBrand" numberOfLines={1} adjustsFontSizeToFit>
                {totalQuantity}
              </AppText>
            </View>
            <AppText weight="bold" tone="onInk" style={{ flex: 1 }}>
              View cart
            </AppText>
            <AppText variant="price" weight="bold" tone="onInk" numberOfLines={1}>
              {`Rs. ${totalAmount.toFixed(2)}`}
            </AppText>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
};

const Separator = () => <View style={useStyles().separator} />;

const useStyles = makeStyles(({ color }) => ({
  container: { flex: 1, backgroundColor: color.bg },
  sub: { marginTop: -space.sm, marginHorizontal: space.md + space.xs, marginBottom: space.md },
  separator: { height: 1, backgroundColor: color.border },
  list: { paddingHorizontal: space.md + space.xs, paddingBottom: space.md },
  empty: { marginTop: space.xl },
  bar: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
    paddingLeft: space.sm + 2,
    paddingRight: space.md,
    borderRadius: radius.ctl,
    backgroundColor: color.ink,
  },
  disc: { width: 32, height: 32, borderRadius: 16, backgroundColor: color.brand, alignItems: 'center', justifyContent: 'center' },
}));

export default MenuListScreen;
