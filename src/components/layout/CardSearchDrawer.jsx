/**
 * @file Native search-sheet contents: visible handle, heading, close button, and body. Native
 * dragging/presentation comes from the root stack.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { Keyboard, Pressable, View } from 'react-native';
import DrawerHeading from '@/components/layout/DrawerHeading';
import { colors, drawerStyles } from '@/styles/theme';

// The native form sheet owns dragging; this header makes that affordance visible.

/**
 * Wrap native search content with a handle and heading; busy disables the explicit close action
 * during saves.
 */
export default function CardSearchDrawer({
  children,
  title = 'Add Cards',
  subtitle = '',
  icon = 'search',
  busy = false,
}) {
  /**
   * Close the explicit search action when idle, using Collection as the direct-link fallback.
   */
  function closeDrawer() {
    if (busy) return;
    Keyboard.dismiss();
    if (router.canGoBack()) router.back();
    else router.replace('/collection');
  }
  return (
    <View style={{ flex: 1, backgroundColor: colors.drawer }}>
      <View
        style={drawerStyles.handleArea}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View style={drawerStyles.handle} />
      </View>
      <View style={drawerStyles.header}>
        <DrawerHeading title={title} subtitle={subtitle} icon={icon} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close card search"
          disabled={busy}
          onPress={closeDrawer}
          style={({ pressed }) => [drawerStyles.close, pressed && { opacity: 0.6 }]}
        >
          <MaterialIcons name="close" size={24} color={colors.text} />
        </Pressable>
      </View>
      {children}
    </View>
  );
}
