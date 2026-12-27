import React from 'react';
import { Image, ImageSourcePropType, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/ThemeProvider';

/** A photo with a solid label row under it (no lettering or gradient on the photo) and a round arrow. */
export function PhotoCard({
  title,
  count,
  photo,
  onPress,
  accessibilityLabel,
}: {
  title: string;
  count: number;
  photo: ImageSourcePropType;
  onPress: () => void;
  accessibilityLabel: string;
}) {
  const { color } = useTheme();
  const styles = useStyles();
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={styles.card}>
      <Image source={photo} resizeMode="cover" style={styles.photo} />
      <View style={styles.label}>
        <View style={{ flex: 1 }}>
          <AppText variant="cardLabel" weight="bold">
            {title}
          </AppText>
          <AppText variant="secondary" tone="muted" style={{ marginTop: 2 }}>
            {count} {count === 1 ? 'item' : 'items'}
          </AppText>
        </View>
        <View style={styles.arrow}>
          <Ionicons name="arrow-forward" size={22} color={color.onBrand} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const useStyles = makeStyles(({ color }) => ({
  card: { marginHorizontal: space.md, backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, borderRadius: radius.card, overflow: 'hidden' },
  photo: { width: '100%', height: 112, backgroundColor: color.field },
  label: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm + space.xs, paddingHorizontal: space.md },
  arrow: { width: 48, height: 48, borderRadius: 24, backgroundColor: color.brand, alignItems: 'center', justifyContent: 'center' },
}));
