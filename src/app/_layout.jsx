/**
 * @file Root navigation and application-wide providers. Configures the stack, search sheet, status
 * bar, and card-details screen.
 */

import { Stack } from 'expo-router';
import { Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AppProviders from '@/contexts/AppProviders';
import { colors } from '@/styles/theme';

/**
 * Keep the tab group as the stack anchor when opening a route such as search directly.
 */
export const unstable_settings = { anchor: '(tabs)' };

/**
 * Mount shared state and define stack navigation, including platform-specific search-sheet
 * presentation.
 */
export default function RootLayout() {
  return (
    <AppProviders>
      <StatusBar style="light" />
      <Stack
        id={undefined}
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="search"
          options={{
            title: 'Add Cards',
            presentation: Platform.OS === 'web' ? 'transparentModal' : 'formSheet',
            headerShown: false,
            animation: Platform.OS === 'web' ? 'none' : 'slide_from_bottom',
            contentStyle: {
              backgroundColor: Platform.OS === 'web' ? 'transparent' : colors.drawer,
            },
            sheetAllowedDetents: [0.75, 0.94],
            sheetInitialDetentIndex: 0,
            sheetGrabberVisible: false,
            sheetCornerRadius: 24,
            gestureEnabled: true,
          }}
        />
        <Stack.Screen name="card/[id]" options={{ title: 'Card Details' }} />
      </Stack>
    </AppProviders>
  );
}
