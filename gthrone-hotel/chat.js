// guided booking chat: tap a choice, pick a day, pick a time of day, then it opens WhatsApp with the message typed out
(() => {
  const C = window.CHAT; if (!C) return;
  const css = `
.gc-fab{position:fixed;right:16px;bottom:16px;z-index:40;width:58px;height:58px;border-radius:50%;border:0;cursor:pointer;background:${C.accent};color:${C.accentInk};display:grid;place-items:center;box-shadow:0 10px 26px -8px rgba(0,0,0,.45)}
.gc-fab svg{width:26px;height:26px}
.gc{position:fixed;right:12px;bottom:84px;z-index:41;width:min(360px,calc(100vw - 24px));max-height:min(560px,calc(100svh - 110px));display:flex;flex-direction:column;background:${C.bg};color:${C.ink};border-radius:20px;box-shadow:0 24px 60px -18px rgba(0,0,0,.5);font:15px/1.45 ${C.font};overflow:hidden;transform:translateY(12px);opacity:0;pointer-events:none;transition:.22s ease}
.gc.on{transform:none;opacity:1;pointer-events:auto}
.gc-h{display:flex;align-items:center;gap:10px;padding:14px 16px;background:${C.accent};color:${C.accentInk}}
.gc-h b{flex:1;font-weight:700}.gc-h small{display:block;font-weight:400;opacity:.8;font-size:12px}
.gc-x{background:none;border:0;color:inherit;font-size:22px;line-height:1;cursor:pointer;padding:4px 6px}
.gc-b{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:8px}
.gc-m{max-width:85%;padding:9px 13px;border-radius:16px 16px 16px 4px;background:${C.bubble}}
.gc-m.me{align-self:flex-end;border-radius:16px 16px 4px 16px;background:${C.accent};color:${C.accentInk}}
.gc-o{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px}
.gc-o button,.gc-o a{font:inherit;font-size:14px;color:${C.ink};background:none;border:1.5px solid ${C.line};border-radius:999px;padding:8px 13px;cursor:pointer;text-decoration:none}
.gc-o button:disabled{opacity:.35;cursor:default}
.gc-f{display:grid;gap:8px;padding:10px;border:1.5px solid ${C.line};border-radius:14px}.gc-dp{display:grid;grid-template-columns:1.4fr 1fr;gap:8px}.gc-f label{display:grid;gap:3px;font-size:12px;opacity:.85}.gc-f select{font:inherit;font-size:15px;color:${C.ink};background:${C.bg};border:1.5px solid ${C.line};border-radius:10px;padding:9px 8px;min-height:42px;width:100%}.gc-f option:disabled{color:#999}.gc-go{font:inherit;font-weight:600;border:0;border-radius:999px;padding:10px;background:${C.accent};color:${C.accentInk};cursor:pointer}
.gc-o .go{background:#1fa855;border-color:#1fa855;color:#fff;font-weight:600}
`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
  const old = document.querySelector('.wa'); if (old) old.remove();
  document.body.insertAdjacentHTML('beforeend', `<button class="gc-fab" type="button" aria-label="Chat with us" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/></svg></button>
<div class="gc" role="dialog" aria-label="Chat with ${C.name}"><div class="gc-h"><b>${C.name}<small>Replies come on WhatsApp</small></b><button class="gc-x" type="button" aria-label="Close chat">×</button></div><div class="gc-b" aria-live="polite"></div></div>`);
  const fab = document.querySelector('.gc-fab'), box = document.querySelector('.gc'), body = box.querySelector('.gc-b');
  const say = (t, me) => { const m = document.createElement('div'); m.className = 'gc-m' + (me ? ' me' : ''); m.textContent = t; body.append(m); body.scrollTop = body.scrollHeight; };
  const opts = (list, pick) => { const o = document.createElement('div'); o.className = 'gc-o'; list.forEach(x => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x.label; if (x.off) b.disabled = true; b.onclick = () => { o.remove(); say(x.label, true); setTimeout(() => pick(x), 250); }; o.append(b); }); body.append(o); body.scrollTop = body.scrollHeight; };
  let st = {};
  function start(call) {
    body.innerHTML = ''; st = {};
    if (call) { st.what = null; say(C.callQ + ' And what time of day?'); return askDay(true); }
    say(C.hello); say(C.q1);
    opts([...C.choices.map(c => ({ label: c })), { label: 'Book a call' }], x => { if (x.label === 'Book a call') { say(C.callQ + ' And what time of day?'); return askDay(true); } st.what = x.label; say(C.q2 + ' And what time of day?'); askDay(false); });
  }
  function askDay(call) {
    st.call = call;
    const f = document.createElement('div'); f.className = 'gc-f';
    f.innerHTML = `<div class="gc-dp"></div><label><span>Time</span><select class="gc-t" aria-label="Time of day"></select></label><button type="button" class="gc-go">Continue</button>`;
    body.append(f); body.scrollTop = body.scrollHeight;
    const ts = f.querySelector('.gc-t');
    const times = v => {
      const ok = DPick.parts(C, C.parts, v);
      ts.innerHTML = C.parts.map((t, i) => ok[i] ? `<option value="${i}">${t[0]}</option>` : '').join('');
      ts.value = String(ok.indexOf(true));
    };
    let day = '';
    DPick.mount(f.querySelector('.gc-dp'), { hours: C.hours, lead: C.lead || 0, span: C.span || 60 }, v => { day = v; if (v) times(v); });
    f.querySelector('.gc-go').onclick = () => {
      const t = C.parts[+ts.value]; if (!day || !t) return;
      const d = DPick.parse(day);
      st.day = { d, long: d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) }; st.time = t;
      f.remove(); say(`${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}, ${t[0].toLowerCase()}`, true);
      setTimeout(done, 250);
    };
  }
  function done() {
    const msg = st.call ? C.callMsg(st.day.long, st.time[3]) : C.msg(st.what, st.day.long, st.time[3]);
    say('Here is your message. Tap below to send it on WhatsApp.');
    say(msg);
    const o = document.createElement('div'); o.className = 'gc-o';
    o.innerHTML = `<a class="go" href="https://wa.me/${C.wa}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Send on WhatsApp</a><button type="button">Start again</button>`;
    o.querySelector('button').onclick = () => start();
    body.append(o); body.scrollTop = body.scrollHeight;
  }
  const open = (on, call) => { box.classList.toggle('on', on); fab.setAttribute('aria-expanded', on); if (on && (call || !body.children.length)) start(call); };
  fab.onclick = () => open(!box.classList.contains('on'));
  box.querySelector('.gc-x').onclick = () => open(false);
  document.addEventListener('click', e => { const t = e.target.closest('[data-chat]'); if (!t) return; e.preventDefault(); open(true, t.dataset.chat === 'call'); });
})();
