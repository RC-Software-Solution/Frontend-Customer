import React from 'react';
import { View, Image, TouchableOpacity, useWindowDimensions } from 'react-native';
import { useDispatch } from 'react-redux';
import { removeItem, updateQuantity } from '@/store/cartSlice';
import { FoodItem } from '@/services/types/api.types';
import { Card } from '@/components/ui/Card';
import { AppText } from '@/components/ui/AppText';
import { Stepper } from '@/components/ui/Stepper';
import { radius, space } from '@/theme';
import { makeStyles } from '@/theme/ThemeProvider';

type Props = {
  item: FoodItem;
  /** how many of this dish are in the cart (0 = not in it) */
  quantity: number;
  /** session not open: shown but can't be added */
  disabled: boolean;
  onAdd: (item: FoodItem) => void;
};

const MenuRow = ({ item, quantity, disabled, onAdd }: Props) => {
  const styles = useStyles();
  const dispatch = useDispatch();
  const { fontScale } = useWindowDimensions();
  const id = String(item.id); // the cart id the Menu screen gives this dish

  const decrease = () =>
    dispatch(quantity === 1 ? removeItem(id) : updateQuantity({ id, type: 'decrease' }));

  return (
    <Card style={styles.row}>
      <Image
        source={item.image_url ? { uri: item.image_url } : require('../../assets/plate.jpeg')}
        resizeMode="cover"
        style={styles.thumb}
      />

      <View style={styles.body}>
        {/* The basis is the width a price needs (minWidth too: line breaks follow that one). With less room (narrow phone, large text) the button drops below the text.
            Never zero: Android would measure the text at ~0 width, one character per line, blowing up the row height. */}
        <View style={[styles.info, { flexBasis: 96 * fontScale, minWidth: 96 * fontScale }]}>
          <AppText variant="body" weight="bold">
            {item.name}
          </AppText>
          <AppText variant="secondary" tone="muted" numberOfLines={1} style={{ marginTop: 2 }}>
            {item.description}
          </AppText>
          <AppText variant="price" weight="bold" numberOfLines={1} style={{ marginTop: space.xs }}>
            Rs. {parseFloat(item.price).toFixed(2)}
          </AppText>
        </View>

        {quantity > 0 && !disabled ? (
          <Stepper
            filled
            name={item.name}
            quantity={quantity}
            onDecrease={decrease}
            onIncrease={() => dispatch(updateQuantity({ id, type: 'increase' }))}
          />
        ) : (
          <TouchableOpacity
            onPress={() => onAdd(item)}
            disabled={disabled}
            style={[styles.add, disabled && styles.addDisabled]}
            accessibilityRole="button"
            accessibilityLabel={`Add ${item.name}`}
            accessibilityState={{ disabled }}
          >
            <AppText variant="caption" weight="bold" tone={disabled ? 'subtle' : 'brand'}>
              Add
            </AppText>
          </TouchableOpacity>
        )}
      </View>
    </Card>
  );
};

const useStyles = makeStyles(({ color }) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm + space.xs, padding: space.sm + space.xs },
  thumb: { width: 60, height: 60, borderRadius: radius.thumb, backgroundColor: color.field },
  body: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm + space.xs },
  info: { flexGrow: 1, flexShrink: 1, justifyContent: 'center' },
  add: { minHeight: 48, minWidth: 68, paddingHorizontal: space.md, borderRadius: radius.ctl, borderWidth: 1.5, borderColor: color.brandStrong, alignItems: 'center', justifyContent: 'center' },
  addDisabled: { borderColor: 'transparent', backgroundColor: color.field },
}));

export default React.memo(MenuRow);
