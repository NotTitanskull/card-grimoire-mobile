/**
 * @file Scryfall HTTP boundary: card normalization, search, printing lookup, and batched prices.
 * Centralizes request pacing, cancellation, timeouts, and readable failures.
 */

// Keep Scryfall's response format out of the screen components.
import { priceInCents } from '../domain/tradeRules.js';

const API_BASE = 'https://api.scryfall.com';
let previousRequest = Promise.resolve();
let lastRequestAt = 0;

/**
 * Extract supported image sizes in preferred order, removing empty and duplicate values.
 *
 * @param images - A Scryfall image_uris object.
 * @returns Ordered image URL candidates.
 */
function imageUrls(images) {
  return [
    ...new Set(
      [
        images?.grid,
        images?.normal,
        images?.jpeg,
        images?.png,
        images?.display,
        images?.small,
      ].filter(Boolean),
    ),
  ];
}

/**
 * Translate a Scryfall card response into the smaller snapshot used by screens and local
 * storage.
 *
 * @param card - Raw Scryfall card object, including face data when present.
 * @returns Normalized printing details, available finishes, artwork candidates, and rules for
 *   each face.
 */
export function normalizeCard(card) {
  const faces = card.card_faces?.length ? card.card_faces : [card];
  return {
    id: card.id,
    oracleId: card.oracle_id || '',
    name: card.name,
    finishes: (card.finishes || ['nonfoil']).filter((finish) =>
      ['nonfoil', 'foil', 'etched'].includes(finish),
    ),
    typeLine: card.type_line || '',
    manaCost:
      card.mana_cost ||
      faces
        .map((face) => face.mana_cost)
        .filter(Boolean)
        .join(' // '),
    setName: card.set_name || '',
    setCode: card.set || '',
    collectorNumber: card.collector_number || '',
    rarity: card.rarity || '',
    image: imageUrls(card.image_uris)[0] || imageUrls(faces[0]?.image_uris)[0] || null,
    images: imageUrls(card.image_uris || faces[0]?.image_uris),
    thumbnail:
      card.image_uris?.thumb ||
      card.image_uris?.small ||
      faces[0]?.image_uris?.thumb ||
      faces[0]?.image_uris?.small ||
      null,
    faces: faces.map((face) => ({
      name: face.name,
      typeLine: face.type_line || card.type_line || '',
      text: face.oracle_text || '',
      image: imageUrls(face.image_uris || card.image_uris)[0] || null,
      images: imageUrls(face.image_uris || card.image_uris),
      power: face.power || null,
      toughness: face.toughness || null,
      loyalty: face.loyalty || null,
    })),
  };
}

/**
 * Stop abandoned work before it uses a request slot or starts fetch.
 *
 * @param signal - Optional cancellation signal supplied by the caller.
 * @throws An AbortError when the signal is already aborted.
 */
function throwIfCancelled(signal) {
  if (signal?.aborted) {
    const error = new Error('Request cancelled.');
    error.name = 'AbortError';
    throw error;
  }
}

/**
 * Pace Scryfall request starts and centralize cancellation, the 15-second timeout, and
 * HTTP/network errors.
 *
 * @param path - API-relative path; the Scryfall base URL is added here.
 * @param signal - Optional caller cancellation signal.
 * @param options - Fetch options for requests such as the batched price POST.
 * @returns A promise for decoded JSON, or null for an HTTP 404.
 * @throws On cancellation, timeout, network failure, or an unsuccessful HTTP response.
 */
async function request(path, signal, options = {}) {
  throwIfCancelled(signal);
  // Pace starts across screens; canceled work does not consume a request slot.
  const turn = previousRequest.then(async () => {
    throwIfCancelled(signal);
    await new Promise((resolve) =>
      setTimeout(resolve, Math.max(0, 120 - (Date.now() - lastRequestAt))),
    );
    throwIfCancelled(signal);
    lastRequestAt = Date.now();
  });
  previousRequest = turn.catch(() => {});
  await turn;
  throwIfCancelled(signal);
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort);
  const timer = setTimeout(abort, 15000);
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'CardGrimoireMobile/1.0 (student collection app)',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
    if (response.status === 404) return null;
    if (response.status === 429)
      throw new Error('Scryfall is busy. Wait a moment, then try again.');
    if (!response.ok)
      throw new Error(`Scryfall could not complete the request (${response.status}). Try again.`);
    return await response.json();
  } catch (error) {
    if (signal?.aborted) throw error;
    if (controller.signal.aborted)
      throw new Error('The request timed out. Check your connection and try again.');
    if (error instanceof TypeError)
      throw new Error('Could not reach Scryfall. Check your internet connection and try again.');
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

/**
 * Search unique cards by an explicitly submitted query and page number.
 *
 * @param query - Card name or Scryfall query text.
 * @param page - One-based result page; defaults to the first page.
 * @param signal - Optional cancellation signal.
 * @returns A promise for normalized cards, total matches, and a hasMore flag.
 * @throws If the query is blank or the API request fails.
 */
export async function searchCards(query, page = 1, signal) {
  if (!query.trim()) throw new Error('Enter a card name before searching.');
  const data = await request(
    `/cards/search?q=${encodeURIComponent(query.trim())}&unique=cards&order=name&page=${page}`,
    signal,
  );
  if (!data) return { cards: [], total: 0, hasMore: false };
  return { cards: data.data.map(normalizeCard), total: data.total_cards, hasMore: data.has_more };
}

/**
 * Fetch one printing when card details are unavailable from saved entries or the in-memory
 * cache.
 *
 * @param id - Scryfall printing ID.
 * @param signal - Optional cancellation signal.
 * @returns A promise for a normalized card.
 * @throws If the link ID is invalid, the card is missing, or the request fails.
 */
export async function getCard(id, signal) {
  if (!/^[0-9a-f-]{36}$/i.test(id))
    throw new Error('This card link is invalid. Return to Search and select a card.');
  const data = await request(`/cards/${id}`, signal);
  if (!data) throw new Error('This card could not be found. Return to Search and try again.');
  return normalizeCard(data);
}

/**
 * Find paper printings of one Oracle card identity, ordered newest first.
 *
 * @param oracleId - Identity shared by printings of the same underlying card.
 * @param page - One-based printing-result page.
 * @param signal - Optional cancellation signal.
 * @returns A promise for normalized printings, total matches, and a hasMore flag.
 * @throws If the Oracle ID is invalid or the request fails.
 */
export async function getCardPrintings(oracleId, page = 1, signal) {
  if (!/^[0-9a-f-]{36}$/i.test(oracleId || ''))
    throw new Error('This card has no valid Oracle identity. Try a different search result.');
  const query = `oracleid:${oracleId} game:paper`;
  const data = await request(
    `/cards/search?q=${encodeURIComponent(query)}&unique=prints&order=released&dir=desc&page=${page}`,
    signal,
  );
  if (!data) return { cards: [], total: 0, hasMore: false };
  return { cards: data.data.map(normalizeCard), total: data.total_cards, hasMore: data.has_more };
}

/**
 * Fetch distinct printing IDs in batches of at most 75 and convert USD values to cents by
 * finish.
 *
 * @param printingIds - Scryfall printing IDs; duplicates are removed.
 * @param signal - Optional cancellation signal.
 * @returns A promise for prices indexed by printing ID and finish; unknown values remain null.
 * @throws If any batch request fails or is canceled.
 */
export async function getPrintingPrices(printingIds, signal) {
  const ids = [...new Set(printingIds)];
  const prices = {};
  for (let start = 0; start < ids.length; start += 75) {
    const data = await request('/cards/collection', signal, {
      method: 'POST',
      body: JSON.stringify({ identifiers: ids.slice(start, start + 75).map((id) => ({ id })) }),
    });
    for (const card of data?.data || []) {
      prices[card.id] = {
        nonfoil: priceInCents(card.prices?.usd),
        foil: priceInCents(card.prices?.usd_foil),
        etched: priceInCents(card.prices?.usd_etched),
      };
    }
  }
  return prices;
}
