/**
 * @file Pure ownership validation, saved-data parsing, variant matching, and immutable collection
 * updates. Performs no network or storage operations.
 */

/**
 * Versioned device-storage key; this is a storage namespace, not a filesystem path.
 */
export const COLLECTION_KEY = '@card-grimoire/mobile-collection/v1';

/**
 * Allowed card-condition labels shared by validation and form controls.
 */
export const CONDITIONS = [
  'Near Mint',
  'Lightly Played',
  'Moderately Played',
  'Heavily Played',
  'Damaged',
];

/**
 * User-facing labels for Scryfall finish codes.
 */
export const FINISH_LABELS = { nonfoil: 'Nonfoil', foil: 'Foil', etched: 'Etched' };

/**
 * Convert a user-entered USD price to integer cents, avoiding floating-point money
 * calculations.
 *
 * @param value - Price text; an empty string means unknown.
 * @returns Integer cents, or null for an unknown price.
 * @throws If the text is malformed or the amount exceeds safe integer precision.
 */
export function purchasePriceMinor(value) {
  const text = value.trim();
  if (!text) return null;
  if (!/^\d+(?:\.\d{1,2})?$/.test(text))
    throw new Error('Enter a purchase price such as 4 or 4.50, or leave it blank.');
  const [dollars, cents = ''] = text.split('.');
  const amount = Number(dollars) * 100 + Number(cents.padEnd(2, '0'));
  if (!Number.isSafeInteger(amount)) throw new Error('Purchase price is too large.');
  return amount;
}

/**
 * Apply ownership defaults and validate quantity, condition, available finish, purchase price,
 * and flags.
 *
 * @param card - The selected normalized printing.
 * @param options - Ownership values supplied by a form or saved entry.
 * @returns Validated ownership details.
 * @throws If any ownership value is invalid for the printing.
 */
function detailsFor(card, options = {}) {
  const details = {
    quantity: options.quantity ?? 1,
    condition: options.condition ?? 'Near Mint',
    finish: options.finish ?? card.finishes?.[0] ?? 'nonfoil',
    purchasePriceMinor: options.purchasePriceMinor ?? null,
    favorite: options.favorite ?? false,
    availableForTrade: options.availableForTrade ?? false,
  };
  if (!Number.isSafeInteger(details.quantity) || details.quantity < 1 || details.quantity > 9999)
    throw new Error('Quantity must be a whole number from 1 to 9,999.');
  if (!CONDITIONS.includes(details.condition)) throw new Error('Choose a valid card condition.');
  if (
    !['nonfoil', 'foil', 'etched'].includes(details.finish) ||
    !(card.finishes || ['nonfoil']).includes(details.finish)
  )
    throw new Error('Choose an available finish for this printing.');
  if (
    details.purchasePriceMinor !== null &&
    (!Number.isSafeInteger(details.purchasePriceMinor) || details.purchasePriceMinor < 0)
  )
    throw new Error('Purchase price must be a valid nonnegative amount.');
  if (typeof details.favorite !== 'boolean' || typeof details.availableForTrade !== 'boolean')
    throw new Error('Invalid collection flags.');
  return details;
}

/**
 * Match a printing and all ownership metadata so only equivalent collection variants merge.
 *
 * @param entry - An existing ownership entry.
 * @param card - The incoming printing.
 * @param details - Validated ownership metadata.
 * @returns Whether printing and ownership fields match.
 */
function sameVariant(entry, card, details) {
  return (
    entry.card.id === card.id &&
    ['condition', 'finish', 'purchasePriceMinor', 'favorite', 'availableForTrade'].every(
      (key) => entry[key] === details[key],
    )
  );
}

/**
 * Validate versioned saved entries and supply missing fields from the older mobile format.
 *
 * @param raw - Saved JSON text, or null when no collection has been saved.
 * @returns Validated entries; null storage produces an empty collection.
 * @throws If JSON, format version, entry IDs, or saved data are invalid.
 */
export function parseCollection(raw) {
  if (raw === null) return [];
  const saved = JSON.parse(raw);
  if (saved.version !== 1 || !Array.isArray(saved.entries))
    throw new Error('Unsupported collection format.');
  const ids = new Set();
  return saved.entries.map((entry) => {
    if (
      !entry.card ||
      typeof entry.card.id !== 'string' ||
      typeof entry.card.name !== 'string' ||
      !['typeLine', 'setName', 'setCode', 'collectorNumber', 'rarity', 'manaCost'].every(
        (key) => typeof entry.card[key] === 'string',
      ) ||
      !Array.isArray(entry.card.faces) ||
      !entry.card.faces.length ||
      !entry.card.faces.every(
        (face) => typeof face.name === 'string' && typeof face.text === 'string',
      ) ||
      typeof entry.addedAt !== 'string' ||
      !Number.isFinite(Date.parse(entry.addedAt))
    )
      throw new Error('Invalid saved collection.');
    // Older mobile collections have no entry ID or ownership fields. Preserve them with defaults.
    const normalized = {
      ...entry,
      ...detailsFor(entry.card, entry),
      id: entry.id ?? entry.card.id,
    };
    if (typeof normalized.id !== 'string' || ids.has(normalized.id))
      throw new Error('Duplicate or invalid collection entry.');
    ids.add(normalized.id);
    return normalized;
  });
}

/**
 * Create a new ownership variant or increase the quantity of an existing matching variant.
 *
 * @param entries - Current entries, which are not mutated.
 * @param card - The normalized printing to add.
 * @param options - Ownership metadata; omitted values use collection defaults.
 * @returns A new entries array.
 * @throws If ownership details or the merged quantity are invalid.
 */
export function addCard(entries, card, options = {}) {
  const details = detailsFor(card, options);
  const existing = entries.find((entry) => sameVariant(entry, card, details));
  if (existing) return setQuantity(entries, existing.id, existing.quantity + details.quantity);
  const id = JSON.stringify([
    card.id,
    details.condition,
    details.finish,
    details.purchasePriceMinor,
    details.favorite,
    details.availableForTrade,
  ]);
  return [...entries, { id, card, ...details, addedAt: new Date().toISOString() }];
}

/**
 * Replace one existing entry quantity without changing other entry objects or removing the
 * entry.
 *
 * @param entries - Current entries.
 * @param id - Ownership-entry ID, not the Scryfall printing ID.
 * @param quantity - Whole-number quantity from 1 through 9,999.
 * @returns A new entries array; unmatched IDs leave entry contents unchanged.
 * @throws If the quantity is invalid.
 */
export function setQuantity(entries, id, quantity) {
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 9999)
    throw new Error('Quantity must be a whole number from 1 to 9,999.');
  return entries.map((entry) => (entry.id === id ? { ...entry, quantity } : entry));
}

/**
 * Remove the entire ownership variant identified by its entry ID.
 *
 * @param entries - Current entries.
 * @param id - Ownership-entry ID to remove.
 * @returns A new array without that entry; other variants remain.
 */
export function removeCard(entries, id) {
  return entries.filter((entry) => entry.id !== id);
}
