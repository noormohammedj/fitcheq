// The web build understands the same links as the old app: #preview=owner|trainer|member (sample data) and #as=owner|trainer|member
// (pre-fills the trial sign-in). Phones have no address bar, so these are always empty there.
import { Platform } from 'react-native';
import type { PreviewRole } from './mockClient';

const hash = (): string => (Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.hash : '');
export const previewFromLocation = (): PreviewRole | null => (hash().match(/preview=(owner|trainer|member)/) || [])[1] as PreviewRole | null ?? null;
export const asFromLocation = (): string | null => (hash().match(/as=(\w+)/) || [])[1] ?? null;
export const clearHash = (): void => { if (Platform.OS === 'web' && typeof window !== 'undefined') window.history.replaceState(null, '', window.location.pathname); };
