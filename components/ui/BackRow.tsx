import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { space } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

/** The 48-high back arrow above a pushed screen's title. */
export function BackRow({ onPress }: { onPress: () => void }) {
  const { color } = useTheme();
  return (
    <View style={{ flexDirection: 'row', paddingHorizontal: space.sm }}>
      <TouchableOpacity
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
      >
        <Ionicons name="arrow-back" size={24} color={color.muted} />
      </TouchableOpacity>
    </View>
  );
}
