/**
 * @file Shared button with consistent appearance, disabled/busy states, optional danger styling, and
 * accessibility labels.
 */

import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '@/styles/theme';

/**
 * Render a labeled action and prevent presses while disabled or busy; expose those states to
 * accessibility tools.
 */
export default function ActionButton({
  label,
  onPress,
  accessibilityLabel = label,
  secondary = false,
  disabled = false,
  busy = false,
  danger = false,
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        local.button,
        secondary && local.secondary,
        (disabled || busy) && { opacity: 0.5 },
        pressed && { opacity: 0.75 },
      ]}
    >
      {busy && <ActivityIndicator color={secondary ? colors.gold : colors.background} />}
      <Text
        style={[
          local.label,
          secondary && { color: colors.text },
          danger && { color: colors.danger },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const local = StyleSheet.create({
  button: {
    minHeight: 48,
    minWidth: 48,
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: colors.gold,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  secondary: { backgroundColor: colors.raised, borderColor: colors.border, borderWidth: 1 },
  label: { color: colors.background, fontSize: 16, fontWeight: '700', textAlign: 'center' },
});
