/* Fitcheq member app: Today, Diet, Workouts, Progress, Gym. */
(function () {
  const X = window.FQX, { sb, esc, $, key, parse, today, addDays, monday, dayIdx, WD, WDL, fmt, inr, MEALS, ic, q, goalStats, toast, fail, num, kg } = X;
  let S = null, tab = 'today', dietWeek = 0, dietDay = dayIdx(today()), root;

  async function load(me) {
    const uid = me.user.id, t0 = today();
    const from = key(addDays(t0, -35)), to = key(addDays(t0, 14));
    const [m, trainers, meals, logs, wa, weights, notices, events, fac, fees] = await Promise.all([
      q(sb.from('fq_members').select('*').eq('profile_id', uid).single()),
      q(sb.from('fq_profiles').select('id, full_name, phone, role, fq_trainers(*)').in('role', ['trainer', 'admin'])),
      q(sb.from('fq_member_meals').select('*').eq('member_id', uid).gte('on_date', from).lte('on_date', to)),
      q(sb.from('fq_diet_logs').select('*').eq('member_id', uid).gte('on_date', from)),
      q(sb.from('fq_workout_assignments').select('*').eq('member_id', uid).gte('on_date', from).lte('on_date', to).order('on_date')),
      q(sb.from('fq_weight_logs').select('*').eq('member_id', uid).order('on_date')),
      q(sb.from('fq_notices').select('*').order('created_at', { ascending: false }).limit(20)),
      q(sb.from('fq_events').select('*').gte('starts_on', key(t0)).order('starts_on').limit(10)),
      q(sb.from('fq_facilities').select('*').order('category')),
      q(sb.from('fq_fee_plans').select('*').eq('active', true).order('months')),
    ]);
    S = { me, m, trainers, meals, logs, wa, weights, notices, events, fac, fees };
  }
  const coach = () => S.trainers.find((t) => t.id === S.m.trainer_id);
  const logOf = (d, meal) => (S.logs.find((l) => l.on_date === key(d) && l.meal === meal) || {}).status;
  // the meals this member's trainer set for that date, in meal order
  function mealsFor(d) {
    const dk = key(d);
    return MEALS.map(([id, name, time]) => { const it = S.meals.find((x) => x.on_date === dk && x.meal === id); return it ? { ...it, id, name, time } : null; }).filter(Boolean);
  }
  function adherence(days) {
    const since = key(addDays(today(), -(days || 14)));
    const l = S.logs.filter((x) => x.on_date >= since); if (!l.length) return null;
    return l.filter((x) => x.status === 'done').length / l.length;
  }

  // ---------- summaries: this week and this month ----------
  function period(fromKey) {
    const tk = key(today()), wa = S.wa.filter((w) => w.on_date >= fromKey && w.on_date <= tk && (w.on_date < tk || w.status !== 'assigned'));
    const l = S.logs.filter((x) => x.on_date >= fromKey && x.on_date <= tk), had = l.filter((x) => x.status === 'done').length;
    const before = S.weights.filter((w) => w.on_date < fromKey).pop() || S.weights.find((w) => w.on_date >= fromKey), last = S.weights[S.weights.length - 1];
    return { done: wa.filter((w) => w.status === 'done').length, planned: wa.length, meals: l.length ? had / l.length : null, change: before && last && before !== last ? Number(last.weight) - Number(before.weight) : null };
  }
  function weekLine() {
    const w = period(key(monday(today()))), c = X.consistency(S.wa, S.logs, 30);
    return '<div class="card week"><span class="muted small">This week</span><div class="wk"><div><b>' + w.done + '<small>/' + w.planned + '</small></b><span>workouts</span></div><div><b>' + (w.meals == null ? '—' : Math.round(w.meals * 100) + '%') + '</b><span>meals had</span></div><div><b>' + c.streak + '</b><span>in a row</span></div></div></div>';
  }
  function monthCard() {
    const t = today(), m0 = new Date(t.getFullYear(), t.getMonth(), 1), p = period(key(m0)), gain = S.m.goal === 'gain', pay = X.paidState(S.m);
    const right = p.change == null ? '' : (gain ? p.change > 0 : p.change < 0) ? 'okc' : 'noc';
    return '<h2 class="sec">This month <span>' + X.MO[t.getMonth()] + '</span></h2><div class="card"><div class="wk four"><div><b>' + p.done + '<small>/' + p.planned + '</small></b><span>workouts done</span></div><div><b>' + (p.meals == null ? '—' : Math.round(p.meals * 100) + '%') + '</b><span>meals had</span></div>' +
      '<div><b class="' + right + '">' + (p.change == null ? '—' : (p.change > 0 ? '+' : '') + p.change.toFixed(1) + ' kg') + '</b><span>weight</span></div><div><b>' + (pay.days == null ? '—' : pay.days < 0 ? 'Due' : pay.days + 'd') + '</b><span>membership left</span></div></div>' +
      '<div class="pad0">' + X.consistencyChart(X.consistency(S.wa, S.logs, 28)) + '</div></div>';
  }

  // ---------- pieces ----------
  function goalCard(compact) {
    const g = goalStats(S.m, adherence());
    if (!g) return '<div class="card goal"><b>Set your goal</b><p class="muted small">Add your target weight in Progress to see how close you are.</p><button class="btn sm" data-tab="progress">Set my goal</button></div>';
    const a = Math.round(g.adherence * 100);
    return '<div class="card goal"><div class="goalrow"><div><span class="muted small">Your goal</span><b class="big">' + Math.round(g.pct) + '% there</b></div><div class="r"><span class="muted small">' + (g.gain ? 'Gained' : 'Lost') + '</span><b>' + g.moved.toFixed(1) + ' kg</b></div><div class="r"><span class="muted small">To go</span><b>' + g.toGo.toFixed(1) + ' kg</b></div></div>' +
      X.bar(g.pct, 'green') +
      (compact ? '' : '<p class="small" style="margin:10px 0 0">' + (g.toGo === 0 ? 'You’ve reached your target. Talk to your coach about the next goal.' :
        'You followed <b>' + a + '%</b> of your meals in the last 2 weeks. ' + (g.eta ? 'At this pace you reach <b>' + S.m.target_weight + ' kg</b> around <b>' + fmt(g.eta, true) + '</b>.' : 'At this pace you won’t reach your target yet.') +
        (a < 95 && g.etaFull ? ' Follow every meal and it’s <b>' + fmt(g.etaFull, true) + '</b>.' : '')) + '</p>') + '</div>';
  }
  function mealRows(d, editable) {
    const ms = mealsFor(d);
    if (!ms.length) return '<div class="empty">Your trainer hasn’t set your meals for this day yet.</div>';
    return '<div class="group">' + ms.map((x) => {
      const s = logOf(d, x.id);
      return '<div class="row meal ' + (s || '') + '">' + (editable ? '<button class="chk ' + (s === 'done' ? 'on' : '') + '" data-meal="' + x.id + '" data-d="' + key(d) + '" data-v="done" aria-label="I had ' + esc(x.name) + '">' + ic('check') + '</button>' : '<span class="chk ghost"></span>') +
        '<div class="grow"><div class="ttl">' + esc(x.name) + ' <span class="muted small">' + x.time + (x.kcal ? ' · ' + x.kcal + ' kcal' : '') + '</span></div><div class="sub">' + esc(x.items) + '</div></div>' +
        (editable ? '<button class="skip ' + (s === 'skipped' ? 'on' : '') + '" data-meal="' + x.id + '" data-d="' + key(d) + '" data-v="skipped">' + (s === 'skipped' ? 'Skipped' : 'Skip') + '</button>' : '') + '</div>';
    }).join('') + '</div>';
  }
  function workoutCard(w, editable) {
    const ex = Array.isArray(w.exercises) ? w.exercises : [];
    return '<div class="card wo ' + w.status + '"><div class="worow"><div class="grow"><b>' + esc(w.title) + '</b><div class="muted small">' + (ex.length ? ex.length + ' exercises' : '') + (w.note ? ' · ' + esc(w.note) : '') + '</div></div>' +
      (w.status === 'done' ? '<span class="pill ok">Done</span>' : w.status === 'skipped' ? '<span class="pill no">Skipped</span>' : '') + '</div>' +
      (ex.length ? '<div class="exs">' + ex.map((e) => '<div><span>' + esc(e.name) + '</span><span>' + esc(e.sets || '') + '</span></div>').join('') + '</div>' : '') +
      (editable ? '<div class="btns"><button class="btn ' + (w.status === 'done' ? 'okb' : 'green') + '" data-wo="' + w.id + '" data-v="' + (w.status === 'done' ? 'assigned' : 'done') + '">' + (w.status === 'done' ? ic('check') + 'Done' : 'Mark as done') + '</button><button class="btn ' + (w.status === 'skipped' ? 'nob' : '') + '" style="flex:0 0 100px" data-wo="' + w.id + '" data-v="' + (w.status === 'skipped' ? 'assigned' : 'skipped') + '">' + (w.status === 'skipped' ? 'Skipped' : 'Skip') + '</button></div>' : '') + '</div>';
  }

  // ---------- screens ----------
  function vToday() {
    const t = today(), ms = mealsFor(t), done = ms.filter((x) => logOf(t, x.id) === 'done').length;
    const wos = S.wa.filter((w) => w.on_date === key(t)), p = X.paidState(S.m);
    const n = S.notices[0], ev = S.events[0];
    return '<header class="top"><span class="muted">' + WDL[dayIdx(t)] + ', ' + fmt(t) + '</span><h1>Hi, ' + esc(S.me.profile.full_name.split(' ')[0]) + '</h1></header>' +
      (p.cls !== 'ok' ? '<div class="banner ' + p.cls + '">' + ic('bill') + '<span>Membership: <b>' + p.label + '</b>' + (S.m.fee_paise ? ' · ' + inr(S.m.fee_paise) : '') + '. Please pay at the desk.</span></div>' : '') +
      '<div class="mgrid"><div>' + goalCard(true) + weekLine() + '</div><div>' +
      '<h2 class="sec">Today’s meals <span>' + done + ' of ' + ms.length + ' had</span></h2>' + mealRows(t, true) +
      '<h2 class="sec">Today’s workout</h2>' + (wos.length ? wos.map((w) => workoutCard(w, true)).join('') : '<div class="empty">No workout today. Rest, walk and sleep well.</div>') +
      (ev ? '<h2 class="sec">Coming up at the gym</h2><div class="card event"><b>' + esc(ev.title) + '</b><div class="muted small">' + fmt(ev.starts_on, true) + (ev.starts_at ? ' · ' + ev.starts_at.slice(0, 5) : '') + '</div>' + (ev.details ? '<p class="small">' + esc(ev.details) + '</p>' : '') + '</div>' : '') +
      (n ? '<h2 class="sec">Latest message</h2><div class="card"><b>' + esc(n.title) + '</b>' + (n.body ? '<p class="small">' + esc(n.body) + '</p>' : '') + '<div class="muted small">' + fmt(key(new Date(n.created_at))) + '</div></div>' : '') + '</div></div>';
  }
  function vDiet() {
    const base = addDays(monday(today()), dietWeek * 7), d = addDays(base, dietDay), t = today();
    const editable = d <= t && d >= addDays(t, -6);
    let strip = '';
    for (let i = 0; i < 7; i++) {
      const di = addDays(base, i), ms = mealsFor(di), dn = ms.filter((x) => logOf(di, x.id) === 'done').length, any = ms.some((x) => logOf(di, x.id));
      const dot = di > t || !any ? '' : dn >= ms.length - 1 ? 'ok' : dn >= ms.length / 2 ? 'mid' : key(di) === key(t) ? '' : 'no';
      strip += '<button class="day' + (i === dietDay ? ' sel' : '') + (key(di) === key(t) ? ' today' : '') + '" data-day="' + i + '"><span>' + WD[i][0] + '</span><b>' + di.getDate() + '</b><i class="' + dot + '"></i></button>';
    }
    const ms = mealsFor(d), kc = ms.reduce((s, x) => s + (x.kcal || 0), 0), pr = ms.reduce((s, x) => s + (x.protein_g || 0), 0);
    return '<header class="top"><span class="muted">Your own plan from ' + esc((coach() || {}).full_name || 'your trainer') + ' · ' + (S.m.diet_type === 'veg' ? 'vegetarian' : 'non-veg') + '</span><h1>Diet</h1></header>' +
      '<div class="mgrid"><div><div class="seg2"><button class="' + (dietWeek === 0 ? 'on' : '') + '" data-week="0">This week</button><button class="' + (dietWeek === 1 ? 'on' : '') + '" data-week="1">Next week</button></div>' +
      '<div class="days">' + strip + '</div></div><div>' +
      '<div class="dayhead"><b>' + (key(d) === key(t) ? 'Today' : WDL[dietDay] + ' ' + fmt(d)) + '</b><span class="muted small">' + [kc ? kc + ' kcal' : '', pr ? pr + ' g protein' : ''].filter(Boolean).join(' · ') + '</span></div>' +
      mealRows(d, editable) + (d > t ? '<p class="muted small center">You can tick meals on the day.</p>' : !editable ? '<p class="muted small center">Days older than a week can’t be changed.</p>' : '') + '</div></div>';
  }
  function vWorkouts() {
    const t = today(); let h = '';
    for (let i = 0; i <= 7; i++) {
      const d = addDays(t, i), ws = S.wa.filter((w) => w.on_date === key(d));
      h += '<div class="mday"><h2 class="sec">' + (i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : WDL[dayIdx(d)]) + ' <span>' + fmt(d) + '</span></h2>' + (ws.length ? ws.map((w) => workoutCard(w, i === 0)).join('') : '<div class="empty slim">Rest day</div>') + '</div>';
    }
    const past = S.wa.filter((w) => w.on_date < key(t) && w.on_date >= key(addDays(t, -14)));
    const done = past.filter((w) => w.status === 'done').length;
    return '<header class="top"><span class="muted">Set by ' + esc((coach() || {}).full_name || 'your coach') + '</span><h1>Workouts</h1></header>' +
      (past.length ? '<div class="card"><b>' + done + ' of ' + past.length + '</b> workouts done in the last 2 weeks' + X.bar(past.length ? (done / past.length) * 100 : 0, 'green') + '</div>' : '') + '<div class="mcards">' + h + '</div>';
  }
  function vProgress() {
    const g = goalStats(S.m, adherence()), last = S.weights[S.weights.length - 1], id = X.idealOf(S.m), bmi = X.bmiOf(S.m);
    return '<header class="top"><span class="muted">Since ' + fmt(S.m.joined_on, true) + (S.m.start_weight != null ? ' · started at ' + kg(S.m.start_weight) : '') + '</span><h1>Progress</h1></header>' +
      '<div class="three"><div class="now"><span>Current</span><b>' + kg(S.m.current_weight) + '</b></div><div><span>Ideal</span><b>' + (id ? kg(id.w) : '—') + '</b></div><div><span>Target</span><b>' + kg(S.m.target_weight) + '</b></div></div>' +
      '<p class="muted small center">' + (id ? (id.set ? 'Ideal weight set by your trainer.' : 'Ideal weight from your height.') + (id.range ? ' Healthy range ' + id.range.lo + '–' + id.range.hi + ' kg' + (bmi ? ', your BMI is ' + bmi.toFixed(1) : '') + '.' : '') : 'Add your height below to see your ideal weight.') + '</p>' +
      '<div class="mgrid"><div>' + goalCard() + monthCard() + '</div><div>' +
      '<h2 class="sec">Log today’s weight</h2><form class="card inline" id="f-weight"><input name="w" type="number" step="0.1" min="20" max="350" inputmode="decimal" placeholder="e.g. ' + (S.m.current_weight || 70) + '" value="' + (last && last.on_date === key(today()) ? last.weight : '') + '" aria-label="Weight in kg" required><span class="muted">kg</span><button class="btn dark">Save</button></form>' +
      '<h2 class="sec">Weight</h2><div class="card">' + X.weightChart(S.weights, num(S.m.target_weight)) + '</div>' +
      '<h2 class="sec">My goal and diet</h2><form class="card form" id="f-goal">' +
      '<div class="two">' + X.field('Target weight (kg)', 'target', S.m.target_weight || '', 'type="number" step="0.1" min="20" max="350" inputmode="decimal"') + X.field('Height (cm)', 'height', S.m.height_cm || '', 'type="number" min="100" max="230" inputmode="numeric"') + '</div>' +
      '<div class="fld"><span>My diet</span><div class="seg2 full"><label><input type="radio" name="diet" value="veg"' + (S.m.diet_type === 'veg' ? ' checked' : '') + '><span>Vegetarian</span></label><label><input type="radio" name="diet" value="nonveg"' + (S.m.diet_type === 'nonveg' ? ' checked' : '') + '><span>Non-veg</span></label></div></div>' +
      X.select('Goal', 'goal', [['lose', 'Lose weight'], ['gain', 'Gain muscle / weight'], ['fit', 'Stay fit']], S.m.goal) +
      '<button class="btn dark">Save my goal</button></form>' +
      (g ? '<p class="muted small" style="margin:12px 4px 0">Estimates use the meals you mark as had. They’re a guide, not medical advice.</p>' : '') + '</div></div>';
  }
  function vGym() {
    const g = S.me.gym, c = coach(), p = X.paidState(S.m), cats = [...new Set(S.fac.map((f) => f.category || 'Other'))], sc = X.schedOf(g), st = X.openState(sc), td = dayIdx(today());
    return '<header class="top"><span class="muted' + (st && st.open ? ' openn' : '') + '">' + esc(st ? st.text : g.hours || '') + '</span><h1>' + esc(g.name) + '</h1></header>' +
      '<div class="mgrid"><div>' + (sc ? '<h2 class="sec">Opening hours</h2><div class="group">' + sc.map((s, i) => '<div class="row' + (i === td ? ' tday' : '') + '"><span class="grow' + (i === td ? '' : ' muted') + '">' + WDL[i] + (i === td ? ' · today' : '') + '</span><span class="r">' + X.dayHours(s) + '</span></div>').join('') + '</div>' : '') +
      '<div class="group">' + (g.address ? '<div class="row"><span class="grow muted">Address</span><span class="r">' + esc(g.address) + '</span></div>' : '') + (g.phone ? '<div class="row"><span class="grow muted">Phone</span><span class="r sel">' + esc(g.phone) + '</span></div>' : '') +
      '<div class="row"><span class="grow muted">Membership</span><span class="pill ' + p.cls + '">' + p.label + '</span></div>' + (S.m.plan_name ? '<div class="row"><span class="grow muted">Plan</span><span class="r">' + esc(S.m.plan_name) + (S.m.fee_paise ? ' · ' + inr(S.m.fee_paise) : '') + '</span></div>' : '') + '</div>' +
      (S.fees.length ? '<h2 class="sec">Fee plans</h2><div class="group">' + S.fees.map((f) => '<div class="row"><div class="grow"><div class="ttl">' + esc(f.name) + (f.id === S.m.fee_plan_id ? ' <span class="pill ok">Your plan</span>' : '') + '</div><div class="sub">' + f.months + ' month' + (f.months > 1 ? 's' : '') + (f.details ? ' · ' + esc(f.details) : '') + '</div></div><span class="r"><b>' + inr(f.fee_paise) + '</b></span></div>').join('') + '</div>' : '') +
      (c ? '<h2 class="sec">My trainer</h2><div class="group"><div class="row"><span class="av">' + X.initials(c.full_name) + '</span><div class="grow"><div class="ttl">' + esc(c.full_name) + '</div><div class="sub">' + esc((c.fq_trainers && c.fq_trainers.speciality) || 'Trainer') + (c.fq_trainers && c.fq_trainers.experience_years ? ' · ' + c.fq_trainers.experience_years + ' yrs' : '') + '</div></div></div>' +
        (c.fq_trainers && c.fq_trainers.slots ? '<div class="row"><span class="grow muted">On the floor</span><span class="r">' + esc(c.fq_trainers.slots) + '</span></div>' : '') + (c.fq_trainers && c.fq_trainers.certifications ? '<div class="row"><span class="grow muted">Certified</span><span class="r">' + esc(c.fq_trainers.certifications) + '</span></div>' : '') + '<div class="row"><span class="grow muted">Phone</span><span class="r sel">' + esc(c.phone) + '</span></div></div>' : '') +
      '</div><div>' + (S.events.length ? '<h2 class="sec">Events</h2><div class="group">' + S.events.map((e) => '<div class="row"><div class="date"><b>' + parse(e.starts_on).getDate() + '</b><span>' + X.MO[parse(e.starts_on).getMonth()] + '</span></div><div class="grow"><div class="ttl">' + esc(e.title) + '</div><div class="sub">' + (e.starts_at ? e.starts_at.slice(0, 5) + ' · ' : '') + esc(e.details || '') + '</div></div></div>').join('') + '</div>' : '') +
      (S.notices.length ? '<h2 class="sec">Messages</h2><div class="group">' + S.notices.map((n) => '<div class="row"><div class="grow"><div class="ttl">' + esc(n.title) + '</div>' + (n.body ? '<div class="sub">' + esc(n.body) + '</div>' : '') + '</div><span class="r small">' + fmt(key(new Date(n.created_at))) + '</span></div>').join('') + '</div>' : '') +
      (S.fac.length ? '<h2 class="sec">Facilities</h2>' + cats.map((cat) => '<div class="group" style="margin-bottom:10px">' + S.fac.filter((f) => (f.category || 'Other') === cat).map((f) => '<div class="row"><div class="grow"><div class="ttl">' + esc(f.name) + '</div><div class="sub">' + esc(cat) + (f.quantity > 1 ? ' · ' + f.quantity : '') + (f.note ? ' · ' + esc(f.note) : '') + '</div></div>' + (f.status === 'maintenance' ? '<span class="pill wa">Under repair</span>' : f.status === 'new' ? '<span class="pill ok">New</span>' : '') + '</div>').join('') + '</div>').join('') : '') +
      '</div></div><div class="btns" style="margin-top:20px"><button class="btn" data-act="pw">Change password</button><button class="btn" data-act="out">Sign out</button></div>';
  }

  const TABS = [['today', 'Today', 'today', vToday], ['diet', 'Diet', 'diet', vDiet], ['workouts', 'Workouts', 'workout', vWorkouts], ['progress', 'Progress', 'progress', vProgress], ['gym', 'Gym', 'gym', vGym]];
  function render(keepScroll) {
    const sc = $('.mscroll', root), top = keepScroll && sc ? sc.scrollTop : 0;
    const t = TABS.find((x) => x[0] === tab) || TABS[0];
    // on wide screens the member gets the same sidebar as the owner and trainer (the .mtabs bar below is for phones)
    const g = S.me.gym, side = '<aside class="snav"><button class="brand" type="button" data-tab="today" aria-label="Home">fitcheq<span>.</span></button><div class="who">' + esc(g.name) + '<br><span>' + esc(S.me.profile.full_name) + ' · Member</span></div>' +
      TABS.map((x) => '<button class="nav' + (x[0] === tab ? ' on' : '') + '" data-tab="' + x[0] + '">' + ic(x[2]) + '<span>' + x[1] + '</span></button>').join('') +
      '<div class="navfoot"><button class="nav" data-act="pw">' + ic('settings') + '<span>Password</span></button><button class="nav" data-act="out">' + ic('back') + '<span>Sign out</span></button></div></aside>';
    root.innerHTML = side + '<main class="mscroll"><div class="mpage">' + t[3]() + '</div></main><nav class="mtabs">' + TABS.map((x) => '<button data-tab="' + x[0] + '" class="' + (x[0] === tab ? 'on' : '') + '">' + ic(x[2]) + x[1] + '</button>').join('') + '</nav>';
    $('.mscroll', root).scrollTop = top;
  }

  async function setMeal(d, meal, v, btn) {
    const cur = (S.logs.find((l) => l.on_date === d && l.meal === meal) || {}).status, uid = S.me.user.id;
    btn.disabled = true;
    try {
      if (cur === v) {
        await q(sb.from('fq_diet_logs').delete().eq('member_id', uid).eq('on_date', d).eq('meal', meal));
        S.logs = S.logs.filter((l) => !(l.on_date === d && l.meal === meal));
      } else {
        const row = { member_id: uid, gym_id: S.me.profile.gym_id, on_date: d, meal, status: v, updated_at: new Date().toISOString() };
        await q(sb.from('fq_diet_logs').upsert(row));
        S.logs = S.logs.filter((l) => !(l.on_date === d && l.meal === meal)).concat(row);
        if (v === 'done') { const g = goalStats(S.m, adherence()); toast(g ? 'Logged. ' + Math.round(g.pct) + '% to your goal, ' + g.toGo.toFixed(1) + ' kg to go' : 'Logged'); }
        else toast('Marked as skipped');
      }
      render(true);
    } catch (e) { fail(e); btn.disabled = false; }
  }

  async function start(me, el) {
    root = el; root.className = 'member';
    root.innerHTML = '<div class="loading">Loading your plan…</div>';
    await load(me); render();
    root.addEventListener('click', async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.tab) { tab = b.dataset.tab; if (tab === 'diet') { dietWeek = 0; dietDay = dayIdx(today()); } render(); return; }
      if (b.dataset.week) { dietWeek = +b.dataset.week; dietDay = dietWeek ? 0 : dayIdx(today()); render(true); return; }
      if (b.dataset.day) { dietDay = +b.dataset.day; render(true); return; }
      if (b.dataset.meal) return setMeal(b.dataset.d, b.dataset.meal, b.dataset.v, b);
      if (b.dataset.wo) {
        b.disabled = true;
        try { await q(sb.rpc('fq_mark_my_workout', { p_id: b.dataset.wo, p_status: b.dataset.v })); const w = S.wa.find((x) => x.id === b.dataset.wo); w.status = b.dataset.v; render(true); toast(b.dataset.v === 'done' ? 'Workout done. Well played.' : b.dataset.v === 'skipped' ? 'Marked as skipped' : 'Cleared'); }
        catch (err) { fail(err); b.disabled = false; }
        return;
      }
      if (b.dataset.act === 'pw') return X.changePasswordSheet();
      if (b.dataset.act === 'out') { await sb.auth.signOut(); location.reload(); }
    });
    root.addEventListener('submit', async (e) => {
      e.preventDefault(); const f = X.formData(e.target), btn = e.target.querySelector('button');
      X.busy(btn, true);
      try {
        if (e.target.id === 'f-weight') {
          const w = num(f.w); if (!w || w < 20 || w > 350) throw new Error('Enter your weight in kg');
          await q(sb.from('fq_weight_logs').upsert({ member_id: me.user.id, gym_id: me.profile.gym_id, on_date: key(today()), weight: w, recorded_by: me.user.id }, { onConflict: 'member_id,on_date' }));
          S.m.current_weight = w; S.weights = S.weights.filter((x) => x.on_date !== key(today())).concat({ on_date: key(today()), weight: w });
          if (S.m.start_weight == null) S.m.start_weight = w;
          toast('Weight saved');
        } else if (e.target.id === 'f-goal') {
          const tw = num(f.target), h = num(f.height);
          if (tw != null && (tw < 20 || tw > 350)) throw new Error('Target weight looks wrong');
          if (h != null && (h < 100 || h > 230)) throw new Error('Height should be in cm, between 100 and 230');
          await q(sb.rpc('fq_update_my_goal', { p_diet_type: f.diet, p_target_weight: tw, p_goal: f.goal, p_height_cm: h }));
          Object.assign(S.m, { diet_type: f.diet, target_weight: tw ?? S.m.target_weight, goal: f.goal, height_cm: h ?? S.m.height_cm });
          toast('Saved. Your trainer sees it now.');
        }
        render(true);
      } catch (err) { fail(err); } finally { X.busy(btn, false); }
    });
  }
  window.FQMember = { start };
})();
