import { useEffect, type EffectCallback } from 'react';
import { useIsFocused } from 'expo-router';

/**
 * Runs `effect` each time the screen comes to the front, like expo-router's useFocusEffect.
 * Use it on a screen that a Stack.Protected guard can open by itself (Home, after signing in): there
 * expo-router 58.1's useFocusEffect asks navigation.isFocused() while the stored state still names the
 * sign-in screen, is told "no", and gets no focus event afterwards, so it never runs. useIsFocused() is right.
 * Wrap `effect` in useCallback.
 */
export function useScreenFocusEffect(effect: EffectCallback) {
  const focused = useIsFocused();
  useEffect(() => (focused ? effect() : undefined), [focused, effect]);
}
