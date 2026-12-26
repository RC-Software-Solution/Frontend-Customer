import React, { useState, useEffect, useRef } from 'react';
import { View, FlatList, Image, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useNavigation } from 'expo-router';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@/store';
import { updateQuantity, removeItem, clearCart } from '@/store/cartSlice';
import { orderService, authService } from '@/services';
import { useScreenPadding } from '@/components/ui/Screen';
import { AppButton } from '@/components/ui/AppButton';
import { Card } from '@/components/ui/Card';
import { AppText } from '@/components/ui/AppText';
import { colomboToday } from '@/services/menu/todayMenu';
import { classifyCheckoutError, checkoutNotice } from '@/services/utils/checkout-errors';
import { logApiError } from '@/services/utils/log';
import { BackRow } from '@/components/ui/BackRow';
import { ScreenTitle } from '@/components/ui/ScreenTitle';
import { Stepper } from '@/components/ui/Stepper';
import { radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/ThemeProvider';

// Helper function to normalize meal_type
const normalizeMealType = (mealType: string): 'veg' | 'non-veg' | 'other' => {
  const lowerCase = mealType.toLowerCase();
  if (lowerCase === 'veg') return 'veg';
  if (lowerCase === 'nonveg' || lowerCase === 'non-veg') return 'non-veg';
  return 'other'; // Fallback for safety
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// '2026-10-11' -> '11 Oct'
const shortDate = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;

const CartScreen = () => {
  const { color } = useTheme();
  const styles = useStyles();
  const padding = useScreenPadding({ gutters: false });
  const cartItems = useSelector((state: RootState) => state.cart.items);
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const [user, setUser] = useState<{ id: string; address: string } | null>(null);
  const [notice, setNotice] = useState<{ message: string; action?: { label: string; onPress: () => void } } | null>(null);
  const placing = useRef(false); // set before the await: state would lag a fast second tap
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const currentUser = await authService.getCurrentUser();
        if (currentUser?.id) {
          setUser({ id: currentUser.id, address: currentUser.address?.trim() || '' });
        } else {
          setUser(null);
        }
      } catch {
        setUser(null);
      }
    };
    loadUser();
  }, []);

  const handleLocalQuantityUpdate = (id: string, action: 'increase' | 'decrease') => {
    dispatch(updateQuantity({ id, type: action }));
  };

  const handleLocalRemoveItem = (id: string) => {
    dispatch(removeItem(id));
  };

  const totalAmount = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const totalQuantity = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const meal = cartItems[0]?.meal_time;
  const sessionDate = (cartItems[0] as any)?.session_date as string | undefined;
  const count = `${totalQuantity} ${totalQuantity === 1 ? 'item' : 'items'}`;
  const when = !sessionDate ? '' : sessionDate === colomboToday() ? ', delivered today' : `, ${shortDate(sessionDate)}`;

const handleConfirmOrder = async () => {
  if (placing.current) return;
  setNotice(null); // a refusal's banner lasts until the next try
  if (!user?.id) {
    Alert.alert('Error', 'Please log in to place an order.');
    return;
  }

  if (cartItems.length === 0) {
    Alert.alert('Error', 'Your cart is empty.');
    return;
  }

  // Ensure all items have the same meal_time
  const mealTime = cartItems[0].meal_time;
  const allSameMealTime = cartItems.every((item) => item.meal_time === mealTime);
  if (!allSameMealTime) {
    Alert.alert('Error', 'All items in the cart must have the same meal time.');
    return;
  }

  // Validate meal_time
  const validMealTimes = ['breakfast', 'lunch', 'dinner'];
  if (!validMealTimes.includes(mealTime)) {
    Alert.alert('Error', `Invalid meal time: ${mealTime}. Please select breakfast, lunch, or dinner.`);
    return;
  }

  // Determine target date using effective session date captured from menu
  const getLocalISODate = () => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  // Prefer the session_date saved on cart items; fallback to local today
  const effectiveSessionDate = (cartItems[0] as any)?.session_date || getLocalISODate();
  const targetDate = effectiveSessionDate;

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const nowLocal = new Date();
  const stamp = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2,'0')}-${String(nowLocal.getDate()).padStart(2,'0')} ${String(nowLocal.getHours()).padStart(2,'0')}:${String(nowLocal.getMinutes()).padStart(2,'0')}:${String(nowLocal.getSeconds()).padStart(2,'0')}`;
  console.log('Order details - tz:', tz, 'now_local:', stamp, 'meal_time:', mealTime, 'target_date:', targetDate);

  const orderData = {
    customer_id: user.id,
    items: cartItems.map((item) => ({
      food_item_id: (item as any).food_item_id,
      quantity: item.quantity,
      food_name: item.name,
      food_description: item.description || 'No description',
      meal_time: mealTime,
      meal_type: normalizeMealType(item.meal_type),
      price: item.price,
    })),
    total_price: totalAmount,
    meal_time: mealTime,
    target_date: targetDate, // Add target_date to match backend expectations
  };

  console.log('Order data sent:', JSON.stringify(orderData, null, 2));
  console.log('Current time (local):', stamp, '| Current time (ISO):', new Date().toISOString());

  const attemptOrder = async (retry = false) => {
    try {
      const response = await orderService.createOrder(orderData);
      setNotice(null);
      Alert.alert('Success', `Order placed successfully! Order ID: ${response.order_id}`);
      dispatch(clearCart());
      router.push('/(tabs)');
    } catch (error: any) {
      const issue = classifyCheckoutError(error);
      logApiError('Error creating order:', error);
      const shown = checkoutNotice(issue, error?.message);

      if (issue === 'server' && !retry) {
        Alert.alert(
          'Error',
          'Something went wrong on the server. Would you like to retry the order?',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Retry', onPress: () => attemptOrder(true) },
          ]
        );
      } else {
        // 'placing': an earlier tap's order is still going through. Not an error, so not titled as one.
        Alert.alert(issue === 'placing' ? 'Order in progress' : 'Error', shown.alert);
      }
      if (shown.banner) {
        const next = shown.action;
        setNotice({ message: shown.banner, action: next && { label: next.label, onPress: () => router.push(next.route) } });
      }
    }
  };

  placing.current = true;
  setBusy(true);
  try {
    await attemptOrder();
  } finally {
    placing.current = false;
    setBusy(false);
  }
};
  return (
    <View style={[styles.container, { paddingTop: padding.paddingTop }]}>
      <BackRow onPress={() => navigation.goBack()} />
      <ScreenTitle eyebrow={meal ? meal.charAt(0).toUpperCase() + meal.slice(1) : undefined} title="My cart" />
      {meal ? (
        <AppText variant="caption" tone="muted" style={styles.sub}>{count}{when}</AppText>
      ) : null}

      <FlatList
        data={cartItems}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Card style={styles.item}>
            <Image source={item.image} style={styles.image} />
            <View style={styles.details}>
              <View style={styles.itemTop}>
                <View style={styles.details}>
                  <AppText weight="bold" numberOfLines={2}>{item.name}</AppText>
                  <AppText variant="secondary" tone="muted" style={styles.price}>Rs. {item.price.toFixed(2)} each</AppText>
                </View>
                <TouchableOpacity
                  onPress={() => handleLocalRemoveItem(item.id)}
                  style={styles.trash}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${item.name}`}
                >
                  <Ionicons name="trash-outline" size={20} color={color.muted} />
                </TouchableOpacity>
              </View>
              <View style={styles.itemBottom}>
                <Stepper
                  name={item.name}
                  quantity={item.quantity}
                  onDecrease={() => handleLocalQuantityUpdate(item.id, 'decrease')}
                  onIncrease={() => handleLocalQuantityUpdate(item.id, 'increase')}
                />
                <AppText variant="price" weight="bold" style={styles.lineTotal}>Rs. {(item.price * item.quantity).toFixed(2)}</AppText>
              </View>
            </View>
          </Card>
        )}
        ListFooterComponent={
          <Card style={styles.deliveryRow}>
            <Ionicons name="location-outline" size={22} color={color.brandStrong} />
            <View style={styles.details}>
              <AppText variant="secondary" tone="muted">Delivering to</AppText>
              <AppText weight="bold" numberOfLines={2}>{user?.address || 'Set your delivery area in Profile'}</AppText>
            </View>
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/profile')}
              style={styles.profileButton}
              accessibilityRole="button"
              accessibilityLabel="Change delivery area in Profile"
            >
              <AppText variant="caption" weight="bold" tone="brand">Profile</AppText>
            </TouchableOpacity>
          </Card>
        }
      />

      {notice ? (
        <View style={styles.banner}>
          <View accessible accessibilityRole="alert" style={styles.bannerRow}>
            <Ionicons name="alert-circle-outline" size={20} color={color.noteFg} />
            <AppText variant="caption" weight="bold" tone="note" style={{ flex: 1 }}>{notice.message}</AppText>
          </View>
          {notice.action ? (
            <TouchableOpacity
              onPress={notice.action.onPress}
              style={styles.bannerAction}
              accessibilityRole="button"
              accessibilityLabel={notice.action.label}
            >
              <AppText variant="caption" weight="bold" tone="note" style={styles.bannerActionText}>{notice.action.label}</AppText>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      <View style={[styles.sheet, { paddingBottom: padding.paddingBottom }]}>
        <View style={styles.summary}>
          <AppText tone="muted">Total</AppText>
          <AppText variant="amount" weight="bold" numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1 }} testID="total-amount">{`Rs. ${totalAmount.toFixed(2)}`}</AppText>
        </View>
        <AppButton title="Confirm order" onPress={handleConfirmOrder} loading={busy} />
      </View>
    </View>
  );
};

const useStyles = makeStyles(({ color }) => ({
  container: { flex: 1, backgroundColor: color.bg },
  sub: { marginTop: -space.sm, marginHorizontal: space.md + space.xs, marginBottom: space.md },
  list: { paddingHorizontal: space.md, paddingBottom: space.md },
  item: { flexDirection: 'row', gap: space.sm + space.xs, padding: space.sm + space.xs },
  image: { width: 60, height: 60, borderRadius: radius.thumb, backgroundColor: color.field },
  details: { flex: 1 },
  itemTop: { flexDirection: 'row' },
  // wraps so the total drops below the stepper instead of covering its + on a narrow phone
  itemBottom: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  price: { marginTop: 2, marginBottom: space.sm },
  // pulled into the card's padding: the icon lines up with the total, the 48 target stays
  trash: { width: 48, height: 48, marginTop: -space.sm - space.xs, marginRight: -space.sm - space.xs, alignItems: 'center', justifyContent: 'center' },
  lineTotal: { marginLeft: 'auto' },
  deliveryRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm + space.xs, padding: space.sm + space.xs },
  profileButton: { minHeight: 48, paddingHorizontal: space.xs, alignItems: 'center', justifyContent: 'center' },
  sheet: {
    gap: space.sm + space.xs,
    padding: space.md,
    backgroundColor: color.bg,
    borderTopWidth: 1,
    borderTopColor: color.border,
  },
  summary: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.sm },
  banner: { marginHorizontal: space.md, marginBottom: space.sm, padding: space.md, borderRadius: radius.ctl, backgroundColor: color.noteBg },
  bannerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  // underlined: the brand green fails 4.5:1 on this tint
  bannerAction: { minHeight: 48, alignSelf: 'flex-start', justifyContent: 'center' },
  bannerActionText: { textDecorationLine: 'underline' },
}));

export default CartScreen;
