/**
 * @file Home dashboard with owned-copy and printing totals, collection navigation, and suggested
 * search names.
 */

import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import ActionButton from '@/components/common/ActionButton';
import Feedback from '@/components/common/Feedback';
import { useCollection } from '@/contexts/CollectionContext';
import { colors, styles } from '@/styles/theme';

/**
 * Derive collection totals and present the dashboard entry points for search and collection
 * browsing.
 */
export default function HomeScreen() {
  const { entries, ready, loadError } = useCollection();
  const uniquePrintings = new Set(entries.map((entry) => entry.card.id)).size;
  const copies = entries.reduce((sum, entry) => sum + entry.quantity, 0);
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={local.hero}>
        <Text style={styles.eyebrow}>YOUR POCKET GRIMOIRE</Text>
        <Text accessibilityRole="header" style={local.heroTitle}>
          Every card.{'\n'}A new possibility.
        </Text>
        <Text style={styles.muted}>
          Discover Magic cards and keep your collection close at hand.
        </Text>
        <ActionButton label="Search Cards" onPress={() => router.navigate('/search')} />
      </View>
      <View style={styles.row}>
        <View style={local.stat}>
          <Text style={local.number}>{ready ? copies.toLocaleString() : '—'}</Text>
          <Text style={styles.muted}>Cards owned</Text>
        </View>
        <View style={local.stat}>
          <Text style={local.number}>{ready ? uniquePrintings.toLocaleString() : '—'}</Text>
          <Text style={styles.muted}>Unique printings</Text>
        </View>
      </View>
      <Feedback error message={loadError} />
      <View style={styles.panel}>
        <Text accessibilityRole="header" style={styles.heading}>
          Your collection, organized
        </Text>
        <Text style={styles.muted}>
          Save a card, track how many you own, and revisit its rules whenever you need them.
        </Text>
        <ActionButton
          secondary
          label="Open Collection"
          onPress={() => router.navigate('/collection')}
        />
      </View>
      <View style={styles.panel}>
        <Text accessibilityRole="header" style={styles.heading}>
          A little inspiration
        </Text>
        <Text style={styles.muted}>Try a familiar favorite to start your next search.</Text>
        <View style={styles.row}>
          {['Lightning Bolt', 'Sol Ring', 'Dogmeat'].map((query) => (
            <ActionButton
              key={query}
              secondary
              label={query}
              onPress={() => router.navigate({ pathname: '/search', params: { q: query } })}
            />
          ))}
        </View>
      </View>
      <Text style={local.footnote}>
        Card data and artwork provided by Scryfall. Magic: The Gathering is owned by Wizards of the
        Coast. This is an unofficial student project.
      </Text>
    </ScrollView>
  );
}
const local = StyleSheet.create({
  hero: { paddingVertical: 18, gap: 20 },
  heroTitle: { fontSize: 40, lineHeight: 47, fontWeight: '700', color: colors.text },
  stat: {
    flex: 1,
    minWidth: 120,
    padding: 18,
    borderRadius: 14,
    backgroundColor: colors.surface,
    gap: 4,
  },
  number: { fontSize: 32, fontWeight: '700', color: colors.gold },
  footnote: { color: colors.muted, fontSize: 12, lineHeight: 19 },
});
