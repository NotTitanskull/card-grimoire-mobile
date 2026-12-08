/**
 * @file Browser-specific search drawer with animation, backdrop dismissal, Escape handling, focus
 * trapping, and pointer dragging.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Keyboard, Pressable, StyleSheet, View } from 'react-native';
import DrawerHeading from '@/components/layout/DrawerHeading';
import { colors, drawerStyles } from '@/styles/theme';

// Web stack routes do not have native sheet presentation, so draw the overlay here.

/**
 * Wrap browser search content in an animated dialog; busy guards explicit close actions during
 * saves.
 */
export default function CardSearchDrawer({
  children,
  title = 'Add Cards',
  subtitle = '',
  icon = 'search',
  busy = false,
}) {
  const [translateY] = useState(() => new Animated.Value(500));
  const closing = useRef(false);
  const busyRef = useRef(busy);
  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);
  const drawer = useRef(null);

  /**
   * Animate explicit dismissal when idle and return through route history or the Collection
   * fallback.
   */
  const closeDrawer = useCallback(() => {
    if (closing.current || busyRef.current) return;
    closing.current = true;
    Keyboard.dismiss();
    Animated.timing(translateY, { toValue: 800, duration: 180, useNativeDriver: false }).start(
      ({ finished }) => {
        if (!finished) return;
        if (router.canGoBack()) router.back();
        else router.replace('/collection');
      },
    );
  }, [translateY]);

  useEffect(() => {
    const previousFocus = document.activeElement;
    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: false,
      damping: 25,
      stiffness: 220,
      mass: 0.8,
    }).start();
    const timer = setTimeout(() => drawer.current?.querySelector('input')?.focus(), 0);

    /**
     * Dismiss on Escape and wrap Tab focus within the currently visible drawer controls.
     */
    function handleKey(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDrawer();
      }
      if (event.key !== 'Tab') return;
      const elements = Array.from(
        drawer.current?.querySelectorAll(
          'input, button, [role="button"], a[href], [tabindex="0"]',
        ) || [],
      ).filter((element) => !element.disabled && element.getClientRects().length > 0);
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
    document.addEventListener('keydown', handleKey, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', handleKey, true);
      translateY.stopAnimation();
      if (closing.current && previousFocus instanceof HTMLElement && previousFocus.isConnected)
        previousFocus.focus();
    };
  }, [closeDrawer, translateY]);

  const dragStart = useRef(null);

  /**
   * Capture the pointer and record the handle drag starting position.
   */
  function startDrag(event) {
    dragStart.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  /**
   * Translate the drawer downward while the captured handle is being dragged.
   */
  function moveDrag(event) {
    if (dragStart.current !== null)
      translateY.setValue(Math.max(0, event.clientY - dragStart.current));
  }

  /**
   * Dismiss after a long downward drag or spring back after a short drag.
   */
  function endDrag(event) {
    if (dragStart.current === null) return;
    const distance = event.clientY - dragStart.current;
    dragStart.current = null;
    if (distance > 90) closeDrawer();
    else Animated.spring(translateY, { toValue: 0, useNativeDriver: false }).start();
  }

  /**
   * Reset a canceled pointer gesture and restore the drawer position.
   */
  function cancelDrag() {
    dragStart.current = null;
    Animated.spring(translateY, { toValue: 0, useNativeDriver: false }).start();
  }

  return (
    <View style={local.overlay}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss card search"
        onPress={closeDrawer}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View
        ref={drawer}
        role="dialog"
        aria-modal
        accessibilityLabel="Search cards drawer"
        style={[local.drawer, { transform: [{ translateY }] }]}
      >
        <div
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={cancelDrag}
          data-testid="search-drawer-handle"
          style={{
            height: 32,
            display: 'flex',
            flexShrink: 0,
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'grab',
            touchAction: 'none',
          }}
        >
          <View style={drawerStyles.handle} />
        </div>
        <View style={drawerStyles.header}>
          <DrawerHeading title={title} subtitle={subtitle} icon={icon} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close card search"
            disabled={busy}
            onPress={closeDrawer}
            style={({ pressed }) => [drawerStyles.close, pressed && { opacity: 0.6 }]}
          >
            <MaterialIcons name="close" size={24} color={colors.text} />
          </Pressable>
        </View>
        <View style={local.body}>{children}</View>
      </Animated.View>
    </View>
  );
}
const local = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  drawer: {
    width: '100%',
    maxWidth: 800,
    height: '80%',
    maxHeight: 900,
    backgroundColor: colors.drawer,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.border,
  },
  body: { flex: 1, minHeight: 0 },
});
