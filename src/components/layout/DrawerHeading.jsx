/**
 * @file Shared search-drawer title, step subtitle, and icon used by both native and browser drawer
 * implementations.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Text, View } from 'react-native';
import { colors, drawerStyles } from '@/styles/theme';

/**
 * Render the title, optional subtitle, and current-step icon passed by the search drawer.
 */
export default function DrawerHeading({ title, subtitle = '', icon = 'search' }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
      <MaterialIcons
        name={icon === 'layers' ? 'layers' : icon === 'tune' ? 'tune' : 'search'}
        size={24}
        color={colors.gold}
        accessibilityElementsHidden
        aria-hidden
      />
      <View style={{ flex: 1, gap: 3 }}>
        <Text accessibilityRole="header" style={drawerStyles.title}>
          {title}
        </Text>
        {!!subtitle && <Text style={{ color: colors.muted, fontSize: 12 }}>{subtitle}</Text>}
      </View>
    </View>
  );
}
