import React, { useId, useState } from 'react';
import { Platform, TextInput, TextInputInstance, TextInputProps, TouchableOpacity, View } from 'react-native';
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
  const labelId = useId();
  const [revealed, setRevealed] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <View style={{ marginBottom: space.md }}>
      {label ? (
        <AppText nativeID={labelId} variant="caption" weight="bold" style={{ marginBottom: space.xs + 2 }}>
          {label}
        </AppText>
      ) : null}

      {/* Relative wrapper: the toggle is positioned against THIS box, so it
          follows the input regardless of what renders above it. The focus or error ring is this
          box's own border, always there and only changing colour, so the text does not move. (On Android an
          outline is drawn with square corners here, and on the TextInput itself it resets the padding.) */}
      <View
        style={{
          position: 'relative',
          justifyContent: 'center',
          margin: -1,
          borderWidth: 1,
          borderRadius: radius.ctl + 1,
          borderColor: error ? color.danger : focused ? color.brandStrong : 'transparent',
        }}
      >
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
            },
            style,
          ]}
          placeholderTextColor={color.subtle}
          // Android links to the visible label: an accessibilityLabel there can replace the typed text when read out
          accessibilityLabelledBy={label ? labelId : undefined}
          accessibilityLabel={Platform.OS === 'ios' ? label : undefined}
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
