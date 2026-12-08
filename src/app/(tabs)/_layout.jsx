/**
 * @file Bottom-tab navigation for Home, Collection, and Trade. Defines labels, icons, colors, and
 * safe-area spacing.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/styles/theme';

/**
 * Render Home, Collection, and Trade tabs with shared styling and device safe-area padding.
 */
export default function TabLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      id={undefined}
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 64 + insets.bottom,
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 8),
        },
        tabBarActiveTintColor: colors.gold,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        tabBarIcon: ({ color, focused }) =>
          route.name !== 'index' ? (
            <MaterialIcons
              name={route.name === 'trade' ? 'swap-horiz' : 'collections-bookmark'}
              size={25}
              color={focused ? colors.gold : colors.muted}
              accessibilityElementsHidden
              aria-hidden
            />
          ) : (
            <Text style={{ color, fontSize: 25 }} accessibilityElementsHidden aria-hidden>
              ⌂
            </Text>
          ),
      })}
    >
      <Tabs.Screen name="index" options={{ title: 'Card Grimoire', tabBarLabel: 'Home' }} />
      <Tabs.Screen
        name="collection"
        options={{ title: 'My Collection', tabBarLabel: 'Collection' }}
      />
      <Tabs.Screen name="trade" options={{ title: 'Trade', tabBarLabel: 'Trade' }} />
    </Tabs>
  );
}
