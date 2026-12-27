import React from 'react';
import { Image, Modal, Pressable, ScrollView, TouchableOpacity, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { dishLines, dishPrice } from '@/services/menu/dishText';
import { FoodItem } from '@/services/types/api.types';
import { radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/ThemeProvider';

type Props = {
  visible: boolean;
  item: FoodItem;
  quantity: number;
  /** why it can't be ordered now ('Opens at 11:00 AM'); null while ordering is open */
  unavailable: string | null;
  onAdd: () => void;
  onClose: () => void;
};

/** Everything about one dish: a larger photo, the whole description, and the button to order it. */
export function DishSheet({ visible, item, quantity, unavailable, onAdd, onClose }: Props) {
  const { color } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const lines = dishLines(item.description);
  const price = dishPrice(item.price);
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={styles.page}>
        <Pressable style={styles.scrim} onPress={onClose} accessible={false} />
        <Animated.View entering={SlideInDown.duration(220)} style={[styles.sheet, { paddingBottom: insets.bottom + space.md }]}>
          <ScrollView style={{ flexShrink: 1 }} showsVerticalScrollIndicator={false}>
            <Image source={item.image_url ? { uri: item.image_url } : require('../../assets/plate.jpeg')} resizeMode="cover" style={styles.photo} />
            <AppText variant="cardLabel" weight="bold" accessibilityRole="header">
              {item.name}
            </AppText>
            <AppText variant="price" weight="semibold" style={{ marginTop: 2 }}>
              {price}
            </AppText>
            {lines.length > 1 ? (
              <View style={{ marginTop: space.md }}>
                <AppText variant="secondary" tone="muted">
                  {"What's inside"}
                </AppText>
                {lines.map((line, i) => (
                  <View key={i} style={[styles.line, i > 0 && styles.divider]}>
                    <AppText>{line}</AppText>
                  </View>
                ))}
              </View>
            ) : lines.length === 1 ? (
              <AppText style={styles.text}>{lines[0]}</AppText>
            ) : null}
          </ScrollView>
          {unavailable ? (
            <View style={styles.unavailable}>
              <AppText variant="control" weight="bold" tone="muted">
                {unavailable}
              </AppText>
            </View>
          ) : (
            <AppButton title={`${quantity > 0 ? 'Add one more' : 'Add to cart'} · ${price.replace(' ', '\u00a0')}`} onPress={onAdd} style={{ marginTop: space.md }} />
          )}
          <TouchableOpacity onPress={onClose} style={styles.close} accessibilityRole="button" accessibilityLabel="Close">
            <View style={styles.closeDisc}>
              <Ionicons name="close" size={20} color={color.ink} />
            </View>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles(({ color }) => ({
  page: { flex: 1, justifyContent: 'flex-end' },
  scrim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: color.scrim },
  sheet: { maxHeight: '88%', backgroundColor: color.surface, borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card, paddingTop: space.md, paddingHorizontal: space.md },
  photo: { width: '100%', height: 180, borderRadius: radius.ctl, backgroundColor: color.field, marginBottom: space.md },
  line: { minHeight: 40, justifyContent: 'center', paddingVertical: space.sm },
  divider: { borderTopWidth: 1, borderTopColor: color.border },
  text: { marginTop: space.md, lineHeight: 22 },
  unavailable: { minHeight: 52, marginTop: space.md, borderRadius: radius.ctl, backgroundColor: color.field, alignItems: 'center', justifyContent: 'center' },
  close: { position: 'absolute', top: space.md, right: space.md, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  closeDisc: { width: 36, height: 36, borderRadius: 18, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
}));
