// Diet templates: a week's meals for one diet, as starting points a trainer copies onto a member ("Fill from template").
// Ported from vTemplates(), savePlan(), copyPrev() and pasteSheet() in js/staff.js.
import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { loadTemplate, saveTemplate } from '@/data/settings';
import { WD, WDL, addDays, fmt, key, monday, today } from '@/lib/dates';
import { MEALS, digits } from '@/lib/format';
import type { DietItem, PasteRow } from '@/lib/plan';
import { PasteSheet } from '@/sheets/PasteSheet';
import { colors, fw } from '@/theme/tokens';
import { Segmented } from '@/ui/Field';
import { Button, T } from '@/ui/primitives';
import { useToast } from '@/ui/Toast';
import { Loaded, StaffPage } from './StaffPage';
import { useStaff } from './StaffContext';

type Cells = Record<string, { items: string; kcal: string }>;
const cellKey = (d: number, meal: string) => d + '|' + meal;
const cellsOf = (items: DietItem[] | undefined): Cells => {
  const c: Cells = {};
  for (const m of MEALS) for (let d = 0; d < 7; d++) { const x = (items || []).find((i) => i.day === d && i.meal === m[0]); c[cellKey(d, m[0])] = { items: x?.items || '', kcal: x?.kcal == null ? '' : String(x.kcal) }; }
  return c;
};

const DIETS = [['veg', 'Vegetarian'], ['nonveg', 'Non-veg']] as const;
const WEEKS = [['-1', 'Last week'], ['0', 'This week'], ['1', 'Next week'], ['2', 'Week after']] as const;

export default function TemplatesScreen() {
  const { dietType, dietOff } = useStaff();
  const ws = addDays(monday(today()), dietOff * 7), weekKey = key(ws);
  const q = useQuery({ queryKey: ['template', weekKey, dietType], queryFn: () => loadTemplate(weekKey, dietType), staleTime: 0, refetchOnMount: 'always' });
  return (
    <Loaded title="Diet templates" queries={[q]}>
      {() => <Editor key={weekKey + '|' + dietType + '|' + JSON.stringify(q.data?.fq_diet_items ?? null)} ws={ws} plan={q.data ?? null} />}
    </Loaded>
  );
}

function Editor({ ws, plan }: { ws: Date; plan: { id: string; fq_diet_items: DietItem[] } | null }) {
  const { me, dietType, setDietType, dietOff, setDietOff } = useStaff(), { toast, fail } = useToast(), qc = useQueryClient();
  const [cells, setCells] = useState<Cells>(() => cellsOf(plan?.fq_diet_items)), [busy, setBusy] = useState(false), [paste, setPaste] = useState(false);
  const set = (d: number, meal: string, f: 'items' | 'kcal', v: string) => setCells((all) => ({ ...all, [cellKey(d, meal)]: { ...all[cellKey(d, meal)], [f]: v } }));

  async function save() {
    const rows = [];
    for (const [id] of MEALS) for (let d = 0; d < 7; d++) { const c = cells[cellKey(d, id)], items = c.items.trim(); if (items) rows.push({ day: d, meal: id, items, kcal: c.kcal ? +c.kcal : null }); }
    if (!rows.length) return toast('Add at least one meal before saving', true);
    setBusy(true);
    try { await saveTemplate(me.profile.gym_id, me.user.id, key(ws), dietType, rows); toast('Template saved'); await qc.invalidateQueries({ queryKey: ['template'] }); } catch (e) { fail(e); }
    setBusy(false);
  }
  async function copyPrev() {
    try {
      const p = await loadTemplate(key(addDays(ws, -7)), dietType);
      if (!p || !p.fq_diet_items.length) return toast('There is no template for the week before to copy', true);
      setCells((all) => { const next = { ...all }; for (const x of p.fq_diet_items) if (next[cellKey(x.day, x.meal)]) next[cellKey(x.day, x.meal)] = { items: x.items, kcal: x.kcal == null ? '' : String(x.kcal) }; return next; });
      toast('Copied. Check it, then press Save.');
    } catch (e) { fail(e); }
  }
  const fillFrom = (rows: PasteRow[]) => setCells((all) => { const next = { ...all }; for (const r of rows) next[cellKey(r.day, r.meal)] = { items: r.items, kcal: r.kcal === undefined ? next[cellKey(r.day, r.meal)].kcal : r.kcal }; return next; });

  return (
    <StaffPage title="Diet templates" sub="Starting points only. Members get the meals you set on their own page; use “Fill from template” there and then adjust for each person."
      actions={(
        <>
          <Button label="Paste from sheet" onPress={() => setPaste(true)} />
          <Button label="Copy last week" onPress={() => { void copyPrev(); }} />
          <Button kind="dark" label="Save template" busy={busy} onPress={save} />
        </>
      )}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <Segmented label="Diet" options={DIETS} value={dietType} onChange={setDietType} />
        <Segmented label="Week" options={WEEKS} value={String(dietOff)} onChange={(v) => setDietOff(+v)} />
        <T size={13} muted>{'Week of ' + fmt(ws, true) + (plan ? ' · saved' : ' · empty')}</T>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator style={{ borderWidth: 1, borderColor: colors.line, borderRadius: 12 }}>
        <View style={{ minWidth: 1150, flexGrow: 1 }}>
          <View style={{ flexDirection: 'row' }}>
            <View style={{ width: 110, backgroundColor: colors.surface, padding: 8 }} />
            {WD.map((d, i) => <View key={d} style={[g.cell, { flex: 1, minWidth: 150, backgroundColor: colors.surface }]}><T size={12.5} weight={600} muted>{d + ' ' + addDays(ws, i).getDate()}</T></View>)}
          </View>
          {MEALS.map(([id, name, time]) => (
            <View key={id} style={{ flexDirection: 'row' }}>
              <View style={[g.cell, { width: 110 }]}><T size={13} weight={600}>{name}</T><T size={13} color={colors.faint}>{time}</T></View>
              {WD.map((_, d) => (
                <View key={d} style={[g.cell, { flex: 1, minWidth: 150, gap: 4 }]}>
                  <TextInput accessibilityLabel={WDL[d] + ' ' + name} multiline numberOfLines={3} value={cells[cellKey(d, id)].items} onChangeText={(v) => set(d, id, 'items', v)} placeholder="Items" placeholderTextColor={colors.faint} style={g.items} />
                  <TextInput accessibilityLabel={WDL[d] + ' ' + name + ' kcal'} keyboardType="number-pad" value={cells[cellKey(d, id)].kcal} onChangeText={(v) => set(d, id, 'kcal', digits(v))} placeholder="kcal" placeholderTextColor={colors.faint} style={g.kcal} />
                </View>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
      {paste ? <PasteSheet onClose={() => setPaste(false)} onFill={fillFrom} /> : null}
    </StaffPage>
  );
}

// the cell borders and fields of the grid (.pgrid, .pc)
const g = {
  cell: { borderTopWidth: 1, borderLeftWidth: 1, borderColor: colors.line, padding: 8 },
  items: { borderWidth: 1, borderColor: 'transparent', borderRadius: 6, padding: 6, fontSize: 13, fontFamily: fw[400], minHeight: 58, backgroundColor: '#fff', color: colors.fg, textAlignVertical: 'top' as const, width: '100%' as const },
  kcal: { borderWidth: 1, borderColor: colors.line, borderRadius: 6, paddingVertical: 4, paddingHorizontal: 6, fontSize: 12.5, fontFamily: fw[400], width: 80, color: colors.fg },
};
