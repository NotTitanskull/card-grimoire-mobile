/**
 * @file Pure image helpers choosing ordered HTTPS fallback URLs and platform-specific request headers.
 * Fetching/rendering happens in CardArtwork.
 */

/**
 * Native image-loader identification and accepted formats; browser requests use their own
 * headers.
 */
export const IMAGE_HEADERS = {
  'User-Agent': 'CardGrimoireMobile/1.0 (student collection app)',
  Accept: 'image/webp,image/png,image/jpeg,image/*;q=0.8',
};

/**
 * Build a deduplicated HTTPS fallback list, prioritizing thumbnails or the selected card face.
 *
 * @param card - Normalized or older saved card data.
 * @param thumbnail - Whether to prioritize the small summary image.
 * @param face - Selected face index; defaults to the front face.
 * @returns Candidate artwork URLs in retry order.
 */
export function artworkUrls(card, thumbnail = false, face = 0) {
  const selected = card.faces?.[face];
  const urls = thumbnail
    ? [card.thumbnail, card.image, ...(card.images || [])]
    : [
        ...(selected?.images || []),
        selected?.image,
        card.image,
        ...(card.images || []),
        card.thumbnail,
      ];
  return [...new Set(urls.filter((url) => typeof url === 'string' && url.startsWith('https://')))];
}

// Browser image requests keep the browser identity. Native loaders need our app identity.

/**
 * Keep browser image requests standard while identifying native loaders to the image host.
 *
 * @param uri - Artwork URL.
 * @param platform - React Native platform name, such as web, ios, or android.
 * @returns An Expo Image source object, with native request headers when needed.
 */
export function imageSource(uri, platform) {
  return platform === 'web' ? { uri } : { uri, headers: IMAGE_HEADERS };
}
