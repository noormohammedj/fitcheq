// A date box that stores "YYYY-MM-DD" like the web app's <input type="date">. On the web it is that same input; on phones it shows the
// date and opens the system date picker.
import { createElement, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { colors, fw } from '@/theme/tokens';
import { fmt, key, parse } from '@/lib/dates';
import { T } from './primitives';

export interface DateFieldProps { label: string; value: string; onChange: (v: string) => void; min?: string; max?: string; required?: boolean; hideLabel?: boolean; clearable?: boolean }

export function DateField({ label, value, onChange, min, max, required, hideLabel, clearable }: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const head = hideLabel ? null : <T muted small weight={600}>{label}</T>;

  if (Platform.OS === 'web') {
    // the browser's own date input, styled like the other fields
    return (
      <View style={{ gap: 6 }}>
        {head}
        {createElement('input', {
          type: 'date', value, min, max, required, 'aria-label': label,
          onChange: (e: { target: { value: string } }) => onChange(e.target.value),
          style: { border: '1px solid #d1d1d6', borderRadius: 10, padding: '11px 12px', background: '#fff', fontSize: 16, fontFamily: 'Inter_400Regular, system-ui, sans-serif', color: colors.fg, width: '100%', boxSizing: 'border-box' },
        })}
      </View>
    );
  }

  const when = value ? parse(value) : new Date();
  const pick = (_e: unknown, d?: Date) => { setOpen(false); if (d) onChange(key(d)); };
  // loaded here so the web build and the tests never touch the native module
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Picker = open ? (require('@react-native-community/datetimepicker') as typeof import('@react-native-community/datetimepicker')) : null;
  return (
    <View style={{ gap: 6 }}>
      {head}
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => setOpen(true)} style={s.box}>
        <T style={{ fontFamily: fw[400] }} color={value ? colors.fg : colors.faint}>{value ? fmt(value, true) : 'Pick a date'}</T>
      </Pressable>
      {clearable && value ? <Pressable accessibilityRole="button" accessibilityLabel={'Clear ' + label} onPress={() => onChange('')} style={{ alignSelf: 'flex-start' }}><T size={13} weight={600} muted>Clear</T></Pressable> : null}
      {Picker ? <Picker.default value={when} mode="date" display={Platform.OS === 'ios' ? 'inline' : 'default'} minimumDate={min ? parse(min) : undefined} maximumDate={max ? parse(max) : undefined} onChange={pick} /> : null}
    </View>
  );
}

const s = StyleSheet.create({ box: { borderWidth: 1, borderColor: '#d1d1d6', borderRadius: 10, paddingVertical: 11, paddingHorizontal: 12, backgroundColor: '#fff', minHeight: 46, justifyContent: 'center' } });
