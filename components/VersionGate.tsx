import React, { ReactNode, useCallback, useState } from 'react';
import { Linking, Platform, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as SplashScreen from 'expo-splash-screen';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { useForegroundCheck } from '@/services/hooks/useForegroundCheck';
import { checkAppVersion, VERSION_CHECK_INTERVAL_MS, type VersionVerdict } from '@/services/version/app-version';
import { API_CONFIG } from '@/services/config/api.config';
import { radius, shadow, space } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

const DISMISSED = API_CONFIG.STORAGE_KEYS.UPDATE_NOTE_DISMISSED;
const STORE = Platform.OS === 'ios' ? 'the App Store' : 'Google Play';

const openStore = (url: string) => Linking.openURL(url).catch((e) => console.warn('Could not open the store:', e?.message ?? e));

/**
 * Checks the app version against the server's policy on launch and on returning to the foreground (M7).
 * The app renders straight away; the check never holds up startup and fails open (see app-version.ts).
 */
export function VersionGate({ children }: { children: ReactNode }) {
  const [verdict, setVerdict] = useState<VersionVerdict>({ kind: 'ok' });
  const [noteOpen, setNoteOpen] = useState(false);

  const check = useCallback(async () => {
    const next = await checkAppVersion();
    if (next.kind === 'recommended') {
      const dismissed = await AsyncStorage.getItem(DISMISSED).catch(() => null);
      setNoteOpen(dismissed !== next.latestVersion);
    }
    setVerdict(next);
  }, []);
  useForegroundCheck(check, { minIntervalMs: VERSION_CHECK_INTERVAL_MS });

  if (verdict.kind === 'required') return <UpdateRequired updateUrl={verdict.updateUrl} />;

  const closeNote = () => {
    setNoteOpen(false);
    if (verdict.kind === 'recommended') AsyncStorage.setItem(DISMISSED, verdict.latestVersion).catch(() => {});
  };

  return (
    <>
      {children}
      {verdict.kind === 'recommended' && noteOpen ? <UpdateNote updateUrl={verdict.updateUrl} onClose={closeNote} /> : null}
    </>
  );
}

function UpdateRequired({ updateUrl }: { updateUrl?: string }) {
  // Replaces the navigator, which may not have hidden the splash screen yet.
  React.useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);
  const insets = useSafeAreaInsets();
  const { color } = useTheme();

  return (
    <View
      testID="update-required"
      style={{
        flex: 1,
        justifyContent: 'center',
        backgroundColor: color.bg,
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        paddingHorizontal: space.lg,
      }}
    >
      <EmptyState
        icon="cloud-download-outline"
        title="Please update RC Caterings"
        message={
          updateUrl
            ? 'This version of the app is no longer supported. Update to keep ordering.'
            : `This version of the app is no longer supported. Update it from ${STORE} to keep ordering.`
        }
        actionLabel={updateUrl ? 'Update now' : undefined}
        onAction={updateUrl ? () => openStore(updateUrl) : undefined}
      />
    </View>
  );
}

function UpdateNote({ updateUrl, onClose }: { updateUrl?: string; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { color } = useTheme();
  return (
    <View
      testID="update-note"
      style={{
        position: 'absolute',
        top: insets.top + space.sm,
        left: space.md,
        right: space.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        paddingVertical: space.sm,
        paddingLeft: space.md,
        paddingRight: space.xs,
        borderRadius: radius.ctl,
        backgroundColor: color.brandSoft,
        ...shadow.bar,
      }}
    >
      <Ionicons name="sparkles-outline" size={20} color={color.brandStrong} />
      <AppText variant="caption" weight="bold" style={{ flex: 1 }} accessibilityRole="text">
        A new version of RC Caterings is available.
      </AppText>
      {updateUrl ? (
        <TouchableOpacity
          onPress={() => openStore(updateUrl)}
          accessibilityRole="button"
          accessibilityLabel="Update"
          style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: space.sm }}
        >
          <AppText variant="caption" weight="bold" tone="brand">
            Update
          </AppText>
        </TouchableOpacity>
      ) : null}
      <TouchableOpacity
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Dismiss"
        style={{ minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}
      >
        <Ionicons name="close" size={20} color={color.ink} />
      </TouchableOpacity>
    </View>
  );
}
