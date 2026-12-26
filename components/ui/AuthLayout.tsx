import React, { ReactNode } from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PhotoStatusBar } from '@/components/ui/PhotoStatusBar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { AppText } from '@/components/ui/AppText';
import { radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/ThemeProvider';

/**
 * The look shared by the sign-in family of screens: a 16:9 food photo with a scrim and the
 * brand lines, a sheet that overlaps it and fills the rest of the screen, and the
 * keyboard never hides the form.
 */
export function AuthLayout({
  title,
  subtitle,
  eyebrow,
  onBack,
  plain = false,
  children,
}: {
  title: string;
  subtitle?: string;
  /** small brand line above the title, e.g. "Step 1 of 2" */
  eyebrow?: string;
  /** shows a back arrow over the photo */
  onBack?: () => void;
  /** no photo: a logo tile and the large title straight on the page (Sign In) */
  plain?: boolean;
  children: ReactNode;
}) {
  const { color } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const page = { paddingBottom: insets.bottom + space.xl };

  if (plain) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <KeyboardForm contentContainerStyle={[styles.plain, page, { paddingTop: insets.top + space.lg }]}>
          <View style={styles.logo} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <AppText variant="cardLabel" weight="bold" tone="onBrand">
              RC
            </AppText>
          </View>
          {eyebrow ? (
            <AppText variant="eyebrow" weight="bold" tone="muted">
              {eyebrow}
            </AppText>
          ) : null}
          <AppText variant="display" weight="bold" accessibilityRole="header" style={styles.plainTitle}>
            {title}
          </AppText>
          {subtitle ? (
            <AppText tone="muted" style={styles.subtitle}>
              {subtitle}
            </AppText>
          ) : null}
          {children}
        </KeyboardForm>
      </View>
    );
  }

  return (
    <KeyboardForm>
      {/* the clock sits on the dark photo in both modes */}
      <PhotoStatusBar />
      <View testID="auth-hero" style={styles.hero}>
        <Image
          source={require('../../assets/signinback.jpg')}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          accessible={false}
        />
        <View testID="auth-hero-scrim" pointerEvents="none" style={styles.scrim} />
        <View style={styles.heroText}>
          <AppText variant="h1" weight="bold" tone="inverse">
            RC Caterings
          </AppText>
          <AppText variant="caption" weight="semibold" tone="inverse">
            Fresh home-style meals, delivered
          </AppText>
        </View>
        {onBack ? (
          <TouchableOpacity
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={[styles.back, { top: insets.top + space.sm }]}
          >
            <Ionicons name="arrow-back" size={24} color={color.brandInk} />
          </TouchableOpacity>
        ) : null}
      </View>
      <View style={[styles.sheet, page]}>
        {eyebrow ? (
          <AppText variant="caption" weight="bold" tone="brand" style={styles.eyebrow}>
            {eyebrow}
          </AppText>
        ) : null}
        <AppText variant="h1" weight="bold" style={styles.title}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="body" tone="muted" style={styles.subtitle}>
            {subtitle}
          </AppText>
        ) : null}
        {children}
      </View>
    </KeyboardForm>
  );
}

/** Account-status and connection problems that do not belong to one field. */
export function AuthBanner({ message }: { message: string }) {
  const { color } = useTheme();
  const styles = useStyles();
  return (
    <View accessible accessibilityRole="alert" style={styles.banner}>
      <Ionicons name="alert-circle-outline" size={22} color={color.noteFg} />
      <AppText
        variant="caption"
        weight="bold"
        style={{ color: color.noteFg, flex: 1, marginLeft: space.sm }}
      >
        {message}
      </AppText>
    </View>
  );
}

/** "Don't have an account? Sign Up": a muted prompt and a 48dp text button. */
export function AuthFooterLink({
  prompt,
  action,
  onPress,
}: {
  prompt: string;
  action: string;
  onPress: () => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.footer}>
      <AppText variant="caption" tone="muted">
        {prompt}
      </AppText>
      <TouchableOpacity
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={action}
        style={styles.footerAction}
      >
        <AppText variant="caption" weight="bold" tone="brand">
          {action}
        </AppText>
      </TouchableOpacity>
    </View>
  );
}

const useStyles = makeStyles(({ color }) => ({
  plain: { paddingHorizontal: space.lg },
  logo: { width: 52, height: 52, borderRadius: radius.ctl, backgroundColor: color.brand, alignItems: 'center', justifyContent: 'center', marginBottom: space.lg },
  plainTitle: { marginTop: space.xs, marginBottom: space.sm },
  hero: { width: '100%', aspectRatio: 16 / 9 },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: color.scrim },
  heroText: { position: 'absolute', left: space.md, bottom: space.xl },
  back: {
    position: 'absolute',
    left: space.md,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.scrim,
  },
  sheet: {
    flexGrow: 1,
    backgroundColor: color.bg,
    paddingHorizontal: space.md,
    paddingTop: space.lg,
    marginTop: -space.lg,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
  },
  eyebrow: { textAlign: 'left', marginBottom: space.xs },
  title: { textAlign: 'left', marginBottom: space.xs },
  subtitle: { textAlign: 'left', marginBottom: space.lg },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: color.noteBg,
    borderRadius: radius.ctl,
    padding: space.md,
    marginBottom: space.md,
  },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: space.md },
  footerAction: { minHeight: 48, paddingHorizontal: space.sm, alignItems: 'center', justifyContent: 'center' },
}));
