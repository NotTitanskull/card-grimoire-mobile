/**
 * @file Shared color palette, page/text/form styles, and drawer styles. Keeps visual decisions
 * consistent across screens and components.
 */

import { StyleSheet } from 'react-native';

/**
 * Named theme colors reused throughout the mobile app and browser preview.
 */
export const colors = {
  background: '#272033',
  surface: '#362c45',
  raised: '#473954',
  drawer: '#40334f',
  text: '#fff4df',
  muted: '#d5c9e0',
  gold: '#e7c982',
  border: '#746280',
  danger: '#ffb4ab',
  success: '#abd4b0',
};

/**
 * Reusable page, layout, text, form, and feedback styles; local styles stay beside their
 * component.
 */
export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: {
    padding: 20,
    paddingBottom: 36,
    gap: 18,
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
  },
  eyebrow: { color: colors.gold, fontSize: 12, fontWeight: '700', letterSpacing: 2 },
  title: { color: colors.text, fontSize: 30, fontWeight: '700' },
  heading: { color: colors.text, fontSize: 21, fontWeight: '600' },
  body: { color: colors.text, fontSize: 16, lineHeight: 25 },
  muted: { color: colors.muted, fontSize: 15, lineHeight: 23 },
  panel: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  input: {
    backgroundColor: colors.surface,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    minHeight: 50,
  },
  error: { color: colors.danger, fontSize: 15, lineHeight: 23 },
  success: { color: colors.success, fontSize: 15, lineHeight: 23 },
});

// Shared drawer cues keep the native sheet and browser preview visually consistent.

/**
 * Shared handle/header styles used by both search-drawer platform implementations.
 */
export const drawerStyles = StyleSheet.create({
  handleArea: { height: 32, alignItems: 'center', justifyContent: 'center' },
  handle: { width: 60, height: 6, borderRadius: 3, backgroundColor: colors.text },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 20,
    paddingRight: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { color: colors.text, fontSize: 18, fontWeight: '700' },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
