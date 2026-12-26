import React, { useState } from 'react';
import { TextInput, TextInputInstance, TextInputProps, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText, families } from './AppText';
import { radius, space, type } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

const TOGGLE_SIZE = 48;

type FieldProps = TextInputProps & {
  label?: string;
  error?: string;
  secure?: boolean;
  ref?: React.Ref<TextInputInstance>;
};

export function Field({ label, error, secure = false, style, onFocus, onBlur, ...rest }: FieldProps) {
  const { color } = useTheme();
  const [revealed, setRevealed] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <View style={{ marginBottom: space.md }}>
      {label ? (
        <AppText variant="caption" weight="bold" style={{ marginBottom: space.xs + 2 }}>
          {label}
        </AppText>
      ) : null}

      {/* Relative wrapper: the toggle is positioned against THIS box, so it
          follows the input regardless of what renders above it. */}
      <View style={{ position: 'relative', justifyContent: 'center' }}>
        <TextInput
          style={[
            {
              backgroundColor: color.surface,
              borderRadius: radius.ctl,
              paddingHorizontal: space.md,
              paddingRight: secure ? TOGGLE_SIZE : space.md,
              minHeight: 52,
              fontFamily: families.regular,
              fontSize: type.control,
              color: color.ink,
              borderWidth: 1,
              borderColor: error ? color.danger : focused ? color.brandStrong : color.fieldBorder,
              // the focus or error ring thickens outward, so the text does not move
              ...(error || focused ? { outlineWidth: 1, outlineStyle: 'solid', outlineColor: error ? color.danger : color.brandStrong } : null),
            },
            style,
          ]}
          placeholderTextColor={color.subtle}
          secureTextEntry={secure && !revealed}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />

        {secure ? (
          <TouchableOpacity
            onPress={() => setRevealed((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
            style={{ position: 'absolute', right: 0, width: TOGGLE_SIZE, height: TOGGLE_SIZE, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons
              name={revealed ? 'eye-off-outline' : 'eye-outline'}
              size={22}
              color={color.muted}
            />
          </TouchableOpacity>
        ) : null}
      </View>

      {error ? (
        <AppText variant="caption" tone="danger" style={{ marginTop: space.xs }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
