/**
 * @file Giving/receiving comparison with owned-quantity limits and finish-specific USD estimates.
 * Draft actions do not modify collection storage.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import CardArtwork from '@/components/cards/CardArtwork';
import TradeGivingPicker from '@/components/trade/TradeGivingPicker';
import ActionButton from '@/components/common/ActionButton';
import Feedback from '@/components/common/Feedback';
import { useCollection } from '@/contexts/CollectionContext';
import { useTrade } from '@/contexts/TradeContext';
import useTradePrices from '@/hooks/useTradePrices';
import { FINISH_LABELS } from '@/domain/collectionRules';
import { estimate } from '@/domain/tradeRules';
import { colors, styles } from '@/styles/theme';

const currencyFormatter = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' });
const usd = (cents) => currencyFormatter.format(cents / 100);

/**
 * Display one draft line, its market price, quantity limits, and parent-supplied change/remove
 * actions.
 */
function TradeLine({ line, maximum, giving, unitPrice, loading, onChange, onRemove }) {
  const side = giving ? 'giving' : 'receiving';
  return (
    <View
      style={{ gap: 12, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.border }}
    >
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <CardArtwork card={line.card} thumbnail style={{ width: 44, height: 62 }} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[styles.body, { fontWeight: '700' }]}>{line.card.name}</Text>
          <Text style={styles.muted}>
            {line.card.setCode.toUpperCase()} · #{line.card.collectorNumber} · {line.condition} ·{' '}
            {FINISH_LABELS[line.finish]}
          </Text>
          <Text style={styles.muted}>
            {loading
              ? 'Loading price…'
              : unitPrice === null || unitPrice === undefined
                ? 'Price unavailable'
                : `${usd(unitPrice)} each`}
          </Text>
        </View>
      </View>
      {giving && line.quantity > maximum && (
        <Text style={styles.error}>
          Only {maximum} copies are currently owned. Reduce the quantity or remove this entry.
        </Text>
      )}
      <View style={styles.row}>
        <ActionButton
          secondary
          label="−"
          accessibilityLabel={`Decrease ${side} quantity for ${line.card.name}`}
          disabled={line.quantity <= 1 || maximum < 1}
          onPress={() => onChange(Math.min(line.quantity - 1, maximum))}
        />
        <Text style={[styles.body, { fontWeight: '700', minWidth: 36, textAlign: 'center' }]}>
          ×{line.quantity}
        </Text>
        <ActionButton
          secondary
          label="+"
          accessibilityLabel={`Increase ${side} quantity for ${line.card.name}`}
          disabled={line.quantity >= maximum}
          onPress={() => onChange(line.quantity + 1)}
        />
        <View style={{ flex: 1 }} />
        <ActionButton
          secondary
          label="×"
          accessibilityLabel={`Remove ${line.card.name} from ${side}`}
          onPress={onRemove}
        />
      </View>
    </View>
  );
}

/**
 * Coordinate draft selections, ownership limits, market estimates, and comparison feedback.
 */
export default function TradeScreen() {
  const trade = useTrade();
  const { entries, ready, loadError } = useCollection();
  const ownedQuantities = useMemo(
    () => new Map(entries.map((entry) => [entry.id, entry.quantity])),
    [entries],
  );
  const [picker, setPicker] = useState(false);
  const [clearing, setClearing] = useState(false);
  const market = useTradePrices([...trade.giving, ...trade.receiving]);
  const givingTotal = estimate(trade.giving, market.prices);
  const receivingTotal = estimate(trade.receiving, market.prices);

  /**
   * Format a side total, keeping loading, unavailable, and partially priced totals explicit.
   */
  function totalLabel(value, count) {
    if (!count) return usd(0);
    if (market.loading) return 'Loading…';
    if (market.error || value.total === null || value.missing === count) return 'Unavailable';
    return `${usd(value.total)}${value.missing ? ' (priced cards only)' : ''}`;
  }
  let comparison = 'Add cards to both sides to compare.';
  if (trade.giving.length && trade.receiving.length) {
    if (market.loading) comparison = 'Loading market estimates…';
    else if (
      market.error ||
      givingTotal.missing ||
      receivingTotal.missing ||
      givingTotal.total === null ||
      receivingTotal.total === null
    )
      comparison = 'Some prices are unavailable. A full value difference cannot be calculated.';
    else {
      const difference = receivingTotal.total - givingTotal.total;
      comparison =
        difference === 0
          ? 'Both sides have the same estimated value.'
          : `${difference > 0 ? 'Receiving' : 'Giving'} is worth ${usd(Math.abs(difference))} more.`;
    }
  }
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>PLAN YOUR NEXT EXCHANGE</Text>
      <Text accessibilityRole="header" style={styles.title}>
        Trade
      </Text>
      <Text style={styles.muted}>
        Compare cards before making a trade. Selections here do not change your collection.
      </Text>
      <Feedback error message={loadError} />
      {[true, false].map((giving) => {
        const lines = giving ? trade.giving : trade.receiving;
        return (
          <View key={giving ? 'giving' : 'receiving'} style={styles.panel}>
            <View style={styles.row}>
              <MaterialIcons
                name={giving ? 'arrow-upward' : 'arrow-downward'}
                size={23}
                color={colors.gold}
              />
              <Text accessibilityRole="header" style={[styles.heading, { flex: 1 }]}>
                {giving ? 'You give' : 'You receive'}
              </Text>
              <ActionButton
                label="Add card"
                accessibilityLabel={giving ? 'Add card from collection' : 'Add card to receive'}
                disabled={giving && (!ready || !entries.length)}
                onPress={() =>
                  giving
                    ? setPicker(true)
                    : router.push({ pathname: '/search', params: { purpose: 'receive' } })
                }
              />
            </View>
            {!lines.length && (
              <Text style={styles.muted}>
                {giving
                  ? 'Choose owned cards to include in this trade.'
                  : 'Find the cards you expect to receive.'}
              </Text>
            )}
            {lines.map((line) => (
              <TradeLine
                key={line.id}
                line={line}
                giving={giving}
                maximum={giving ? ownedQuantities.get(line.id) || 0 : 9999}
                unitPrice={market.prices[line.card.id]?.[line.finish]}
                loading={market.loading}
                onChange={(quantity) =>
                  giving
                    ? trade.changeGiving(line.id, quantity, ownedQuantities.get(line.id) || 0)
                    : trade.changeReceiving(line.id, quantity)
                }
                onRemove={() =>
                  giving ? trade.removeGiving(line.id) : trade.removeReceiving(line.id)
                }
              />
            ))}
            <View
              style={[
                styles.row,
                {
                  borderTopWidth: 1,
                  borderTopColor: colors.border,
                  paddingTop: 12,
                  justifyContent: 'space-between',
                },
              ]}
            >
              <Text style={styles.muted}>Estimated total</Text>
              <Text style={[styles.body, { fontWeight: '700' }]}>
                {totalLabel(giving ? givingTotal : receivingTotal, lines.length)}
              </Text>
            </View>
          </View>
        );
      })}
      <View style={styles.panel}>
        <Text style={styles.heading}>Value difference</Text>
        <Text accessibilityLiveRegion="polite" style={styles.body}>
          {comparison}
        </Text>
        <Feedback error message={market.error} />
        {!!market.error && <ActionButton secondary label="Retry prices" onPress={market.retry} />}
        <Text style={styles.muted}>
          Scryfall market estimates in USD, before condition adjustments. Missing prices are not
          treated as zero.
        </Text>
      </View>
      {(trade.giving.length > 0 || trade.receiving.length > 0) &&
        (clearing ? (
          <View style={styles.panel}>
            <Text style={styles.body}>Clear both sides of this comparison?</Text>
            <ActionButton secondary label="Keep selections" onPress={() => setClearing(false)} />
            <ActionButton
              secondary
              danger
              label="Clear selections"
              onPress={() => {
                trade.clear();
                setClearing(false);
              }}
            />
          </View>
        ) : (
          <ActionButton secondary label="Clear comparison" onPress={() => setClearing(true)} />
        ))}
      <Text style={styles.muted}>
        This comparison stays while you move between pages. It resets when the app restarts.
      </Text>
      {picker && (
        <TradeGivingPicker
          entries={entries}
          selectedIds={trade.giving.map((line) => line.id)}
          onSelect={trade.addGiving}
          onClose={() => setPicker(false)}
        />
      )}
    </ScrollView>
  );
}
