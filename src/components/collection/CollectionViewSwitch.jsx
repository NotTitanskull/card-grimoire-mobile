/**
 * @file Accessible Cards/Binders selector. Reports the requested view to CollectionScreen rather than
 * owning collection data.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/styles/theme';

/**
 * Render the value-selected Cards/Binders tabs and call onChange with the selected view name.
 */
export default function CollectionViewSwitch({ value, onChange }) {
  return (
    <View role="tablist" accessibilityLabel="Collection views" style={local.switch}>
      {['cards', 'binders'].map((option) => (
        <Pressable
          key={option}
          accessibilityRole="tab"
          accessibilityLabel={option === 'cards' ? 'Cards' : 'Binders'}
          aria-selected={value === option}
          accessibilityState={{ selected: value === option }}
          onPress={() => onChange(option)}
          style={({ pressed }) => [
            local.tab,
            value === option && local.selected,
            pressed && { opacity: 0.75 },
          ]}
        >
          <MaterialIcons
            name={option === 'cards' ? 'collections-bookmark' : 'menu-book'}
            size={20}
            color={value === option ? colors.background : colors.muted}
            accessibilityElementsHidden
            aria-hidden
          />
          <Text style={[local.label, value === option && { color: colors.background }]}>
            {option === 'cards' ? 'Cards' : 'Binders'}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
const local = StyleSheet.create({
  switch: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  tab: {
    flex: 1,
    minHeight: 46,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
  },
  selected: { backgroundColor: colors.gold },
  label: { color: colors.muted, fontSize: 15, fontWeight: '700' },
});
