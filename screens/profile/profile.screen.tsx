import { View, Alert, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import React from 'react'
import CancelModal from '@/components/popupmodel/popupModel';
import { useEffect, useState } from 'react';
import { authService, useAuth } from '@/services';
import { User } from '@/services/types/api.types';
import { useFocusEffect } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { AppButton } from '@/components/ui/AppButton';
import { EditProfileForm } from '@/components/profile/EditProfileForm';
import { ChangePasswordModal } from '@/components/profile/ChangePasswordModal';
import { Card } from '@/components/ui/Card';
import { AppText } from '@/components/ui/AppText';
import { LegalCard } from '@/components/LegalLinks';
import { initials } from './initials';
import { ScreenTitle } from '@/components/ui/ScreenTitle';
import { THEME_LABELS, ThemeSheet } from '@/components/profile/ThemeSheet';
import { space } from '@/theme';
import { makeStyles, useTheme, useThemeMode } from '@/theme/ThemeProvider';

const Profile = () => {
    const { color } = useTheme();
    const styles = useStyles();
    const { mode } = useThemeMode();
    const { logout, deleteAccount, refreshUser } = useAuth();
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [changingPassword, setChangingPassword] = useState(false);
    const [pickingTheme, setPickingTheme] = useState(false);

    useEffect(() => {
        loadCurrentUser();
    }, []);

    // Refresh user data when screen comes into focus
    useFocusEffect(
        React.useCallback(() => {
            loadCurrentUser();
        }, [])
    );

    const loadCurrentUser = async () => {
        try {
            setLoading(true);
            const currentUser = await authService.getCurrentUser();
            setUser(currentUser);
        } catch (error) {
            console.error('Failed to load user:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteAccount = async () => {
        try {
            // Route guard sends us to login once the session is cleared
            await deleteAccount();
            Alert.alert('Account Deleted', 'Your account has been successfully deleted.');
        } catch (error) {
            console.error('Failed to delete account:', error);
            Alert.alert('Error', 'Failed to delete account. Please try again.');
        }
    };

    const handleLogout = async () => {
        try {
            await logout();
        } catch (error) {
            console.error('Failed to logout:', error);
            Alert.alert('Error', 'Failed to logout. Please try again.');
        }
    };


     const [modalVisible, setModalVisible] = useState(false);

    if (editing && user) {
        return (
            <EditProfileForm
                user={user}
                onCancel={() => setEditing(false)}
                onSaved={async (updated) => {
                    setUser(updated);
                    setEditing(false);
                    await refreshUser();
                }}
            />
        );
    }

    return (
        <Screen scroll tabBar>
            <ScreenTitle title="Profile" center />
            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={color.brandStrong} />
                    <AppText tone="brand" style={{ marginTop: space.sm }}>Loading profile...</AppText>
                </View>
            ) : (
                <>
                    <View style={styles.header}>
                        <View style={styles.avatar}>
                            <AppText variant="amount" weight="bold" tone="onChip">{initials(user?.full_name)}</AppText>
                        </View>
                        <AppText variant="price" weight="bold" style={{ marginTop: space.sm + 2, textAlign: 'center' }}>{user?.full_name || "Unknown User"}</AppText>
                        <AppText variant="secondary" tone="muted">{user?.email || ""}</AppText>
                    </View>

                    <Card style={styles.group}>
                        <View style={styles.row}>
                            <Ionicons name="location-outline" size={20} color={color.brandStrong} />
                            <View style={{ flex: 1 }}>
                                <AppText variant="secondary" tone="muted">Location</AppText>
                                <AppText weight="bold">{user?.address || "Not set"}</AppText>
                            </View>
                        </View>
                        <View style={[styles.row, styles.rowDivider]}>
                            <Ionicons name="call-outline" size={20} color={color.brandStrong} />
                            <View style={{ flex: 1 }}>
                                <AppText variant="secondary" tone="muted">Phone Number</AppText>
                                <AppText weight="bold">{user?.phone || "Not set"}</AppText>
                            </View>
                        </View>
                    </Card>

                    <Card style={styles.group}>
                        <TouchableOpacity
                            style={styles.row}
                            onPress={() => setEditing(true)}
                            disabled={!user}
                            accessibilityRole="button"
                            accessibilityLabel="Edit Profile"
                            accessibilityState={{ disabled: !user }}
                        >
                            <Ionicons name="create-outline" size={20} color={color.ink} />
                            <AppText variant="control" weight="semibold" style={{ flex: 1 }}>Edit Profile</AppText>
                            <Ionicons name="chevron-forward" size={18} color={color.subtle} />
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.row, styles.rowDivider]}
                            onPress={() => setChangingPassword(true)}
                            accessibilityRole="button"
                            accessibilityLabel="Change Password"
                        >
                            <Ionicons name="lock-closed-outline" size={20} color={color.ink} />
                            <AppText variant="control" weight="semibold" style={{ flex: 1 }}>Change Password</AppText>
                            <Ionicons name="chevron-forward" size={18} color={color.subtle} />
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.row, styles.rowDivider]}
                            onPress={() => setPickingTheme(true)}
                            accessibilityRole="button"
                            accessibilityLabel={`Theme, ${THEME_LABELS[mode]}`}
                        >
                            <Ionicons name="contrast-outline" size={20} color={color.ink} />
                            <AppText variant="control" weight="semibold" style={{ flex: 1 }}>Theme</AppText>
                            <AppText variant="caption" tone="muted">{THEME_LABELS[mode]}</AppText>
                            <Ionicons name="chevron-forward" size={18} color={color.subtle} />
                        </TouchableOpacity>
                    </Card>

                    <AppButton title="Logout" variant="outline" onPress={handleLogout} />

                    <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={() => setModalVisible(true)}
                        accessibilityRole="button"
                        accessibilityLabel="Delete Account"
                    >
                        <AppText weight="bold" tone="danger">Delete Account</AppText>
                    </TouchableOpacity>

                    {/* Below the account actions so Delete Account stays in the first screenful on small phones
                        (App Store 5.1.1(v) wants it easy to find); the legal links can scroll. */}
                    <LegalCard style={styles.legal} />
                </>
            )}
            <ThemeSheet visible={pickingTheme} onClose={() => setPickingTheme(false)} />
            <ChangePasswordModal visible={changingPassword} onClose={() => setChangingPassword(false)} />
            <CancelModal
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                onConfirm={handleDeleteAccount}
                title="Delete Account"
                message="This permanently deletes your account and cannot be undone."
                confirmText="Yes, Delete"
                cancelText="Cancel"
                requireText="DELETE"
            />
        </Screen>
    );
};

const useStyles = makeStyles(({ color }) => ({
    header: { alignItems: 'center', marginBottom: space.md },
    avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: color.chip, alignItems: 'center', justifyContent: 'center' },
    group: { padding: 0, marginBottom: space.sm + space.xs },
    legal: { padding: 0, marginTop: space.sm },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm + space.xs,
        paddingVertical: space.sm,
        paddingHorizontal: space.md,
        minHeight: 56,
    },
    rowDivider: { borderTopWidth: 1, borderTopColor: color.border },
    deleteButton: { minHeight: 48, marginTop: space.xs, paddingHorizontal: space.md, alignSelf: 'center', justifyContent: 'center' },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 100,
    },
}));

export default Profile
