/**
 * @file Fallback for unmatched routes. Shows a missing-page message and a button returning to Home.
 */

import { router } from 'expo-router';
import { View } from 'react-native';
import ActionButton from '@/components/common/ActionButton';
import EmptyState from '@/components/common/EmptyState';
import { styles } from '@/styles/theme';

/**
 * Offer a way back to Home when a requested route does not exist.
 */
export default function NotFound() {
  return (
    <View style={[styles.page, styles.content]}>
      <EmptyState title="Page not found" message="This page is not in your grimoire.">
        <ActionButton label="Return Home" onPress={() => router.replace('/')} />
      </EmptyState>
    </View>
  );
}
