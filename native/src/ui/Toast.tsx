// A short message that fades in above the bottom tabs: 2.2 s for good news, 4.2 s for errors (same timings as the web app).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fw } from '@/theme/tokens';
import { errorText } from '@/auth/auth';
import { log } from '@/lib/log';

interface ToastApi { toast: (msg: string, bad?: boolean) => void; fail: (e: unknown) => void }
const Ctx = createContext<ToastApi>({ toast: () => {}, fail: () => {} });
export const useToast = (): ToastApi => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [t, setT] = useState<{ msg: string; bad: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  const toast = useCallback((msg: string, bad = false) => {
    if (timer.current) clearTimeout(timer.current);
    setT({ msg, bad });
    timer.current = setTimeout(() => setT(null), bad ? 4200 : 2200);
  }, []);
  const fail = useCallback((e: unknown) => { log.warn('ui.error_shown', { error: e instanceof Error ? e : errorText(e) }); toast(errorText(e), true); }, [toast]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const api = useMemo(() => ({ toast, fail }), [toast, fail]);
  return (
    <Ctx.Provider value={api}>
      {children}
      {t ? (
        <View pointerEvents="none" style={[s.wrap, { bottom: 86 + insets.bottom }]}>
          <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[s.toast, t.bad && { backgroundColor: colors.no }]}><Text style={s.text}>{t.msg}</Text></View>
        </View>
      ) : null}
    </Ctx.Provider>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 100 },
  toast: { backgroundColor: 'rgba(22,22,22,0.94)', paddingVertical: 11, paddingHorizontal: 18, borderRadius: 99, maxWidth: '90%' },
  text: { color: '#fff', fontFamily: fw[600], fontSize: 14 },
});
