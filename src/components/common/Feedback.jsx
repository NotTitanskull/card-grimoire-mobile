/**
 * @file Success/error message display with live accessibility feedback. Renders nothing when the
 * message is empty.
 */

import { Text } from 'react-native';
import { styles } from '@/styles/theme';

/**
 * Render a nonempty message with success/error styling and live accessibility feedback.
 */
export default function Feedback({ message = '', error = false }) {
  if (!message) return null;
  return (
    <Text
      accessibilityLiveRegion="polite"
      role={error ? 'alert' : undefined}
      style={error ? styles.error : styles.success}
    >
      {message}
    </Text>
  );
}
