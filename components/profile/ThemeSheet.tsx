import React from 'react';
import { Modal, Pressable, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { radius, space } from '@/theme';
import { makeStyles, THEME_MODES, ThemeMode, useTheme, useThemeMode } from '@/theme/ThemeProvider';

export const THEME_LABELS: Record<ThemeMode, string> = { light: 'Light', dark: 'Dark', system: 'System' };

/** Light / Dark / System, applied as soon as one is tapped. */
export function ThemeSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { color } = useTheme();
  const styles = useStyles();
  const { mode, setMode } = useThemeMode();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={styles.page}>
        <Pressable style={styles.scrim} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + space.md }]} accessibilityRole="radiogroup">
          <AppText variant="cardLabel" weight="bold" style={styles.title}>
            Theme
          </AppText>
          {THEME_MODES.map((option) => {
            const checked = option === mode;
            return (
              <TouchableOpacity
                key={option}
                style={styles.option}
                onPress={() => {
                  setMode(option);
                  onClose();
                }}
                accessibilityRole="radio"
                accessibilityLabel={THEME_LABELS[option]}
                accessibilityState={{ checked }}
              >
                <AppText variant="control" weight={checked ? 'bold' : 'regular'} style={{ flex: 1 }}>
                  {THEME_LABELS[option]}
                </AppText>
                <Ionicons name={checked ? 'radio-button-on' : 'radio-button-off'} size={22} color={checked ? color.brandStrong : color.muted} />
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles(({ color }) => ({
  page: { flex: 1, justifyContent: 'flex-end' },
  scrim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: color.scrim },
  sheet: { backgroundColor: color.surface, borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card, paddingTop: space.lg, paddingHorizontal: space.md + space.xs },
  title: { marginBottom: space.sm },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
}));
