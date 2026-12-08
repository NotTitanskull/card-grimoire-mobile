/**
 * @file Node tests for native/browser image headers, fallback ordering, older card snapshots, and
 * back-face artwork selection.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { artworkUrls, imageSource } from '../src/utils/cardImageSources.js';
test('native artwork requests identify the app while web images retain browser headers', () => {
  const uri = 'https://cards.scryfall.io/grid/front/test.webp';
  assert.match(imageSource(uri, 'ios').headers['User-Agent'], /CardGrimoireMobile/);
  assert.match(imageSource(uri, 'android').headers.Accept, /image/);
  assert.deepEqual(imageSource(uri, 'web'), { uri });
});
test('artwork fallback supports legacy snapshots and distinct back faces', () => {
  const card = {
    image: 'https://images/front.jpg',
    thumbnail: 'https://images/thumb.jpg',
    faces: [
      { image: 'https://images/front.jpg' },
      {
        image: 'https://images/back.jpg',
        images: ['https://images/back.webp', 'https://images/back.jpg'],
      },
    ],
  };
  assert.equal(artworkUrls(card, false, 1)[0], 'https://images/back.webp');
  assert.equal(artworkUrls(card, true)[0], 'https://images/thumb.jpg');
  assert.equal(artworkUrls(card).filter((url) => url === card.image).length, 1);
});
