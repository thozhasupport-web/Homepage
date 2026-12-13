// Thozha homepage: all demos are local simulations. No network calls.
const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as T[];
const html = document.documentElement;

/** A timer group that can be cleared as one; delays collapse under reduced motion. */
class Seq {
  private ids: number[] = [];
  at(ms: number, fn: () => void) { this.ids.push(window.setTimeout(fn, rm ? Math.min(ms, 30) : ms)); }
  clear() { this.ids.forEach(clearTimeout); this.ids = []; }
}

// Cache path lengths once for draw-on effects.
$$<SVGPathElement>('.seam path, .sig path').forEach(p => {
  try { p.style.setProperty('--len', String(Math.ceil(p.getTotalLength()) || 200)); } catch { /* hidden */ }
});

/** Living logo: idle | listening | thinking | speaking | working | completed. */
const lm = (id: string, state: string) => { const el = document.getElementById(id); if (el) el.dataset.state = state; };

// Splash (first visit per session only) → hero reveal. The page is never blocked.
const intro = html.classList.contains('intro') && !rm;
const reveal = () => { html.classList.add('loaded'); $('#top').classList.add('ready'); };
if (intro) setTimeout(reveal, 1050); else reveal();

// Hero decoration: sparse static kolam fragment, built once.
{
  const g = $('#deco g'); const s = 40, o = 40; let d = '', dots = '';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = o + i * s, y = o + j * s;
    dots += `<circle cx="${x}" cy="${y}" r="1.4" fill="currentColor" stroke="none"/>`;
    if ((i + j) % 2 === 0) d += `M${x} ${y - 20}Q${x + 20} ${y - 20} ${x + 20} ${y}Q${x + 20} ${y + 20} ${x} ${y + 20}Q${x - 20} ${y + 20} ${x - 20} ${y}Q${x - 20} ${y - 20} ${x} ${y - 20}Z`;
  }
  g.innerHTML = dots + `<path d="${d}"/><rect x="20" y="20" width="160" height="160" rx="80" stroke-dasharray="2 6"/>`;
}

// Nav: background after scroll, hide on scroll down. One rAF-throttled listener.
{
  const nav = $('#nav'); let lastY = scrollY, tick = false;
  addEventListener('scroll', () => {
    if (tick) return; tick = true;
    requestAnimationFrame(() => {
      tick = false; const y = scrollY;
      nav.classList.toggle('scrolled', y > 8);
      nav.classList.toggle('hide', y > 480 && y > lastY + 2 && !nav.contains(document.activeElement));
      if (y < lastY - 2 || y <= 480) nav.classList.remove('hide');
      lastY = y;
    });
  }, { passive: true });
}

// Hero pointer tilt: only sets CSS variables; CSS transitions ease it.
if (!rm && fine) {
  const hero = $('#top'), app = $('#app'), deco = $('#deco') as unknown as SVGElement;
  let raf = 0, px = 0, py = 0;
  hero.addEventListener('pointermove', e => {
    px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      app.style.setProperty('--ty', (px * 6).toFixed(2) + 'deg');
      app.style.setProperty('--tx', (-py * 5).toFixed(2) + 'deg');
      deco.style.setProperty('--dx', (px * -18).toFixed(1) + 'px');
      deco.style.setProperty('--dy', (py * -18).toFixed(1) + 'px');
      deco.style.setProperty('--rot', (px * 6).toFixed(1) + 'deg');
    });
  });
  hero.addEventListener('pointerleave', () => { app.style.setProperty('--tx', '0deg'); app.style.setProperty('--ty', '0deg'); });
}

// Waveforms: one ~30 fps loop, only while a visible wave is active.
type Wave = { el: HTMLElement; bars: HTMLElement[]; vis: boolean; level: number; target: number };
const waves = new Map<HTMLElement, Wave>();
$$('[data-wave]').forEach(el => {
  const n = +(el.dataset.wave || 24);
  for (let i = 0; i < n; i++) el.appendChild(document.createElement('b'));
  waves.set(el, { el, bars: [...el.children] as HTMLElement[], vis: false, level: 1, target: 1 });
});
const vWaveEl = $('#vWave');
const vw = waves.get(vWaveEl)!; vw.level = vw.target = 0;
let wRun = false, wLast = 0, wt = 0;
const wLoop = (t: number) => {
  if (t - wLast > 33) {
    wLast = t; wt += .12;
    waves.forEach(w => {
      if (!w.vis || !w.el.offsetParent) return;
      w.level += (w.target - w.level) * .25;
      w.bars.forEach((b, i) => {
        const v = .12 + .88 * w.level * Math.abs(Math.sin(wt + i * .45) * Math.sin(wt * .6 + i * .17));
        b.style.transform = `scaleY(${v.toFixed(2)})`;
      });
    });
  }
  if (!document.hidden && [...waves.values()].some(w => w.vis)) requestAnimationFrame(wLoop); else wRun = false;
};
const wStart = () => { if (!wRun && !rm && !document.hidden) { wRun = true; requestAnimationFrame(wLoop); } };
const wio = new IntersectionObserver(es => es.forEach(e => {
  const w = waves.get(e.target as HTMLElement); if (!w) return; w.vis = e.isIntersecting; if (w.vis) wStart();
}));
waves.forEach(w => wio.observe(w.el));
document.addEventListener('visibilitychange', () => { if (!document.hidden) wStart(); });

// Hero chat, with the living logo following the conversation.
{
  const d0 = rm ? 0 : intro ? 1300 : 400, st = $('#heroState');
  const states: Array<[string, string]> = [['listening', 'Listening'], ['thinking', 'Routing'], ['working', 'Crew working'], ['completed', 'Done']];
  $$('#chat > *').forEach((m, i) => setTimeout(() => {
    m.classList.add('in'); const [s, l] = states[i]; lm('heroMark', s); st.textContent = l;
  }, rm ? 0 : d0 + i * 850));
}

// One-shot reveals.
const rio = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('on'); rio.unobserve(e.target); }
}), { rootMargin: '0px 0px -8% 0px' });
$$('[data-r],[data-seam],[data-sig]').forEach(el => rio.observe(el));

/* ---------------- Journey tabs ---------------- */
const panes = $$('.pane'), stepsEl = $('#steps');
panes.forEach((p, i) => {
  p.id = `p${i}`; p.setAttribute('aria-labelledby', `t${i}`);
  stepsEl.insertAdjacentHTML('beforeend',
    `<li role="presentation"><button role="tab" id="t${i}" aria-controls="p${i}" aria-selected="false" tabindex="-1"><span class="mono">0${i + 1}</span><strong>${p.dataset.step}</strong></button></li>`);
});
const tabs = $$<HTMLButtonElement>('button', stepsEl);
const seqs: Seq[] = panes.map(() => new Seq());
const enter: Array<() => void> = [];
let cur = -1;
const show = (i: number, focus = false) => {
  if (i === cur) return;
  seqs.forEach(s => s.clear());
  cur = i;
  tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
  panes.forEach((p, k) => p.classList.toggle('on', k === i));
  if (focus) tabs[i].focus();
  if (innerWidth <= 900) tabs[i].scrollIntoView({ block: 'nearest', inline: 'center', behavior: rm ? 'auto' : 'smooth' });
  enter[i]?.();
};
tabs.forEach((t, i) => t.addEventListener('click', () => show(i)));
stepsEl.addEventListener('keydown', e => {
  const i = tabs.indexOf(document.activeElement as HTMLButtonElement); if (i < 0) return;
  const map: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
  let k = -1;
  if (e.key in map) k = (i + map[e.key] + tabs.length) % tabs.length;
  else if (e.key === 'Home') k = 0; else if (e.key === 'End') k = tabs.length - 1;
  if (k >= 0) { e.preventDefault(); show(k, true); }
});

/* 01 Voice conversation with interruption */
{
  const S = seqs[0], trans = $('#vTrans'), who = $('#vWho'), name = $('#vName');
  const play = $<HTMLButtonElement>('#vPlay'), cut = $<HTMLButtonElement>('#vCut');
  let typing = 0;
  const say = (cls: string, text: string, speaker: 'you' | 'tz') => {
    const m = document.createElement('div'); m.className = `msg ${cls}`; trans.appendChild(m);
    who.textContent = speaker === 'you' ? 'You are speaking' : 'Kural is speaking';
    lm('vMark', speaker === 'you' ? 'listening' : 'speaking');
    vWaveEl.classList.toggle('user', speaker === 'you'); vw.target = 1;
    let n = 0; clearInterval(typing);
    typing = window.setInterval(() => { n += 2; m.textContent = text.slice(0, n); if (n >= text.length) { clearInterval(typing); vw.target = .15; if (speaker === 'you') lm('vMark', 'thinking'); } }, rm ? 1 : 28);
    if (rm) { m.textContent = text; }
    return m;
  };
  const reset = () => { S.clear(); clearInterval(typing); trans.innerHTML = ''; who.textContent = 'Idle'; lm('vMark', 'idle'); vw.target = 0; cut.disabled = true; play.disabled = false; };
  let tzLine: HTMLElement | null = null;
  play.addEventListener('click', () => {
    reset(); play.disabled = true;
    S.at(100, () => say('you', 'Can you move my 3 o\'clock to tomorrow and let Ravi know?', 'you'));
    S.at(2300, () => { tzLine = say('tz', 'Sure. Tomorrow at 3 is free, so I\'ll move it there and send Ravi a short note saying the meeting has moved to', 'tz'); cut.disabled = false; });
    S.at(7600, () => { cut.disabled = true; play.disabled = false; who.textContent = 'Done'; lm('vMark', 'completed'); vw.target = 0; });
  });
  cut.addEventListener('click', () => {
    S.clear(); clearInterval(typing); cut.disabled = true;
    tzLine?.classList.add('cut'); vw.target = 0; who.textContent = 'Stopped. Listening'; lm('vMark', 'listening');
    S.at(500, () => say('you', 'Actually, make it 4.', 'you'));
    S.at(1900, () => say('tz', 'Got it. 4 o\'clock tomorrow, and Ravi will hear about it.', 'tz'));
    S.at(4600, () => { play.disabled = false; who.textContent = 'Done'; lm('vMark', 'completed'); vw.target = 0; });
  });
  $('#voices').addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('button'); if (!b) return;
    $$('button', $('#voices')).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    name.textContent = b.textContent || '';
    vWaveEl.classList.remove('user'); vw.target = 1; who.textContent = `${b.textContent} preview`; lm('vMark', 'speaking');
    S.at(1400, () => { vw.target = 0; who.textContent = 'Idle'; lm('vMark', 'idle'); });
  });
  enter[0] = () => { if (!trans.children.length) play.click(); };
}

/* 02 Routing */
{
  const why = $('#rtWhy');
  const reasons = [
    'Short, conversational, needs an instant answer. Gemini Live handles it in real time.',
    'Needs to read code, change files and run tests. That goes to GPT / Codex.',
    'Asked to stay offline, so it stays on a local model on your machine.',
  ];
  const mp = $('#rtMotion') as unknown as SVGElement;
  const setRoute = (k: number) => {
    [0, 1, 2].forEach(n => $(`#w${n}`).classList.toggle('hot', n === k));
    $$('#rt .node[data-n]').forEach(n => n.classList.toggle('hot', +(n.dataset.n || 0) === k));
    $$('#rtc button').forEach(b => b.setAttribute('aria-pressed', String(+(b.dataset.k || 0) === k)));
    mp.querySelector('mpath')?.setAttribute('href', `#w${k}`);
    why.textContent = reasons[k];
  };
  if (rm) $('#rtDot').remove();
  $('#rtc').addEventListener('click', e => { const b = (e.target as HTMLElement).closest('button'); if (b) setRoute(+(b.dataset.k || 0)); });
  enter[1] = () => setRoute(1);
}

/* 03 Agents with steer / cancel and a side conversation */
{
  const S = seqs[2], lanesEl = $('#lanes'), side = $('#aSide');
  const start = $<HTMLButtonElement>('#aStart'), steer = $<HTMLButtonElement>('#aSteer'), cancel = $<HTMLButtonElement>('#aCancel');
  const defs = [['Planner', 'splits the job'], ['Researcher', 'reads the repo'], ['Coder', 'writes the fix'], ['Verifier', 'runs the tests']];
  lanesEl.innerHTML = defs.map(([n, s]) => `<div class="lane"><span>${n}<small>${s}</small></span><div class="bar"><i></i></div><span class="mono">idle</span></div>`).join('');
  lanesEl.style.display = 'grid'; lanesEl.style.gap = '14px';
  const L = $$('.lane', lanesEl);
  const timing = [[0, 700], [500, 1700], [1300, 2600], [3500, 1500]];
  const msg = (cls: string, t: string) => side.insertAdjacentHTML('beforeend', `<div class="msg ${cls}">${t}</div>`);
  const set = (l: HTMLElement, w: number, ms: number, label: string) => {
    const i = $('i', l); i.style.transition = ms ? `transform ${ms}ms cubic-bezier(.4,0,.2,1)` : 'none';
    i.style.transform = `scaleX(${w})`; $('.mono', l).textContent = label;
  };
  const run = () => {
    S.clear(); side.innerHTML = ''; start.disabled = true; steer.disabled = cancel.disabled = false;
    lm('aMark', 'thinking'); $('#aState').textContent = 'Planning'; S.at(700, () => { lm('aMark', 'working'); $('#aState').textContent = 'Crew working'; });
    L.forEach(l => { l.classList.remove('done', 'cancelled'); set(l, 0, 0, 'queued'); });
    timing.forEach(([at, dur], i) => {
      S.at(at + 40, () => set(L[i], 1, dur, 'working'));
      S.at(at + dur + 60, () => { L[i].classList.add('done'); $('.mono', L[i]).textContent = 'done'; if (i === 3) finish(); });
    });
    S.at(1500, () => msg('you', 'While that runs, what\'s the weather tomorrow?'));
    S.at(2300, () => msg('tz', 'Light rain in the morning, clear by noon. The fix is still going.'));
  };
  const finish = () => { lm('aMark', 'completed'); $('#aState').textContent = 'Crew done'; steer.disabled = cancel.disabled = true; start.disabled = false; start.textContent = 'Run again'; msg('tz', 'All done. Tests pass. Want me to push it?'); };
  start.addEventListener('click', run);
  steer.addEventListener('click', () => { steer.disabled = true; msg('you', 'Keep the old function name.'); S.at(600, () => msg('tz', 'Noted. The coder will keep parseDate as it is.')); });
  cancel.addEventListener('click', () => {
    S.clear(); steer.disabled = cancel.disabled = true; start.disabled = false; start.textContent = 'Start again';
    L.forEach(l => { if (!l.classList.contains('done')) { const i = $('i', l); const m = getComputedStyle(i).transform; i.style.transition = 'none'; i.style.transform = m === 'none' ? 'scaleX(0)' : m; l.classList.add('cancelled'); $('.mono', l).textContent = 'cancelled'; } });
    msg('tz', 'Stopped everything. Nothing was changed.'); lm('aMark', 'idle'); $('#aState').textContent = 'Crew stopped';
  });
  enter[2] = () => { if (start.textContent === 'Start the job') run(); };
}

/* 04 Thozha Pilot desktop, Nizhal cursor, Vizhi read-back */
{
  const S = seqs[3], viz = $('#deskviz'), scr = $('#scr'), ghost = $('#ghost'), log = $('#alog'), calc = $('#calc');
  const keys = $('#keys'), dockCalc = $('#dockCalc'), appName = $('#dApp'), ask = $('#dAsk');
  const runBtn = $<HTMLButtonElement>('#dRun');
  let a = 128, b = 7;
  const clock = () => { const d = new Date(); $('#dClock').textContent = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
  clock();
  const rel = (el: Element) => { const r = el.getBoundingClientRect(), v = viz.getBoundingClientRect(); return [r.left - v.left + r.width / 2, r.top - v.top + r.height / 2]; };
  const move = (el: Element) => { const [x, y] = rel(el); ghost.style.transform = `translate(${x - 3}px,${y - 2}px)`; };
  const click = (el: Element) => {
    const [x, y] = rel(el); const r = document.createElement('span'); r.className = 'ripple';
    r.style.left = x + 'px'; r.style.top = y + 'px'; viz.appendChild(r); setTimeout(() => r.remove(), 520);
  };
  const step = (t: string, cls = 'on') => { const li = document.createElement('li'); li.textContent = t; li.className = cls; log.appendChild(li); log.querySelectorAll('li').forEach((x, i, all) => { if (all.length > 7 && i < all.length - 7) x.remove(); }); };
  const press = (k: string) => { const el = $(`[data-k="${k}"]`, keys); el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 150); };
  const run = () => {
    S.clear(); runBtn.disabled = true; log.innerHTML = ''; calc.classList.add('closed'); dockCalc.classList.remove('open'); appName.textContent = 'Finder'; scr.textContent = '0';
    ghost.style.transition = 'none'; ghost.style.transform = `translate(${viz.clientWidth * .5}px,${viz.clientHeight * .55}px)`;
    void ghost.offsetWidth; ghost.style.transition = '';
    const result = a * b;
    let t = 250; lm('dMark', 'working');
    step(`heard: "${a} × ${b}"`);
    S.at(t, () => move(dockCalc));
    t += 700; S.at(t, () => { click(dockCalc); dockCalc.classList.add('bounce', 'open'); step('open Calculator'); });
    t += 500; S.at(t, () => { dockCalc.classList.remove('bounce'); calc.classList.remove('closed'); appName.textContent = 'Calculator'; });
    let entry = '', acc = 0;
    const seq = [...String(a), '×', ...String(b), '='];
    seq.forEach(k => {
      t += 560; S.at(t, () => move($(`[data-k="${k}"]`, keys)));
      S.at(t + 400, () => {
        const el = $(`[data-k="${k}"]`, keys); click(el); press(k);
        if (/\d/.test(k)) { entry += k; scr.textContent = entry; }
        else if (k === '×') { acc = +entry; entry = ''; step(`type ${acc} ×`); }
        else if (k === '=') { const v = acc * +entry; scr.textContent = v.toLocaleString('en-US'); step(`type ${entry} =`); }
      });
    });
    t += 1100; S.at(t, () => { move(scr); });
    t += 600; S.at(t, () => {
      const read = +(scr.textContent || '').replace(/,/g, '');
      step(`Vizhi reads → ${scr.textContent}`); lm('dMark', 'thinking');
      S.at(500, () => {
        const ok = read === result;
        step(ok ? `verified: ${a} × ${b} = ${result.toLocaleString('en-US')}` : 'mismatch, retrying', ok ? 'ok' : 'on');
        step(`said: "${result.toLocaleString('en-US')}"`); lm('dMark', ok ? 'completed' : 'working');
        runBtn.disabled = false; runBtn.textContent = 'Run again';
      });
    });
  };
  runBtn.addEventListener('click', run);
  $('#dNew').addEventListener('click', () => {
    a = 12 + Math.floor(Math.random() * 980); b = 2 + Math.floor(Math.random() * 18);
    ask.textContent = `Ask: "What's ${a} times ${b}?"`; run();
  });
  enter[3] = () => { requestAnimationFrame(() => { if (!log.children.length) run(); }); };
}

/* 05 Android approval */
{
  const card = $('#apcard'), status = $('#apstatus');
  const reset = () => { status.textContent = 'Waiting for you'; status.className = 'status'; card.classList.remove('resolved'); $$<HTMLButtonElement>('button', card).forEach(b => (b.disabled = false)); };
  card.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('button'); if (!b) return;
    status.textContent = b.dataset.t || ''; status.className = `status ${b.dataset.a}`; card.classList.add('resolved');
    $$<HTMLButtonElement>('button', card).forEach(x => (x.disabled = true));
    $('#apReset').focus({ preventScroll: true });
  });
  $('#apReset').addEventListener('click', reset);
  enter[4] = reset;
}

/* 06 Verification and delivery */
{
  const S = seqs[5], lines = $$('#term div'), deliver = $('#deliver');
  const run = () => {
    S.clear(); lines.forEach(l => l.classList.remove('on')); deliver.classList.add('wait'); lm('vfMark', 'idle');
    lines.forEach((l, i) => S.at(150 + i * 520, () => l.classList.add('on')));
    S.at(150 + lines.length * 520 + 200, () => { deliver.classList.remove('wait'); lm('vfMark', 'completed'); });
  };
  $('#tRun').addEventListener('click', run);
  enter[5] = run;
}

// Start the first stage only when the journey scrolls into view.
{
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { show(0); io.disconnect(); } }, { rootMargin: '0px 0px -20% 0px' });
  io.observe($('#journey'));
  panes[0].classList.add('on'); tabs[0].setAttribute('aria-selected', 'true'); tabs[0].tabIndex = 0;
}

/* ---------------- Teach Mode ---------------- */
{
  const S = new Seq();
  const desk = $('#tdesk'), cursor = $('#tCur'), tag = $('#tCurTag'), mail = $('#tMail'), files = $('#tFiles');
  const search = $('#tSearch'), subj = $('#tSubj'), att = $('#tAtt'), fl = $('#tFl'), dockMail = $('#tDockMail'), appName = $('#tApp');
  const events = $('#tEvents'), wf = $('#tWf'), consent = $<HTMLInputElement>('#tConsent'), startBtn = $<HTMLButtonElement>('#tStart');
  const bars = $$('.tsteps span'), phases = $$('.tphase'), time = $('#tTime');
  let clock = 0, secs = 0, stopped = false;

  const phase = (p: number) => {
    phases.forEach((x, i) => x.classList.toggle('on', i === p));
    bars.forEach((x, i) => x.classList.toggle('on', i <= p));
    const f = phases[p].querySelector<HTMLElement>('button:not([disabled]), input');
    if (p > 0) f?.focus({ preventScroll: true });
  };
  const rel = (el: Element) => { const r = el.getBoundingClientRect(), v = desk.getBoundingClientRect(); return [r.left - v.left + r.width / 2, r.top - v.top + r.height / 2]; };
  const move = (el: Element) => { const [x, y] = rel(el); cursor.style.transform = `translate(${x - 3}px,${y - 2}px)`; };
  const click = (el: Element) => { const [x, y] = rel(el); const r = document.createElement('span'); r.className = 'ripple'; r.style.left = x + 'px'; r.style.top = y + 'px'; desk.appendChild(r); setTimeout(() => r.remove(), 520); };
  const observed: string[] = [];
  const capture = (ev: string, step: string) => {
    observed.push(step);
    const li = document.createElement('li'); const s = String(secs).padStart(2, '0');
    li.innerHTML = `<span>00:${s}</span>${ev}`; events.appendChild(li); events.scrollTop = events.scrollHeight;
  };
  const resetDesk = () => {
    mail.classList.add('closed'); files.classList.add('closed'); dockMail.classList.remove('open');
    search.textContent = 'Search'; search.classList.remove('typed'); subj.textContent = 'Select a message';
    att.style.visibility = 'hidden'; att.classList.remove('hit');
    $$('.item', mail).forEach(i => i.classList.remove('dim', 'sel'));
    fl.querySelector('.new')?.remove(); appName.textContent = 'Finder';
    cursor.style.transition = 'none'; cursor.style.transform = `translate(${desk.clientWidth * .45}px,${desk.clientHeight * .5}px)`;
    void cursor.offsetWidth; cursor.style.transition = '';
  };
  // The workflow; `capture` is skipped during preview replay.
  const perform = (record: boolean, done: () => void) => {
    resetDesk(); let t = 300;
    const cap = (e: string, s: string) => { if (record) capture(e, s); };
    S.at(t, () => move(dockMail));
    t += 700; S.at(t, () => { click(dockMail); dockMail.classList.add('open', 'bounce'); cap('click Dock › Mail', 'Open Mail'); });
    t += 450; S.at(t, () => { dockMail.classList.remove('bounce'); mail.classList.remove('closed'); appName.textContent = 'Mail'; });
    t += 650; S.at(t, () => move(search));
    t += 650; S.at(t, () => { click(search); search.classList.add('typed'); });
    const q = 'from:billing';
    for (let i = 1; i <= q.length; i++) S.at(t + i * 55, () => { search.textContent = q.slice(0, i); });
    t += q.length * 55 + 250; S.at(t, () => {
      $$('.item', mail).forEach(i => i.classList.toggle('dim', !(i.querySelector('b')?.textContent || '').startsWith('Billing')));
      cap('type "from:billing" in search', 'Search Mail for messages from billing');
    });
    t += 600; S.at(t, () => move($('[data-m="0"]', mail)));
    t += 650; S.at(t, () => { const it = $('[data-m="0"]', mail); click(it); it.classList.add('sel'); subj.textContent = 'Invoice for May'; att.style.visibility = 'visible'; cap('open "Invoice for May"', 'Open the newest billing message'); });
    t += 700; S.at(t, () => { files.classList.remove('closed'); });
    t += 400; S.at(t, () => move(att));
    t += 650; S.at(t, () => { click(att); att.classList.add('hit'); });
    t += 500; S.at(t, () => move($('.fl', files)));
    t += 750; S.at(t, () => {
      click($('.fl', files)); att.classList.remove('hit');
      fl.insertAdjacentHTML('afterbegin', '<div class="new"><svg><use href="#i-pdf"/></svg>invoice-may.pdf</div>');
      appName.textContent = 'Finder'; cap('drag invoice-may.pdf → Invoices', 'Save the attachment to the Invoices folder');
    });
    t += 900; S.at(t, done);
  };

  const buildWf = () => {
    wf.innerHTML = '';
    observed.forEach(s => addStep(s));
  };
  const addStep = (text: string) => {
    const li = document.createElement('li');
    li.innerHTML = `<input type="text" aria-label="Step" /><span class="tools"><button type="button" data-act="up" aria-label="Move step up">↑</button><button type="button" data-act="del" aria-label="Remove step">✕</button></span>`;
    li.querySelector('input')!.value = text; wf.appendChild(li); return li;
  };
  wf.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('button'); if (!b) return;
    const li = b.closest('li')!;
    if (b.dataset.act === 'del') li.remove();
    else if (li.previousElementSibling) wf.insertBefore(li, li.previousElementSibling);
  });

  const finishObserve = () => {
    clearInterval(clock); desk.classList.remove('recording'); tag.textContent = 'You'; lm('tMark', 'thinking');
    S.at(400, () => { buildWf(); phase(2); lm('tMark', 'completed'); });
  };
  consent.addEventListener('change', () => { startBtn.disabled = !consent.checked; });
  startBtn.addEventListener('click', () => {
    S.clear(); observed.length = 0; events.innerHTML = ''; secs = 0; stopped = false; time.textContent = '00:00';
    desk.classList.add('recording'); tag.textContent = 'You · observed'; phase(1); lm('tMark', 'listening');
    clearInterval(clock); clock = window.setInterval(() => { secs++; time.textContent = `00:${String(secs).padStart(2, '0')}`; }, 1000);
    perform(true, () => { if (!stopped) finishObserve(); });
  });
  $('#tStop').addEventListener('click', () => { stopped = true; S.clear(); finishObserve(); });
  $('#tAdd').addEventListener('click', () => addStep('Describe a new step').querySelector('input')!.select());
  $('#tSave').addEventListener('click', () => {
    const n = $$<HTMLInputElement>('input', wf).filter(i => i.value.trim()).length;
    $('#tCount').textContent = `${n} step${n === 1 ? '' : 's'}`; phase(3);
  });
  $('#tReplay').addEventListener('click', () => { S.clear(); tag.textContent = 'Preview'; perform(false, () => { tag.textContent = 'You'; }); });
  $('#tReset').addEventListener('click', () => {
    S.clear(); clearInterval(clock); desk.classList.remove('recording'); consent.checked = false; startBtn.disabled = true;
    events.innerHTML = ''; wf.innerHTML = ''; tag.textContent = 'You'; resetDesk(); phase(0); consent.focus({ preventScroll: true });
  });
  requestAnimationFrame(resetDesk);
}
