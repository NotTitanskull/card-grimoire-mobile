/**
 * @file Pure trade-line updates, quantity limits, price parsing, and estimates in integer cents.
 * Missing market prices stay distinct from zero.
 */

import { addCard } from './collectionRules.js';

/**
 * Copy one owned variant into the giving side at quantity one, without adding it twice.
 *
 * @param lines - Current giving lines.
 * @param entry - An entry with at least one owned copy.
 * @returns Updated giving lines; collection entries are not mutated.
 * @throws If the entry does not represent a positive owned quantity.
 */
export function addGiving(lines, entry) {
  if (!entry || !Number.isSafeInteger(entry.quantity) || entry.quantity < 1)
    throw new Error('Choose a card you currently own.');
  if (lines.some((line) => line.id === entry.id)) return lines;
  return [...lines, { ...entry, quantity: 1 }];
}

/**
 * Create or merge a receiving variant using quantity, condition, and finish only.
 *
 * @param lines - Current receiving lines.
 * @param card - The expected printing.
 * @param details - Receiving quantity, condition, and finish.
 * @returns Updated receiving lines; collection storage is not touched.
 * @throws If receiving details or the merged quantity are invalid.
 */
export function addReceiving(lines, card, details) {
  return addCard(lines, card, {
    quantity: details.quantity,
    condition: details.condition,
    finish: details.finish,
  });
}

/**
 * Change a draft line quantity while respecting its ownership/receiving limit.
 *
 * @param lines - Giving or receiving lines.
 * @param id - Draft-line ID.
 * @param quantity - Requested positive whole-number quantity.
 * @param maximum - Available copies; receiving defaults to the app limit of 9,999.
 * @returns A new lines array.
 * @throws If quantity exceeds its maximum or the application limit.
 */
export function changeTradeQuantity(lines, id, quantity, maximum = 9999) {
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > maximum || quantity > 9999)
    throw new Error('Choose a quantity within the available number of copies.');
  return lines.map((line) => (line.id === id ? { ...line, quantity } : line));
}

/**
 * Convert an API price string to integer cents while preserving missing/invalid prices as
 * unknown.
 *
 * @param value - Scryfall decimal price text or an unavailable value.
 * @returns Integer cents (including zero), or null if unavailable/invalid.
 */
export function priceInCents(value) {
  if (typeof value !== 'string' || !/^\d+(?:\.\d{1,2})?$/.test(value)) return null;
  const [dollars, cents = ''] = value.split('.');
  const amount = Number(dollars) * 100 + Number(cents.padEnd(2, '0'));
  return Number.isSafeInteger(amount) ? amount : null;
}

/**
 * Sum known finish-specific prices and count unpriced lines without treating missing prices as
 * zero.
 *
 * @param lines - Trade lines with quantities and finishes.
 * @param prices - Printing-ID lookup of integer-cent prices by finish.
 * @returns An object containing total cents and a missing-line count; total is null on unsafe
 *   overflow.
 */
export function estimate(lines, prices) {
  let total = 0;
  let missing = 0;
  for (const line of lines) {
    const price = prices[line.card.id]?.[line.finish];
    if (price === null || price === undefined) {
      missing += 1;
      continue;
    }
    total += price * line.quantity;
    if (!Number.isSafeInteger(total)) return { total: null, missing };
  }
  return { total, missing };
}
