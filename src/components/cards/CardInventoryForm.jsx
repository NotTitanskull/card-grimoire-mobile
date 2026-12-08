/**
 * @file Ownership/receiving form for quantity, condition, and finish. Collection mode also captures
 * purchase price, favorite, and trade availability.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { CONDITIONS, FINISH_LABELS, purchasePriceMinor } from '@/domain/collectionRules';
import { colors, styles } from '@/styles/theme';
import CardArtwork from '@/components/cards/CardArtwork';
import ActionButton from '@/components/common/ActionButton';
import Feedback from '@/components/common/Feedback';

/**
 * Collect details and call onSave with validated values; onBusy reports pending saves and
 * onBack returns to printings.
 */
export default function CardInventoryForm({
  card,
  onSave,
  onBack,
  onBusy,
  purpose = 'collection',
}) {
  const [quantity, setQuantity] = useState('1');
  const [condition, setCondition] = useState('Near Mint');
  const [conditionOpen, setConditionOpen] = useState(false);
  const [finish, setFinish] = useState(card.finishes[0]);
  const [purchasePrice, setPurchasePrice] = useState('');
  const [favorite, setFavorite] = useState(false);
  const [availableForTrade, setAvailableForTrade] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(false);

  /**
   * Validate form values, prevent duplicate saves, and retain entered details when onSave
   * fails.
   */
  async function submit() {
    if (saveLock.current) return;
    setError('');
    Keyboard.dismiss();
    let details;
    try {
      if (!/^\d+$/.test(quantity.trim()) || Number(quantity) < 1 || Number(quantity) > 9999)
        throw new Error('Quantity must be a whole number from 1 to 9,999.');
      details = {
        quantity: Number(quantity),
        condition,
        finish,
        purchasePriceMinor: purchasePriceMinor(purchasePrice),
        favorite,
        availableForTrade,
      };
    } catch (failure) {
      setError(failure.message);
      return;
    }
    saveLock.current = true;
    setSaving(true);
    onBusy(true);
    try {
      await onSave(details);
    } catch (failure) {
      setError(failure.message);
    } finally {
      saveLock.current = false;
      setSaving(false);
      onBusy(false);
    }
  }

  /**
   * Render a controlled ownership flag with an accessible label and checked state.
   */
  function checkbox(label, value, setValue) {
    return (
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        aria-checked={value}
        accessibilityState={{ checked: value, disabled: saving }}
        disabled={saving}
        onPress={() => setValue(!value)}
        style={local.checkbox}
      >
        <MaterialIcons
          name={value ? 'check-box' : 'check-box-outline-blank'}
          size={25}
          color={value ? colors.gold : colors.muted}
        />
        <Text style={styles.body}>{label}</Text>
      </Pressable>
    );
  }
  return (
    <View style={{ gap: 18 }}>
      <View style={local.summary}>
        <CardArtwork card={card} style={{ width: 86, height: 120 }} />
        <View style={{ flex: 1, gap: 8 }}>
          <Text style={styles.heading}>{card.name}</Text>
          <Text style={styles.muted}>
            {card.setName} · {card.setCode.toUpperCase()} · #{card.collectorNumber}
          </Text>
        </View>
      </View>
      <Feedback error message={error} />
      <View style={local.fields}>
        <View style={local.field}>
          <Text style={styles.muted}>Condition</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Condition: ${condition}`}
            accessibilityState={{ expanded: conditionOpen, disabled: saving }}
            disabled={saving}
            onPress={() => setConditionOpen((value) => !value)}
            style={[styles.input, local.select]}
          >
            <Text style={styles.body}>{condition}</Text>
            <MaterialIcons name="expand-more" size={20} color={colors.muted} />
          </Pressable>
        </View>
        <View style={[local.field, { flex: 0.55 }]}>
          <Text style={styles.muted}>Quantity</Text>
          <TextInput
            style={styles.input}
            accessibilityLabel="Quantity"
            keyboardType="number-pad"
            value={quantity}
            onChangeText={setQuantity}
            editable={!saving}
          />
        </View>
      </View>
      {conditionOpen && (
        <View style={styles.panel}>
          {CONDITIONS.map((option) => (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityLabel={option}
              aria-checked={condition === option}
              accessibilityState={{ checked: condition === option }}
              onPress={() => {
                setCondition(option);
                setConditionOpen(false);
              }}
              style={local.option}
            >
              <MaterialIcons
                name={condition === option ? 'radio-button-checked' : 'radio-button-unchecked'}
                size={22}
                color={colors.gold}
              />
              <Text style={styles.body}>{option}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={styles.panel}>
        <Text style={styles.muted}>Finish</Text>
        <View role="radiogroup" accessibilityLabel="Finish" style={styles.row}>
          {card.finishes.map((option) => (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityLabel={FINISH_LABELS[option]}
              aria-checked={finish === option}
              accessibilityState={{ checked: finish === option, disabled: saving }}
              disabled={saving}
              onPress={() => setFinish(option)}
              style={local.option}
            >
              <MaterialIcons
                name={finish === option ? 'radio-button-checked' : 'radio-button-unchecked'}
                size={23}
                color={colors.gold}
              />
              <Text style={styles.body}>{FINISH_LABELS[option]}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      {purpose === 'collection' && (
        <>
          <View style={{ gap: 8 }}>
            <Text style={styles.muted}>Purchase price per copy (optional)</Text>
            <TextInput
              style={styles.input}
              accessibilityLabel="Purchase price per copy in USD"
              placeholder="0.00"
              placeholderTextColor={colors.muted}
              keyboardType="decimal-pad"
              value={purchasePrice}
              onChangeText={setPurchasePrice}
              editable={!saving}
            />
            <Text style={styles.muted}>USD — leave blank if unknown.</Text>
          </View>
          <View>
            {checkbox('Favorite', favorite, setFavorite)}
            {checkbox('Available for trade', availableForTrade, setAvailableForTrade)}
          </View>
        </>
      )}
      <ActionButton
        label={purpose === 'receive' ? 'Add to receiving' : 'Save to collection'}
        busy={saving}
        onPress={submit}
      />
      <ActionButton secondary label="Back to printings" disabled={saving} onPress={onBack} />
    </View>
  );
}
const local = StyleSheet.create({
  summary: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  fields: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  field: { flex: 1, minWidth: 100, gap: 8 },
  select: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingVertical: 6 },
  checkbox: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
});
