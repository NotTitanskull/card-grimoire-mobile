/**
 * @file Shared Expo Image artwork display. Tries fallback URLs, caches images, shows loading/retry
 * states, and identifies native requests.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { artworkUrls, imageSource } from '@/utils/cardImageSources';
import { colors } from '@/styles/theme';

/**
 * Choose artwork URLs for the card/face and reset image retry state when that source list
 * changes.
 */
export default function CardArtwork({ card, thumbnail = false, face = 0, style }) {
  const urls = artworkUrls(card, thumbnail, face);
  return (
    <Artwork
      key={urls.join('|')}
      urls={urls}
      name={card.faces?.[face]?.name || card.name}
      thumbnail={thumbnail}
      style={style}
    />
  );
}

/**
 * Try source URLs in order and manage loading/retry state for one fixed candidate list.
 */
function Artwork({ urls, name, thumbnail, style }) {
  const [index, setIndex] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const uri = urls[index];

  /**
   * Restart image attempts without triggering a surrounding card-row press.
   */
  function retry(event) {
    event.stopPropagation();
    setIndex(0);
    setAttempt((value) => value + 1);
    setLoading(true);
  }
  return (
    <View style={[local.frame, style]}>
      {uri ? (
        <>
          <Image
            key={`${uri}-${attempt}`}
            source={imageSource(uri, Platform.OS)}
            style={StyleSheet.absoluteFill}
            contentFit="contain"
            cachePolicy="memory-disk"
            accessibilityLabel={`${name} card artwork`}
            onLoadStart={() => setLoading(true)}
            onLoad={() => setLoading(false)}
            onError={(failure) => {
              if (__DEV__ && Platform.OS !== 'web')
                console.warn('Card artwork request failed:', uri, failure.error);
              setIndex((value) => value + 1);
              setLoading(true);
            }}
          />
          {loading && (
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, local.center]}>
              <ActivityIndicator
                color={colors.gold}
                accessibilityLabel={`Loading artwork for ${name}`}
              />
            </View>
          )}
        </>
      ) : (
        <View style={local.center}>
          <MaterialIcons
            name="image-not-supported"
            size={thumbnail ? 22 : 36}
            color={colors.muted}
          />
          {!thumbnail && <Text style={local.message}>Artwork unavailable</Text>}
          {!!urls.length && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Retry artwork for ${name}`}
              onPress={retry}
              style={local.retry}
            >
              <MaterialIcons name="refresh" size={20} color={colors.gold} />
              {!thumbnail && <Text style={local.message}>Retry image</Text>}
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}
const local = StyleSheet.create({
  frame: { overflow: 'hidden', backgroundColor: colors.raised, borderRadius: 6 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  message: { color: colors.muted, fontSize: 13, textAlign: 'center' },
  retry: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center', gap: 4 },
});
