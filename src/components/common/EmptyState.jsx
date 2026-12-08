/**
 * @file Reusable explanatory panel for empty lists or unavailable content, with optional action
 * children.
 */

import { Text, View } from 'react-native';
import { styles } from '@/styles/theme';

/**
 * Display a title, explanation, and optional children when a view has no useful items to show.
 */
export default function EmptyState({ title, message, children = null }) {
  return (
    <View style={styles.panel}>
      <Text style={styles.heading}>{title}</Text>
      <Text style={styles.muted}>{message}</Text>
      {children}
    </View>
  );
}
