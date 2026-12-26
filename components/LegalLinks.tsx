import React from 'react';
import { Linking, StyleProp, TouchableOpacity, View, ViewStyle } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { legalUrl, type LegalPage } from '@/services/config/legal.config';
import { space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/ThemeProvider';

/** Opens a legal page in the in-app browser, or the system browser if that fails. */
export function openLegalPage(page: LegalPage) {
  const url = legalUrl(page);
  if (!url) return;
  WebBrowser.openBrowserAsync(url).catch(() =>
    Linking.openURL(url).catch((e) => console.warn('Could not open', url, e?.message ?? e)),
  );
}

const PAGES: { page: LegalPage; title: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { page: 'privacy', title: 'Privacy Policy', icon: 'shield-checkmark-outline' },
  { page: 'terms', title: 'Terms of Service', icon: 'document-text-outline' },
];

/** A card with Privacy Policy and Terms of Service rows, for the profile screen. Hidden when there is no site to link to. */
export function LegalCard({ style }: { style?: StyleProp<ViewStyle> }) {
  const { color } = useTheme();
  const styles = useStyles();
  if (!legalUrl('privacy')) return null;
  return (
    <Card style={style}>
      {PAGES.map(({ page, title, icon }, i) => (
        <TouchableOpacity
          key={page}
          style={[styles.row, i > 0 && styles.rowDivider]}
          onPress={() => openLegalPage(page)}
          accessibilityRole="link"
          accessibilityLabel={title}
        >
          <Ionicons name={icon} size={20} color={color.ink} />
          <AppText variant="body" weight="semibold" style={{ flex: 1 }}>{title}</AppText>
          <Ionicons name="open-outline" size={18} color={color.subtle} />
        </TouchableOpacity>
      ))}
    </Card>
  );
}

/** "By creating an account, you agree to ..." with both links, shown above the sign-up button. */
export function LegalConsent() {
  const styles = useStyles();
  if (!legalUrl('privacy')) return null;
  const link = (page: LegalPage, title: string) => (
    <AppText
      variant="caption"
      weight="bold"
      tone="brand"
      style={styles.link}
      onPress={() => openLegalPage(page)}
      accessibilityRole="link"
    >
      {title}
    </AppText>
  );
  return (
    <View style={styles.consent}>
      <AppText variant="caption" tone="muted">
        By creating an account, you agree to our {link('terms', 'Terms of Service')} and confirm you have read our{' '}
        {link('privacy', 'Privacy Policy')}.
      </AppText>
    </View>
  );
}

const useStyles = makeStyles(({ color }) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + space.xs,
    paddingVertical: 10,
    paddingHorizontal: 14,
    minHeight: 56,
  },
  rowDivider: { borderTopWidth: 1, borderTopColor: color.border },
  consent: { marginBottom: space.md },
  link: { textDecorationLine: 'underline' },
}));
