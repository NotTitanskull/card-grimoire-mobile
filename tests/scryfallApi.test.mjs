/**
 * @file Node tests using mocked fetch/timers for normalization, search/printing queries, HTTP
 * failures, price batches, cancellation, and timeout messages.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getCardPrintings,
  getPrintingPrices,
  normalizeCard,
  searchCards,
} from '../src/services/scryfallApi.js';
test('double-faced card retains rules and artwork for each face', () => {
  const card = normalizeCard({
    id: '1',
    name: 'Front // Back',
    card_faces: [
      { name: 'Front', oracle_text: 'Front rules', image_uris: { normal: 'front' } },
      { name: 'Back', oracle_text: 'Back rules', image_uris: { normal: 'back' } },
    ],
  });
  assert.equal(card.image, 'front');
  assert.equal(card.faces[1].image, 'back');
  assert.equal(card.faces[1].text, 'Back rules');
});
test('search encodes query, handles no matches and explains HTTP/network failures', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async (url) => {
      assert.match(url, /q=c%3Ared%20t%3Adragon/);
      return { status: 404 };
    };
    assert.deepEqual(await searchCards('c:red t:dragon'), { cards: [], total: 0, hasMore: false });
    globalThis.fetch = async () => ({ status: 429, ok: false });
    await assert.rejects(searchCards('Bolt'), /busy/);
    globalThis.fetch = async () => {
      throw new TypeError('Failed to fetch');
    };
    await assert.rejects(searchCards('Bolt'), /internet connection/);
    await assert.rejects(searchCards('   '), /Enter a card name/);
  } finally {
    globalThis.fetch = original;
  }
});

test('printing lookup uses Oracle identity, paper filter, printing uniqueness and pagination', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async (url) => {
      const parsed = new URL(url);
      assert.equal(
        parsed.searchParams.get('q'),
        'oracleid:4457ed35-7c10-48c8-9776-456485fdf070 game:paper',
      );
      assert.equal(parsed.searchParams.get('unique'), 'prints');
      assert.equal(parsed.searchParams.get('page'), '2');
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: [
            {
              id: 'printing',
              name: 'Bolt',
              oracle_id: 'oracle',
              finishes: ['foil'],
              image_uris: {
                thumb: 'https://example.com/thumb.webp',
                grid: 'https://example.com/grid.webp',
              },
            },
          ],
          total_cards: 2,
          has_more: false,
        }),
      };
    };
    const result = await getCardPrintings('4457ed35-7c10-48c8-9776-456485fdf070', 2);
    assert.equal(result.cards[0].oracleId, 'oracle');
    assert.deepEqual(result.cards[0].finishes, ['foil']);
    assert.equal(result.cards[0].thumbnail, 'https://example.com/thumb.webp');
    assert.equal(result.cards[0].image, 'https://example.com/grid.webp');
  } finally {
    globalThis.fetch = original;
  }
});

test('price lookup batches at 75 and keeps missing and finish-specific estimates distinct', async () => {
  const original = globalThis.fetch;
  const batches = [];
  try {
    globalThis.fetch = async (url, options) => {
      assert.match(url, /cards\/collection$/);
      assert.equal(options.method, 'POST');
      assert.equal(options.headers['Content-Type'], 'application/json');
      const identifiers = JSON.parse(options.body).identifiers;
      batches.push(identifiers.length);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: identifiers.map(({ id }) => ({
            id,
            prices: { usd: '0.00', usd_foil: '2.50', usd_etched: null },
          })),
        }),
      };
    };
    const prices = await getPrintingPrices(
      Array.from({ length: 76 }, (_, index) => `card-${index}`),
    );
    assert.deepEqual(batches, [75, 1]);
    assert.deepEqual(prices['card-0'], { nonfoil: 0, foil: 250, etched: null });
  } finally {
    globalThis.fetch = original;
  }
});

test('a canceled request never fetches and does not poison the next request', async (t) => {
  const original = globalThis.fetch;
  const queries = [];
  t.after(() => {
    globalThis.fetch = original;
  });
  globalThis.fetch = async (url) => {
    queries.push(new URL(url).searchParams.get('q'));
    return { status: 404 };
  };
  const canceled = new AbortController();
  canceled.abort();
  await assert.rejects(searchCards('Already canceled', 1, canceled.signal), { name: 'AbortError' });

  const queued = new AbortController();
  const first = searchCards('First');
  const abandoned = searchCards('Abandoned', 1, queued.signal);
  const rejected = assert.rejects(abandoned, { name: 'AbortError' });
  queued.abort();
  const next = searchCards('Next');
  await Promise.all([first, rejected, next]);
  assert.deepEqual(queries, ['First', 'Next']);
});

test('canceling an in-flight request aborts fetch and allows another search', async (t) => {
  const original = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = original;
  });
  const controller = new AbortController();
  let fetched;
  const started = new Promise((resolve) => {
    fetched = resolve;
  });
  globalThis.fetch = (_url, { signal }) => {
    fetched();
    return new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(new DOMException('Canceled', 'AbortError')), {
        once: true,
      });
    });
  };
  const pending = searchCards('Cancel me', 1, controller.signal);
  const rejected = assert.rejects(pending, { name: 'AbortError' });
  await started;
  controller.abort();
  await rejected;
  globalThis.fetch = async () => ({ status: 404 });
  assert.equal((await searchCards('Try again')).total, 0);
});

test('a stalled request times out with an actionable error', async (t) => {
  const original = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = original;
  });
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() });
  let fetched = false;
  globalThis.fetch = (_url, { signal }) => {
    fetched = true;
    return new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(new DOMException('Canceled', 'AbortError')), {
        once: true,
      });
    });
  };
  const pending = searchCards('Slow network');
  const rejected = assert.rejects(pending, /timed out.*connection/);
  // Let the rate-limit queue schedule its timer, then start the mocked fetch.
  for (let step = 0; step < 8; step += 1) await Promise.resolve();
  t.mock.timers.tick(120);
  for (let step = 0; step < 8; step += 1) await Promise.resolve();
  assert.equal(fetched, true);
  t.mock.timers.tick(15000);
  await rejected;
});
