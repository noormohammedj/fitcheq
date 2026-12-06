// "Paste from a spreadsheet": fills the template grid from rows of "day, meal, items, kcal". Ported from pasteSheet() in js/staff.js.
import { useState } from 'react';
import { View } from 'react-native';
import { parsePaste, type PasteRow } from '@/lib/plan';
import { Field } from '@/ui/Field';
import { Sheet } from '@/ui/Sheet';
import { Button, T } from '@/ui/primitives';
import { useToast } from '@/ui/Toast';

export function PasteSheet({ onClose, onFill }: { onClose: () => void; onFill: (rows: PasteRow[]) => void }) {
  const { toast } = useToast();
  const [text, setText] = useState('');
  function fill() {
    const rows = parsePaste(text);
    if (rows.length) onFill(rows);
    onClose();
    toast(rows.length ? rows.length + ' meals filled. Press Save.' : 'No rows matched the format', !rows.length);
  }
  return (
    <Sheet title="Paste from a spreadsheet" onClose={onClose}>
      <View style={{ gap: 14, marginTop: 6 }}>
        <T size={13} muted>{'One row per meal: day, meal, items, kcal. Day is Mon–Sun; meal is Breakfast, Mid-morning, Lunch, Snack or Dinner.'}</T>
        <Field label="Rows" hideLabel value={text} onChangeText={setText} multiline rows={10} placeholder={'Mon\tBreakfast\tIdli x3, sambar\t320'} />
        <Button kind="dark" label="Fill the template" onPress={fill} />
      </View>
    </Sheet>
  );
}
