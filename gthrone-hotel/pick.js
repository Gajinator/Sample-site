// compact date picker: a month dropdown and a day dropdown, from today up to a year ahead, skipping days the business is closed
window.DPick = (() => {
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = v => { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d); };
  // list the days a visitor may pick: `lead` to `span` days from today (or `len` days from `from`), skipping closed days and a today that is nearly over
  function days(o) {
    const out = [], t = new Date(), now = new Date(); t.setHours(0, 0, 0, 0);
    const start = o.from ? new Date(o.from) : new Date(t.getTime() + (o.lead || 0) * 864e5);
    const stop = o.from ? new Date(start.getTime() + (o.len || 30) * 864e5) : new Date(t.getTime() + (o.span || 365) * 864e5);
    for (let d = new Date(start); d <= stop; d.setDate(d.getDate() + 1)) {
      const h = o.hours ? o.hours[d.getDay()] : [0, 24];
      if (!h) continue;
      if (d.getTime() === t.getTime() && now.getHours() + now.getMinutes() / 60 + 1 >= h[1]) continue;
      out.push(new Date(d));
    }
    return out;
  }
  // which parts of the day ([label, from, to] in hours) fall inside opening hours on that date, and are not already over today
  function parts(o, ps, v) {
    const d = parse(v), h = o.hours ? o.hours[d.getDay()] : [0, 24], now = new Date();
    const today = d.toDateString() === now.toDateString(), cur = now.getHours() + now.getMinutes() / 60;
    return ps.map(([, s, e]) => !!h && Math.max(s, h[0]) < Math.min(e, h[1]) && (!today || cur + 1 < Math.min(e, h[1])));
  }
  // build the two dropdowns inside `box`; call `set(dateString)` whenever the pick changes
  function mount(box, o, set) {
    box.innerHTML = `<label><span>Month</span><select aria-label="${o.label || 'Month'}"></select></label><label><span>Day</span><select aria-label="Day"></select></label>`;
    const [ms, ds] = box.querySelectorAll('select');
    let list = [];
    const fillDays = keep => {
      const [y, m] = ms.value.split('-').map(Number);
      const inMonth = list.filter(d => d.getFullYear() === y && d.getMonth() === m - 1);
      ds.innerHTML = inMonth.map(d => `<option value="${iso(d)}">${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })}</option>`).join('');
      if (keep && inMonth.some(d => iso(d) === keep)) ds.value = keep;
      set(ds.value);
    };
    const refresh = (opts) => {
      Object.assign(o, opts || {});
      const keep = ds.value; list = days(o);
      const months = [...new Map(list.map(d => [`${d.getFullYear()}-${d.getMonth() + 1}`, d])).values()];
      const km = ms.value;
      ms.innerHTML = months.map(d => `<option value="${d.getFullYear()}-${d.getMonth() + 1}">${d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</option>`).join('');
      if (km && [...ms.options].some(x => x.value === km)) ms.value = km;
      fillDays(keep);
    };
    ms.addEventListener('change', () => fillDays());
    ds.addEventListener('change', () => set(ds.value));
    refresh();
    return { refresh };
  }
  // connect a picker to a hidden date input, so the page's own script sees normal input events
  function bind(box, input, o) {
    return mount(box, o, v => { input.value = v || ''; input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })); });
  }
  return { mount, bind, days, parts, iso, parse };
})();
