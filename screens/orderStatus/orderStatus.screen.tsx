import { View, FlatList, TouchableOpacity, Alert, Modal, ScrollView, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { useState, useEffect, useRef } from 'react';
import CancelModal from '@/components/popupmodel/popupModel';
import { orderService, useAuth, menuService } from '@/services';
import { colomboToday } from '@/services/menu/todayMenu';
import { logApiError } from '@/services/utils/log';
import { Order } from '@/services/types/api.types';
import { useFocusEffect, router } from 'expo-router';
import { useScreenPadding } from '@/components/ui/Screen';
import { Card } from '@/components/ui/Card';
import { AppText } from '@/components/ui/AppText';
import { AppButton } from '@/components/ui/AppButton';
import { StatusChip } from '@/components/ui/StatusChip';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState, StaleNotice } from '@/components/ui/ErrorState';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { ScreenTitle } from '@/components/ui/ScreenTitle';
import { Stepper } from '@/components/ui/Stepper';
import { radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/ThemeProvider';

const STATUS_NOTE: Record<string, string> = { preparing: "Being prepared, so it can't be changed now", delivering: 'Arriving soon' };

const OrderStatus: React.FC = () => {
  const { color } = useTheme();
  const { fontScale } = useWindowDimensions();
  const styles = useStyles();
  const padding = useScreenPadding({ tabBar: true, gutters: false });
  const { user, isAuthenticated } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [refreshing, setRefreshing] = useState(false);
  const hasLoaded = useRef(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const cancelling = useRef(false);
  const saving = useRef(false); // set before the await: state would lag a fast second tap
  const [savingUi, setSavingUi] = useState(false);
  const [editVisible, setEditVisible] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [editItems, setEditItems] = useState<Array<{ food_item_id: number; name: string; meal_type: 'veg' | 'non-veg' | 'other'; quantity: number }>>([]);
  const [availableSessionItems, setAvailableSessionItems] = useState<Array<{ food_item_id: number; name: string; meal_type: 'veg' | 'non-veg' | 'other'; price: number }>>([]);

  const loadOrders = async () => {
    if (!isAuthenticated || !user) {
      setLoading(false);
      return;
    }

    try {
      // skeleton for the first load only: a reload on focus keeps the cards on screen
      if (!hasLoaded.current) setLoading(true);
      // Fetch undelivered orders for today (pending, preparing, delivering) for all meal times
      const currentOrders = await orderService.getUndeliveredOrdersToday();
      setOrders(currentOrders);
      setError(null);
      hasLoaded.current = true;
    } catch (e) {
      logApiError('Failed to load orders:', e);
      setError(e);
    } finally {
      setLoading(false);
    }
  };

  const retry = () => {
    setError(null);
    setLoading(true);
    loadOrders();
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrders();
    setRefreshing(false);
  };

  useEffect(() => {
    loadOrders();
  }, [isAuthenticated, user]);

  // Refresh orders when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      loadOrders();
    }, [isAuthenticated, user])
  );

  const handleCancelOrder = async () => {
    if (cancelling.current || !selectedOrderId) return;
    cancelling.current = true;

    let failure: string | null = null;
    try {
      await orderService.deleteOrder(selectedOrderId);
    } catch (error: any) {
      logApiError('Failed to cancel order:', error);
      failure = error?.message || 'Please try again.';
    }
    // Close and reload first: a refused cancel may mean the order is already gone.
    setModalVisible(false);
    setSelectedOrderId(null);
    cancelling.current = false;
    loadOrders();
    if (failure) Alert.alert('Could not cancel order', failure);
    else Alert.alert('Success', 'Order cancelled successfully');
  };

  // Open edit modal: map existing order items to food_item_id using the order's target_date session
  const handleOpenEdit = async (order: Order) => {
    try {
      setEditingOrder(order);
      // Fetch session items for the order's target_date and meal_time
      // Cross-day handling: if the session crosses midnight and order is for tomorrow's breakfast/lunch/dinner, we must fetch by the order's own target_date
      const targetDate = order.target_date || colomboToday();
      const sessionItems = await menuService.getMealSessionItemsBySession(order.meal_time as any, targetDate);
      // Build lookup by name for id and meal_type
      const nameToInfo = new Map<string, { food_item_id: number; meal_type: 'veg' | 'non-veg' | 'other' }>();
      const allChoices: Array<{ food_item_id: number; name: string; meal_type: 'veg' | 'non-veg' | 'other'; price: number }> = [];
      sessionItems.forEach((si: any) => {
        const fi = si.foodItem || si.food_item;
        if (fi) {
          const mt = (fi.meal_type === 'non-veg' || fi.meal_type === 'nonveg') ? 'non-veg' : (fi.meal_type === 'veg' ? 'veg' : 'other');
          nameToInfo.set(fi.name, { food_item_id: fi.id, meal_type: mt });
          allChoices.push({ food_item_id: fi.id, name: fi.name, meal_type: mt, price: parseFloat(fi.price) || 0 });
        }
      });
      setAvailableSessionItems(allChoices);

      // Map existing order items
      const mapped = order.items.map((it) => {
        const info = nameToInfo.get(it.food_name);
        return {
          food_item_id: info?.food_item_id || 0,
          name: it.food_name,
          meal_type: (it.meal_type === 'non-veg' || (it as any).meal_type === 'nonveg') ? 'non-veg' : (it.meal_type as any) || 'other',
          quantity: it.quantity,
        };
      });
      setEditItems(mapped);
      setEditVisible(true);
    } catch (e) {
      Alert.alert('Error', 'Failed to open editor. Please try again.');
    }
  };

  const incrementItem = (food_item_id: number) => {
    setEditItems((prev) => prev.map((it) => it.food_item_id === food_item_id ? { ...it, quantity: it.quantity + 1 } : it));
  };
  const decrementItem = (food_item_id: number) => {
    setEditItems((prev) => prev.map((it) => it.food_item_id === food_item_id ? { ...it, quantity: Math.max(0, it.quantity - 1) } : it));
  };
  const removeItem = (food_item_id: number) => {
    setEditItems((prev) => prev.filter((it) => it.food_item_id !== food_item_id));
  };
  const addItem = (choice: { food_item_id: number; name: string; meal_type: 'veg' | 'non-veg' | 'other' }) => {
    setEditItems((prev) => {
      if (prev.some((it) => it.food_item_id === choice.food_item_id)) return prev;
      return [...prev, { food_item_id: choice.food_item_id, name: choice.name, meal_type: choice.meal_type, quantity: 1 }];
    });
  };

  const handleSaveEdits = async () => {
    if (!editingOrder || saving.current) return;
    saving.current = true;
    setSavingUi(true);
    try {
      // If all quantities are zero or list empty => cancel order
      const filtered = editItems.filter((it) => it.quantity > 0 && it.food_item_id);
      if (filtered.length === 0) {
        await orderService.deleteOrder(editingOrder.order_id);
        Alert.alert('Success', 'Order cancelled successfully');
        setEditVisible(false);
        setEditingOrder(null);
        loadOrders();
        return;
      }

      const payload = {
        items: filtered.map((it) => ({ food_item_id: it.food_item_id, quantity: it.quantity }))
      };
      await orderService.updateOrder(editingOrder.order_id, payload as any);
      Alert.alert('Success', 'Order updated successfully');
      setEditVisible(false);
      setEditingOrder(null);
      loadOrders();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to save changes');
    } finally {
      saving.current = false;
      setSavingUi(false);
    }
  };

  const renderItem = ({ item }: { item: Order }) => (
    <Card style={{ marginHorizontal: space.md }}>
      <View style={styles.cardTop}>
        <View style={styles.cardTitle}>
          <AppText variant="control" weight="bold">{item.meal_time.charAt(0).toUpperCase() + item.meal_time.slice(1)}</AppText>
          <AppText variant="secondary" tone="muted" numberOfLines={1}>{item.order_id}</AppText>
        </View>
        <StatusChip value={item.status} />
      </View>
      {item.items.map((food, index: number) => (
        <View key={index} style={styles.itemLine}>
          <AppText style={styles.itemName}>{food.food_name} x {food.quantity}</AppText>
          <AppText variant="secondary" tone="muted">{food.meal_type}</AppText>
        </View>
      ))}
      <View style={styles.separator} />
      <View style={styles.footer}>
        <View>
          <AppText variant="secondary" tone="muted">Total</AppText>
          <AppText variant="price" weight="bold">Rs. {item.total_price.toFixed(2)}</AppText>
        </View>
        {item.status === 'pending' ? (
          <View style={styles.actionsRow}>
            <AppButton title="Edit" variant="outline" onPress={() => handleOpenEdit(item)} style={styles.actionButton} />
            <AppButton
              title="Cancel"
              variant="dangerOutline"
              onPress={() => {
                setSelectedOrderId(item.order_id);
                setModalVisible(true);
              }}
              style={styles.actionButton}
            />
          </View>
        ) : STATUS_NOTE[item.status] ? (
          <AppText variant="secondary" tone="muted" style={{ maxWidth: 170, textAlign: 'right' }}>{STATUS_NOTE[item.status]}</AppText>
        ) : null}
      </View>
    </Card>
  );

  return (
    <View style={[styles.container, { paddingTop: padding.paddingTop }]}>
      <ScreenTitle eyebrow="RC Caterings" title="My Orders" />
      <TouchableOpacity
        style={styles.historyLink}
        onPress={() => router.push('/(routes)/order-history' as never)}
        accessibilityRole="button"
        accessibilityLabel="Order history"
      >
        <AppText weight="bold" tone="brand">Order history</AppText>
        <Ionicons name="chevron-forward" size={18} color={color.brandStrong} />
      </TouchableOpacity>

      {loading ? (
        <CardSkeleton count={2} />
      ) : error && orders.length === 0 ? (
        <View style={styles.centered}>
          <ErrorState title="Couldn't load your orders" error={error} onRetry={retry} />
        </View>
      ) : orders.length === 0 ? (
        <View style={styles.centered}>
          <EmptyState
            icon="receipt-outline"
            title="No orders found"
            message="Your current orders will appear here"
            actionLabel="Browse the menu"
            onAction={() => router.push('/(tabs)')}
          />
        </View>
      ) : (
        <FlatList
          testID="orders-list"
          style={{ flex: 1 }}
          data={orders}
          keyExtractor={(item) => item.order_id}
          renderItem={renderItem}
          refreshing={refreshing}
          onRefresh={onRefresh}
          ListHeaderComponent={error ? <StaleNotice /> : undefined}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: padding.paddingBottom }}
        />
      )}
      <CancelModal
        visible={modalVisible}
        onClose={() => {
          setModalVisible(false);
          setSelectedOrderId(null);
        }}
        onConfirm={handleCancelOrder}
        title="Cancel Order"
        message="Are you sure you want to cancel this order? This action cannot be undone."
        confirmText="Yes, Cancel"
        cancelText="Keep Order"
      />

      {/* Edit Modal */}
      <Modal visible={editVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <AppText variant="cardLabel" weight="bold" style={{ marginBottom: space.sm }}>Edit Order</AppText>
            <ScrollView style={{ flexShrink: 1 }}>
              {editItems.map((it) => (
                <View key={it.food_item_id} style={styles.editItemRow}>
                  <View style={[styles.rowText, { flexBasis: 84 * fontScale, minWidth: 84 * fontScale }]}>
                    <AppText variant="body" weight="bold" numberOfLines={2}>{it.name}</AppText>
                    <AppText variant="caption" tone="muted" numberOfLines={1}>{it.meal_type}</AppText>
                  </View>
                  <View style={styles.qtyControls}>
                    <Stepper
                      name={it.name}
                      quantity={it.quantity}
                      onDecrease={() => decrementItem(it.food_item_id)}
                      onIncrease={() => incrementItem(it.food_item_id)}
                    />
                    <TouchableOpacity
                      style={styles.iconButton}
                      onPress={() => removeItem(it.food_item_id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${it.name}`}
                    >
                      <Ionicons name="trash-outline" size={22} color={color.danger} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}

              {/* Add new items. In the same scroll area: two of them squeeze each other on a small screen */}
              <AppText variant="body" weight="bold" style={{ marginTop: space.sm, marginBottom: space.xs }}>Add Items</AppText>
              {availableSessionItems
                .filter((c) => !editItems.some((e) => e.food_item_id === c.food_item_id))
                .map((c) => (
                  <View key={c.food_item_id} style={styles.editItemRow}>
                    <View style={[styles.rowText, { flexBasis: 84 * fontScale, minWidth: 84 * fontScale }]}>
                      <AppText variant="body" weight="bold" numberOfLines={2}>{c.name}</AppText>
                      <AppText variant="caption" tone="muted">{c.meal_type} · Rs. {c.price.toFixed(2)}</AppText>
                    </View>
                    <TouchableOpacity
                      style={styles.addButton}
                      onPress={() => addItem(c)}
                      accessibilityRole="button"
                      accessibilityLabel={`Add ${c.name}`}
                    >
                      <AppText variant="caption" weight="bold" tone="brand">+ Add</AppText>
                    </TouchableOpacity>
                  </View>
                ))}
            </ScrollView>

            <View style={styles.modalActions}>
              <AppButton title="Close" variant="secondary" onPress={() => { setEditVisible(false); setEditingOrder(null); }} style={styles.modalBtn} />
              <AppButton title="Save Changes" onPress={handleSaveEdits} loading={savingUi} style={styles.modalBtn} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const useStyles = makeStyles(({ color }) => ({
  container: { flex: 1, backgroundColor: color.bg },
  historyLink: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', minHeight: 48, gap: 2, marginTop: -space.sm, marginBottom: space.sm, paddingHorizontal: space.md + space.xs },

  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: space.sm },
  cardTitle: { flex: 1 },
  itemLine: { flexDirection: 'row', justifyContent: 'space-between', gap: space.sm, marginTop: space.sm },
  itemName: { flex: 1 },
  separator: { height: 1, backgroundColor: color.border, marginVertical: space.sm + space.xs },
  // wraps so large text drops the buttons below the total instead of over the card edge
  footer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  actionsRow: { flexDirection: 'row', gap: space.sm },
  actionButton: { minHeight: 48, paddingHorizontal: space.md },
  // Modal styles
  modalOverlay: { flex: 1, backgroundColor: color.scrim, justifyContent: 'center', alignItems: 'center' },
  modalContainer: {
    backgroundColor: color.surface,
    width: '92%',
    maxHeight: '85%',
    borderRadius: radius.card,
    padding: space.md,
  },
  // the basis (set where it is used) is the width a dish name needs; with less room the controls drop below it
  editItemRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: space.sm, paddingVertical: space.sm, borderBottomWidth: 1, borderColor: color.border },
  rowText: { flexGrow: 1, flexShrink: 1 },
  qtyControls: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center' },
  iconButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  addButton: { marginLeft: 'auto', minHeight: 48, paddingHorizontal: space.sm, alignItems: 'center', justifyContent: 'center' },
  modalActions: { flexDirection: 'row', gap: space.sm, marginTop: space.md },
  modalBtn: { flex: 1, paddingHorizontal: space.sm },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
}));

export default OrderStatus;
