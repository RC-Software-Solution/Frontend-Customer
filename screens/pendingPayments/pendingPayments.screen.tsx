import React, { useState, useEffect, useRef } from 'react';
import { View, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { orderService, useAuth } from '@/services';
import { Order } from '@/services/types/api.types';
import { mealTitle } from '@/services/utils/order-title';
import { logApiError } from '@/services/utils/log';
import { useFocusEffect } from 'expo-router';
import { useScreenPadding } from '@/components/ui/Screen';
import { Card } from '@/components/ui/Card';
import { AppText } from '@/components/ui/AppText';
import { StatusChip } from '@/components/ui/StatusChip';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState, StaleNotice } from '@/components/ui/ErrorState';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { ScreenTitle } from '@/components/ui/ScreenTitle';
import { radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/ThemeProvider';

const PendingPaymentsScreen = () => {
    const { color } = useTheme();
    const styles = useStyles();
    const padding = useScreenPadding({ tabBar: true, gutters: false });
    const { isAuthenticated, user } = useAuth();
    const [pendingOrders, setPendingOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<unknown>(null);
    const [refreshing, setRefreshing] = useState(false);
    const hasLoaded = useRef(false);

    const loadPendingPayments = async () => {
        if (!isAuthenticated || !user) {
            setLoading(false);
            return;
        }

        try {
            // skeleton for the first load only: a reload on focus keeps the rows on screen
            if (!hasLoaded.current) setLoading(true);
            const orders = await orderService.getPendingPaymentOrders();
            setPendingOrders(orders);
            setError(null);
            hasLoaded.current = true;
        } catch (e) {
            logApiError('Failed to load pending payments:', e);
            setError(e);
        } finally {
            setLoading(false);
        }
    };

    const retry = () => {
        setError(null);
        setLoading(true);
        loadPendingPayments();
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await loadPendingPayments();
        setRefreshing(false);
    };

    useEffect(() => {
        loadPendingPayments();
    }, [isAuthenticated, user]);

    // Refresh when screen comes into focus
    useFocusEffect(
        React.useCallback(() => {
            loadPendingPayments();
        }, [isAuthenticated, user])
    );

    const renderItem = ({ item }: { item: Order }) => (
        <Card style={{ marginHorizontal: space.md }}>
            <View style={styles.row}>
                <View style={{ flex: 1 }}>
                    <AppText weight="bold">{mealTitle(item)}</AppText>
                    <AppText variant="secondary" tone="muted" numberOfLines={1}>{item.order_id}</AppText>
                </View>
                <View style={styles.right}>
                    <AppText variant="price" weight="bold">Rs. {item.total_price.toFixed(2)}</AppText>
                    <StatusChip value={item.status} />
                </View>
            </View>
        </Card>
    );

    const total = pendingOrders.reduce((sum, o) => sum + o.total_price, 0);

    const header = (
        <View>
            {error ? <StaleNotice /> : null}
            <View style={styles.totalCard}>
                <AppText variant="caption" tone="totalCardSub">Total unpaid</AppText>
                <AppText variant="title" weight="bold" tone="onTotalCard">Rs. {total.toFixed(2)}</AppText>
                <AppText variant="secondary" tone="totalCardSub">{pendingOrders.length} {pendingOrders.length === 1 ? 'order' : 'orders'}</AppText>
            </View>
            {pendingOrders.length >= 2 ? (
                <View style={styles.banner}>
                    <Ionicons name="alert-circle-outline" size={20} color={color.noteFg} />
                    <AppText variant="caption" weight="semibold" tone="note" style={{ flex: 1 }}>
                        You can't place new orders while you have {pendingOrders.length} unpaid orders. Pay these to order again.
                    </AppText>
                </View>
            ) : (
                <AppText variant="caption" tone="muted" style={styles.intro}>
                    Unpaid orders appear here. With 2 unpaid orders you can't place new ones.
                </AppText>
            )}
        </View>
    );

    return (
        <View style={[styles.container, { paddingTop: padding.paddingTop }]}>
            <ScreenTitle eyebrow="RC Caterings" title="Payments" />
            {loading ? (
                <CardSkeleton count={2} />
            ) : error && pendingOrders.length === 0 ? (
                <View style={styles.centered}>
                    <ErrorState title="Couldn't load your payments" error={error} onRetry={retry} />
                </View>
            ) : pendingOrders.length === 0 ? (
                <View style={styles.centered}>
                    <EmptyState icon="receipt-outline" title="No pending payments" message="All your orders are paid" />
                </View>
            ) : (
                <FlatList
                    testID="payments-list"
                    data={pendingOrders}
                    renderItem={renderItem}
                    keyExtractor={(item) => item.order_id}
                    refreshing={refreshing}
                    onRefresh={onRefresh}
                    ListHeaderComponent={header}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: padding.paddingBottom }}
                />
            )}
        </View>
    );
};

const useStyles = makeStyles(({ color }) => ({
    container: { flex: 1, backgroundColor: color.bg },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
    right: { alignItems: 'flex-end', gap: space.xs + 2 },
    banner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm + 2,
        marginHorizontal: space.md,
        marginBottom: space.sm + space.xs,
        paddingVertical: space.sm + space.xs,
        paddingHorizontal: space.md,
        borderRadius: radius.ctl,
        backgroundColor: color.noteBg,
    },
    intro: { marginHorizontal: space.md + space.xs, marginBottom: space.sm + space.xs },
    totalCard: {
        marginHorizontal: space.md,
        marginBottom: space.sm + space.xs,
        paddingVertical: space.md + 2,
        paddingHorizontal: space.md + space.xs,
        gap: 2,
        borderRadius: radius.card,
        backgroundColor: color.totalCard,
    },
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
}));

export default PendingPaymentsScreen;
