import React, { useState } from 'react';
import { View, Image, TouchableOpacity } from 'react-native';
import { useDispatch } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { removeItem, updateQuantity } from '@/store/cartSlice';
import { FoodItem } from '@/services/types/api.types';
import { dishPrice, dishSummary } from '@/services/menu/dishText';
import { AppText } from '@/components/ui/AppText';
import { radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/theme/ThemeProvider';

const PHOTO = 112;
const TOUCH = 48;
const PILL = 36; // what is drawn; the touch area around it is TOUCH
const MAX_LINES = 2;

type Props = {
  item: FoodItem;
  /** how many of this dish are in the cart (0 = not in it) */
  quantity: number;
  /** only an open session can be ordered from; otherwise there is no + on the photo */
  orderable: boolean;
  onAdd: (item: FoodItem) => void;
  /** show everything about the dish */
  onOpen: (item: FoodItem) => void;
};

/** A dish: name, price and a short description, with the photo on the right and the + on the photo. */
const MenuRow = ({ item, quantity, orderable, onAdd, onOpen }: Props) => {
  const { color } = useTheme();
  const styles = useStyles();
  const dispatch = useDispatch();
  const [lines, setLines] = useState(0);
  const id = String(item.id); // the cart id the Menu screen gives this dish
  const price = dishPrice(item.price);
  const { text, more } = dishSummary(item.description);
  const moreLabel = more > 0 ? `+ ${more} more` : lines > MAX_LINES ? 'See more' : null;

  const decrease = () => dispatch(quantity === 1 ? removeItem(id) : updateQuantity({ id, type: 'decrease' }));
  const increase = () => (quantity > 0 ? dispatch(updateQuantity({ id, type: 'increase' })) : onAdd(item));
  const inCart = quantity > 0;

  return (
    <View style={styles.row}>
      <TouchableOpacity
        style={styles.info}
        onPress={() => onOpen(item)}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={[item.name, price, text, more > 0 && `and ${more} more`].filter(Boolean).join(', ')}
        accessibilityHint="Shows what is in this dish"
      >
        <AppText weight="bold">{item.name}</AppText>
        <AppText weight="semibold" style={{ marginTop: 2 }}>
          {price}
        </AppText>
        {text ? (
          <View style={{ marginTop: space.xs }}>
            <AppText variant="secondary" tone="muted" numberOfLines={MAX_LINES}>
              {text}
            </AppText>
            {/* the same text unlimited and unseen: the only way to know on Android that the one above was cut */}
            <AppText
              variant="secondary"
              testID={`measure-${id}`}
              style={styles.measure}
              onTextLayout={(e) => setLines(e.nativeEvent.lines.length)}
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
            >
              {text}
            </AppText>
          </View>
        ) : null}
        {moreLabel ? (
          <AppText variant="secondary" weight="bold" tone="brand" style={{ marginTop: 2 }}>
            {moreLabel}
          </AppText>
        ) : null}
      </TouchableOpacity>

      <View style={styles.photoBox}>
        {/* a second way in for a finger; screen readers already have the text button */}
        <TouchableOpacity onPress={() => onOpen(item)} activeOpacity={0.8} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Image source={item.image_url ? { uri: item.image_url } : require('../../assets/plate.jpeg')} resizeMode="cover" style={styles.photo} />
        </TouchableOpacity>
        {orderable ? (
          <View style={[styles.control, inCart && { left: 0 }]}>
            <View style={[styles.pill, inCart && styles.pillOn]} />
            {inCart ? (
              <>
                <TouchableOpacity onPress={decrease} style={styles.touch} accessibilityRole="button" accessibilityLabel={`Decrease quantity of ${item.name}`}>
                  <Ionicons name="remove" size={20} color={color.onBrand} />
                </TouchableOpacity>
                <AppText weight="bold" tone="onBrand" maxFontSizeMultiplier={1.2} style={styles.quantity}>
                  {quantity}
                </AppText>
              </>
            ) : null}
            <TouchableOpacity onPress={increase} style={styles.touch} accessibilityRole="button" accessibilityLabel={inCart ? `Increase quantity of ${item.name}` : `Add ${item.name}`}>
              <Ionicons name="add" size={22} color={inCart ? color.onBrand : color.brandStrong} />
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    </View>
  );
};

const INSET = (TOUCH - PILL) / 2;

const useStyles = makeStyles(({ color }) => ({
  row: { flexDirection: 'row', gap: space.md, paddingVertical: space.md },
  info: { flex: 1, minHeight: TOUCH },
  measure: { position: 'absolute', left: 0, right: 0, top: 0, opacity: 0 },
  photoBox: { width: PHOTO, height: PHOTO },
  photo: { width: PHOTO, height: PHOTO, borderRadius: radius.ctl, backgroundColor: color.field },
  control: { position: 'absolute', right: 0, bottom: 0, height: TOUCH, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pill: { position: 'absolute', left: INSET, right: INSET, top: INSET, bottom: INSET, borderRadius: PILL / 2, backgroundColor: color.surface, borderWidth: 1, borderColor: color.border },
  pillOn: { backgroundColor: color.brand, borderColor: color.brand },
  touch: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  quantity: { position: 'absolute', left: TOUCH - space.sm, right: TOUCH - space.sm, textAlign: 'center' },
}));

export default React.memo(MenuRow);
