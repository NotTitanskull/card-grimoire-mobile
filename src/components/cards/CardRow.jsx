/**
 * @file Reusable card summary linking to details. Optional children supply controls such as ownership
 * quantities and removal actions.
 */

import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import CardArtwork from '@/components/cards/CardArtwork';
import { colors, styles } from '@/styles/theme';

/**
 * Show a card summary linked to its details route, followed by any supplied children controls.
 */
export default function CardRow({ card, children = null }) {
  return (
    <View style={local.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`View details for ${card.name}`}
        onPress={() => router.push({ pathname: '/card/[id]', params: { id: card.id } })}
        style={({ pressed }) => [local.link, pressed && { opacity: 0.7 }]}
      >
        <CardArtwork card={card} thumbnail style={local.image} />
        <View style={local.info}>
          <Text style={local.name}>{card.name}</Text>
          <Text style={styles.muted}>{card.typeLine}</Text>
          <Text style={local.set}>
            {card.setName} · {card.rarity}
          </Text>
        </View>
        <Text style={local.chevron} accessibilityElementsHidden>
          ›
        </Text>
      </Pressable>
      {children && <View style={local.controls}>{children}</View>}
    </View>
  );
}
const local = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: 14,
    overflow: 'hidden',
  },
  link: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 13, minHeight: 120 },
  image: { width: 64, height: 90, borderRadius: 5, backgroundColor: colors.raised },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, gap: 5 },
  name: { color: colors.text, fontSize: 17, fontWeight: '700' },
  set: { color: colors.gold, fontSize: 12, lineHeight: 18, textTransform: 'capitalize' },
  chevron: { color: colors.gold, fontSize: 28 },
  controls: { borderTopWidth: 1, borderTopColor: colors.border, padding: 12, gap: 10 },
});
