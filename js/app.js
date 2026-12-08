/* Steady Ground Texas — app
   Plain JavaScript, no build step, no network calls.
   Answers live only in this browser (localStorage) so a family can come back
   later, and "Clear my answers" wipes them for shared computers. */
{
  'use strict';
  const { questions, regions, resources, cats, docs, facts, has, DIRECTORY, AGING } = window.SG;
  const KEY = 'sg-tx-v1';
  const view = document.getElementById('view');
  const toastEl = document.getElementById('toast');

  /* ---------- state ---------- */
  let S = { a: {}, step: 0, done: {}, docs: {}, finished: false };
  try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) { /* storage blocked: still works, just won't remember */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

  /* ---------- text helpers ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Turns "{N} {is} homeless" into "Sam is homeless" / "You are homeless".
  function words(a) {
    const self = a.who === 'self';
    const nm = (a.name || '').trim().slice(0, 40);
    const n = self ? 'you' : nm || (a.who === 'pro' ? 'your client' : 'your loved one');
    const N = self ? 'You' : nm || (a.who === 'pro' ? 'Your client' : 'Your loved one');
    return {
      n, N,
      is: self ? 'are' : 'is', Is: self ? 'Are' : 'Is',
      has: self ? 'have' : 'has', Has: self ? 'Have' : 'Has',
      was: self ? 'were' : 'was',
      does: self ? 'do' : 'does', Does: self ? 'Do' : 'Does',
      doesnt: self ? 'don’t' : 'doesn’t',
      their: self ? 'your' : nm ? nm + '’s' : 'their',
      self: self ? 'yourself' : 'themselves',
      s: self ? '' : 's', es: self ? '' : 'es'
    };
  }
  function T(str, a) {
    const w = words(a || S.a);
    // Once the name has appeared in a sentence, the possessive becomes "their"
    // ("Mom may lose their housing", not "Mom may lose Mom’s housing").
    let named = false;
    return String(str).replace(/\{(\w+)\}/g, (m, k) => {
      if (k === 'n' || k === 'N') named = true;
      if (k === 'their' && named && w.their.endsWith('’s')) return 'their';
      return k in w ? w[k] : m;
    });
  }
  // Escaped and personalised: every string that reaches innerHTML goes through here.
  const H = (str, a) => esc(T(str, a));

  const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  function speak(text) {
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.9; // a little slower is easier to follow
      u.lang = 'en-US';
      speechSynthesis.speak(u);
    } catch (e) { toast('Reading aloud isn’t available in this browser.'); }
  }

  // Text size is a preference, not an answer, so "Clear my answers" leaves it alone.
  const TS_KEY = 'sg-tx-textsize';
  function setTextSize(n) {
    n = Math.max(0, Math.min(2, n | 0));
    document.documentElement.classList.remove('ts-1', 'ts-2');
    if (n) document.documentElement.classList.add('ts-' + n);
    document.querySelectorAll('[data-ts]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.ts === n)));
    try { localStorage.setItem(TS_KEY, String(n)); } catch (e) {}
  }
  try { setTextSize(+localStorage.getItem(TS_KEY) || 0); } catch (e) { setTextSize(0); }

  const visibleQs = () => questions.filter(q => !q.show || q.show(S.a));
  const region = () => regions.find(r => r.id === S.a.region) || regions[regions.length - 1];
  const telHref = p => 'tel:' + String(p).replace(/[^0-9]/g, '').replace(/^211$/, '211');

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => toastEl.classList.remove('on'), 2600);
  }
  function focusMain() {
    const h = view.querySelector('[data-focus]');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    window.scrollTo(0, 0);
  }

  /* ---------- views ---------- */
  function go(name) {
    const target = name === 'home' ? '' : name;
    if (target && location.hash.slice(1) !== target) { location.hash = target; return; } // hashchange renders
    if (!target && location.hash) history.replaceState(null, '', location.pathname + location.search);
    render();
  }
  function render() {
    const h = location.hash.slice(1);
    if (h === 'questions') renderQ();
    else if (h === 'plan' && S.finished) renderPlan();
    else if (h === 'browse') renderBrowse();
    else if (h === 'safety') renderCrisis();
    else renderHome();
    focusMain();
  }

  /* Welcome: what this is, the promise of privacy, and one clear button. */
  function renderHome() {
    const resume = S.step > 0 && !S.finished;
    view.innerHTML = `
    <section class="hero band fade">
      <div class="wrap">
        <div>
          <h1 data-focus>Find housing and help for someone you love</h1>
          <p class="lede">Answer a few simple questions about a family member or friend — including an older adult — living with a mental illness in Texas. We’ll show the housing, benefits, help at home and local services they may qualify for, and exactly how to start.</p>
          <p>About 5 minutes. Every question has a “not sure” option. Use the <strong>A+</strong> button at the top for larger text.</p>
          <div class="actions">
            <button type="button" class="gold" data-act="start">${resume ? 'Continue where I left off' : (S.finished ? 'See my plan' : 'Start the questions')}</button>
            ${resume || S.finished ? '<button type="button" class="btn ghost" data-act="restart">Start over</button>' : '<button type="button" class="btn ghost" data-act="browse">Just browse resources</button>'}
          </div>
        </div>
        ${heroArt()}
      </div>
    </section>
    <section class="band talk">
      <div class="wrap">
        <h2>Prefer to talk with a person?</h2>
        <p>The Aging &amp; Disability Resource Center gives free help over the phone — they can check benefits and fill out applications with you. In Tarrant County and across Texas: <a class="ph" href="tel:18559372372">1-855-937-2372</a>. For any other local help, dial <a class="ph" href="tel:211">2-1-1</a>.</p>
      </div>
    </section>
    <section class="band">
      <div class="wrap promise">
        <div><strong>Private</strong><span>Answers stay on this device. No account, no sign-up, nothing sent.</span></div>
        <div><strong>Explained</strong><span>Every suggestion says why it may fit, so you know what to ask for.</span></div>
        <div><strong>Practical</strong><span>Phone numbers, what to say when you call, and papers to gather.</span></div>
      </div>
    </section>
    <section class="covers band">
      <div class="wrap">
        <h2>What this guide covers</h2>
        <ul>
          <li>Mental-health housing programs: Supportive Housing Rental Assistance, Section 811, HCBS-AMH, Project Access</li>
          <li>Vouchers, affordable apartments and homeless services in your area</li>
          <li>Your local public mental health center and crisis line</li>
          <li>Disability income (SSI/SSDI), with free help applying or appealing</li>
          <li>Food, utility, phone and medicine costs</li>
          <li>Working without losing benefits</li>
          <li>Legal help, money management and planning ahead</li>
          <li>Support for you as a caregiver</li>
        </ul>
      </div>
    </section>`;
  }

  function heroArt() {
    // A house with the porch light on, among bluebonnets: someone is home.
    const bonnet = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0v-26" stroke="#3f7f4a" stroke-width="2.4"/><g fill="#3d5bd6"><circle cx="0" cy="-30" r="4.5"/><circle cx="-3.5" cy="-23" r="4"/><circle cx="3.5" cy="-23" r="4"/><circle cx="-4" cy="-15" r="3.6"/><circle cx="4" cy="-15" r="3.6"/></g><circle cx="0" cy="-35" r="3" fill="#fff"/></g>`;
    const flowers = [[40, 300, 1], [70, 312, .8], [300, 306, .9], [330, 296, 1.1], [360, 314, .8], [20, 318, .7], [385, 300, .9]].map(f => bonnet(...f)).join('');
    return `<svg class="hero-art" viewBox="0 0 400 330" role="img" aria-label="A small house with a warm lit window among bluebonnet flowers">
      <defs>
        <radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#f2a516" stop-opacity=".55"/><stop offset="1" stop-color="#f2a516" stop-opacity="0"/></radialGradient>
        <linearGradient id="wall" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fdebdf"/><stop offset="1" stop-color="#f3d3bd"/></linearGradient>
        <linearGradient id="hill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2f7a6e"/><stop offset="1" stop-color="#0c4f53"/></linearGradient>
      </defs>
      <circle cx="320" cy="62" r="26" fill="#fdebdf" opacity=".9"/>
      <path d="M0 262 Q120 222 210 244 T400 236 V330 H0z" fill="url(#hill)"/>
      <circle cx="200" cy="190" r="120" fill="url(#glow)"/>
      <path d="M118 142 200 78l82 64v118H118z" fill="url(#wall)"/>
      <path d="M200 78l82 64v118h-20V146z" fill="#e7bfa4"/>
      <path d="M100 150 200 66l100 84" fill="none" stroke="#13201f" stroke-width="14" stroke-linejoin="round" stroke-linecap="round"/>
      <rect x="140" y="168" width="40" height="38" rx="4" fill="#f2a516"/>
      <path d="M160 168v38M140 187h40" stroke="#c9840a" stroke-width="3"/>
      <rect x="208" y="196" width="40" height="64" rx="5" fill="#0f5e63"/>
      <circle cx="240" cy="230" r="3" fill="#f2a516"/>
      <path d="M228 260 C230 280 200 296 180 330 H250 C262 300 246 282 248 260z" fill="#e9d2bf" opacity=".85"/>
      ${flowers}
    </svg>`;
  }

  /* One question per screen keeps it calm and works on any phone. */
  function renderQ() {
    const qs = visibleQs();
    if (S.step >= qs.length) S.step = qs.length - 1;
    if (S.step < 0) S.step = 0;
    const q = qs[S.step];
    const sections = [...new Set(qs.map(x => x.section))];
    const cur = sections.indexOf(q.section);
    const val = S.a[q.id];
    let body = '';
    if (q.type === 'one' || q.type === 'many') {
      const multi = q.type === 'many';
      body = (multi ? '<p class="multi-note">You can choose more than one.</p>' : '') +
        `<div class="opts">${q.opts.map(([v, label], i) => {
          const checked = multi ? has(val, v) : val === v;
          return `<label class="opt"><input type="${multi ? 'checkbox' : 'radio'}" name="${q.id}" value="${v}" ${checked ? 'checked' : ''}><span>${H(label)}</span></label>`;
        }).join('')}</div>`;
    } else if (q.type === 'region') {
      const cur = val || 'tarrant'; // most people using this guide are in Tarrant County
      const groups = [...new Set(regions.map(r => r.group))];
      body = `<label for="regionSel" class="hint">Choose the closest area:</label>
        <select id="regionSel" name="region">${groups.map(g => `<optgroup label="${esc(g)}">${regions.filter(r => r.group === g).map(r => `<option value="${r.id}" ${cur === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</optgroup>`).join('')}</select>
        <p class="hint" style="margin-top:10px">Not on the list or not sure? Choose “Somewhere else” — we’ll give you the statewide lookup by county.</p>`;
    } else if (q.type === 'text') {
      body = `<label for="txt" class="hint">This is optional.</label><input id="txt" type="text" autocomplete="off" maxlength="40" placeholder="${esc(q.placeholder || '')}" value="${esc(val || '')}">`;
    }
    view.innerHTML = `
    <section class="q-shell fade">
      <div class="narrow">
        <div class="progress" aria-label="Progress">
          <ol class="steps">${sections.map((s, i) => `<li class="${i < cur ? 'done' : i === cur ? 'now' : ''}">${esc(s)}</li>`).join('')}</ol>
          <div class="count" aria-live="polite">Question ${S.step + 1} of ${qs.length}</div>
        </div>
        <form id="qform" novalidate>
          <fieldset>
            <legend data-focus>${H(q.q)}</legend>
            ${q.hint ? `<p class="hint">${H(q.hint)}</p>` : ''}
            <details class="why"><summary>Why we ask</summary><p>${H(q.why)}</p></details>
            ${body}
          </fieldset>
          <div class="nav">
            ${S.step > 0 ? '<button type="button" class="ghost" data-act="back">← Back</button>' : '<button type="button" class="ghost" data-act="home">← Home</button>'}
            <div class="right">
              ${canSpeak ? '<button type="button" class="link" data-act="speak">Read aloud</button>' : ''}
              <button type="button" class="link" data-act="skip">Skip</button>
              <button type="submit" id="nextBtn">${S.step === qs.length - 1 ? 'See my plan' : 'Next →'}</button>
            </div>
          </div>
        </form>
      </div>
    </section>`;

    const form = document.getElementById('qform');
    form.addEventListener('submit', e => { e.preventDefault(); collect(q); next(); });
    // No auto-advance: older users and anyone with a tremor need to see their choice
    // and confirm it with Next, rather than being moved on by a stray tap.
    if (q.type === 'many') {
      // "None" / "not sure" style answers clear the others, and vice versa.
      const exclusive = v => v === 'none' || v === 'unsure';
      form.querySelectorAll('input').forEach(inp => inp.addEventListener('change', () => {
        if (!inp.checked) return;
        form.querySelectorAll('input').forEach(o => {
          if (o !== inp && (exclusive(inp.value) || exclusive(o.value))) o.checked = false;
        });
      }));
    }
  }

  function collect(q) {
    const form = document.getElementById('qform');
    if (!form) return;
    if (q.type === 'one') { const c = form.querySelector('input:checked'); if (c) S.a[q.id] = c.value; }
    else if (q.type === 'many') S.a[q.id] = [...form.querySelectorAll('input:checked')].map(i => i.value);
    else if (q.type === 'region') S.a.region = form.querySelector('select').value || S.a.region;
    else if (q.type === 'text') S.a[q.id] = form.querySelector('input').value.trim();
    // Clear an answer to a follow-up question that no longer applies.
    if (q.id === 'housing' && S.a.housing !== 'inst') delete S.a.inst;
    if (q.id === 'inc' && (has(S.a.inc, 'ssi') || has(S.a.inc, 'ssdi'))) delete S.a.ssa;
    save();
  }

  function next() {
    const qs = visibleQs();
    const q = qs[S.step];
    // Safety comes first: if someone may be in danger, pause and show crisis help.
    if (q && q.id === 'safety' && S.a.safety === 'danger' && !S.crisisSeen) {
      S.crisisSeen = true; S.step++; save(); go('safety'); return;
    }
    if (S.step >= qs.length - 1) { S.finished = true; save(); go('plan'); return; }
    S.step++; save(); renderQ(); focusMain();
  }

  function renderCrisis() {
    const r = region();
    view.innerHTML = `
    <section class="q-shell fade"><div class="narrow">
      <div class="alert" role="alert">
        <h2 data-focus>Get crisis help first</h2>
        <p>If ${H('{n}')} may hurt ${H('{self}')} or someone else, reach out now. Housing and benefits can wait a few hours; safety can’t.</p>
        <div class="bignums">
          <div class="bignum"><b><a href="tel:988">988</a></b><span>Call or text — Suicide &amp; Crisis Lifeline, 24/7. Can send a mobile crisis team in many areas.</span></div>
          <div class="bignum"><b><a href="tel:911">911</a></b><span>Immediate physical danger or medical emergency. Say it’s a mental health crisis and ask for a CIT-trained officer.</span></div>
          ${r.lmha.crisis ? `<div class="bignum"><b><a href="${telHref(r.lmha.crisis)}">${esc(r.lmha.crisis)}</a></b><span>${esc(r.lmha.name)} 24/7 crisis line</span></div>` : ''}
        </div>
        <p><strong>While you wait:</strong> stay with ${H('{n}')} if it’s safe for you, remove firearms, medicines and other dangers if you can, and speak calmly. You don’t need to have the right words.</p>
      </div>
      <div class="nav"><button type="button" class="ghost" data-act="back">← Back</button><div class="right"><button type="button" data-act="resume">Continue to the guide →</button></div></div>
    </div></section>`;
  }

  /* ---------- matching ---------- */
  function evaluate(a) {
    const f = facts(a);
    const out = [];
    for (const r of resources) {
      if (r.only && r.only !== a.region) continue;
      let m = null;
      try { m = r.rule(f, a); } catch (e) { m = null; }
      if (!m) continue;
      out.push({ r, lvl: m.lvl, why: (m.why || []).filter(Boolean) });
    }
    out.sort((x, y) => y.lvl - x.lvl || x.r.p - y.r.p);
    return out;
  }

  function firstSteps(list, a) {
    // Crisis help takes a slot only if someone may be in danger now; otherwise a banner covers it.
    return list.filter(x => x.lvl === 2 && (a.safety === 'danger' || x.r.id !== 'crisis') && x.r.id !== '211' && x.r.id !== 'nami').slice(0, 3);
  }

  function localBlock(r) {
    const g = region();
    if (r.local === 'lmha' || r.local === 'crisis') {
      const l = g.lmha;
      if (g.id === 'other') return `<div class="local"><strong>Find the center for your county</strong>Use the <a href="${DIRECTORY}" target="_blank" rel="noopener">statewide directory</a> or call 2-1-1.</div>`;
      return `<div class="local"><strong>For ${esc(g.name)}: ${esc(l.name)}</strong>${l.crisis ? `24/7 crisis &amp; access line: <a class="ph" href="${telHref(l.crisis)}">${esc(l.crisis)}</a>${l.crisis2 ? ` or <a class="ph" href="${telHref(l.crisis2)}">${esc(l.crisis2)}</a>` : ''} · ` : ''}<a href="${esc(l.url)}" target="_blank" rel="noopener">Website</a></div>`;
    }
    if (r.local === 'aging') {
      const ag = g.aging || AGING;
      return `<div class="local"><strong>${g.aging ? 'For ' + esc(g.name) + ': ' : ''}${esc(ag.name)}</strong>Call <a class="ph" href="${telHref(ag.phone)}">${esc(ag.phone)}</a> · Statewide Area Agency on Aging line: <a class="ph" href="tel:18002529240">1-800-252-9240</a> · <a href="${esc(ag.url)}" target="_blank" rel="noopener">Website</a></div>`;
    }
    if (r.local === 'meals') {
      if (g.id === 'tarrant') return `<div class="local"><strong>For Tarrant County: Meals On Wheels of Tarrant County</strong>Call <a class="ph" href="tel:8173360912">817-336-0912</a>. Serves anyone in Tarrant County who is homebound and can’t prepare meals — based on need, not age or income. · <a href="https://mealsonwheels.org" target="_blank" rel="noopener">Website</a></div>`;
      return `<div class="local"><strong>Find meals near you</strong>Call the Area Agency on Aging at <a class="ph" href="tel:18002529240">1-800-252-9240</a> or 2-1-1.</div>`;
    }
    if (r.local === 'ce') {
      const c = g.ce;
      return `<div class="local"><strong>For ${esc(g.name)}: ${esc(c.name)}</strong>${c.note ? esc(c.note) + ' ' : ''}<a href="${esc(c.url)}" target="_blank" rel="noopener">Website</a></div>`;
    }
    return '';
  }

  function card(x, personal) {
    const r = x.r, a = S.a;
    const done = !!S.done[r.id];
    const fit = personal && x.lvl === 2;
    return `<article class="card ${fit ? 'fit' : ''} ${done ? 'done' : ''}" id="r-${r.id}">
      <div class="badges">${personal ? `<span class="badge ${fit ? 'fit' : 'check'}">${fit ? 'Strong match' : 'Worth checking'}</span>` : ''}${r.only === 'tarrant' ? '<span class="badge local-badge">Tarrant County</span>' : ''}</div>
      <h3>${H(r.title)}</h3>
      ${personal && x.why.length ? `<div class="whyfit"><b>Why this may fit</b><ul>${x.why.map(w => `<li>${H(w)}</li>`).join('')}</ul></div>` : ''}
      <p class="what">${H(r.what)}</p>
      <p class="matters"><strong>Why it matters:</strong> ${H(r.why_matters)}</p>
      ${localBlock(r)}
      <details ${fit ? 'open' : ''}><summary>How to start</summary><ol>${r.how.map(s => `<li>${H(s)}</li>`).join('')}</ol></details>
      <div class="contact">
        ${r.phone ? `<span>Call <a class="ph" href="${telHref(r.phone)}">${esc(r.phone)}</a></span>` : ''}
        ${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.link || 'Website')} ↗</a>` : ''}
        ${(r.extra || []).map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)} ↗</a>`).join('')}
        ${personal ? `<label class="mark"><input type="checkbox" data-done="${r.id}" ${done ? 'checked' : ''}> Done / contacted</label>` : ''}
      </div>
    </article>`;
  }

  function callScript(a) {
    const w = words(a);
    const self = a.who === 'self';
    const g = region();
    const I = self ? 'I' : 'They', am = self ? 'am' : 'are', my = self ? 'my' : 'their';
    const place = { statehosp: 'a state psychiatric hospital', recentstate: 'just out of a state psychiatric hospital', hosp: 'the hospital', jail: 'jail', nursing: 'a nursing facility' }[a.inst] || 'a facility';
    const situ = {
      street: `${I} ${am} homeless and sleeping outside`, shelter: `${I} ${am} staying in a shelter`, couch: `${I} ${am} couch-surfing with no stable place`,
      inst: `${I} ${am} in ${place} and will need somewhere to live`,
      atrisk: `${I} may lose ${my} housing soon`, unaffordable: `${I} can’t afford ${my} current housing`, stable: `${I} ${self ? 'have' : 'have'} housing but need more support`
    }[a.housing] || `${I} need help with housing`;
    const dx = has(a.cond, 'smi') ? 'a serious mental illness' : 'a mental health condition';
    const who = self ? 'I have' : `I’m calling for ${a.who === 'pro' ? 'a client' : 'someone I care about'}${a.name ? ', ' + a.name + ',' : ''} who has`;
    return `“Hi, ${who} ${dx}. ${situ}${g.id !== 'other' ? ' in ' + g.name : ''}.
I’d like to ask about an intake for adult mental health services, and whether you can screen for housing help like Supportive Housing Rental Assistance${['18-24', '25-59', '60-61'].includes(a.age) ? ' and Section 811' : ''}.
What do I need to bring, and what is the next step?”

${['60-61', '62-64', '65+'].includes(a.age) ? `Then call the Aging & Disability Resource Center (1-855-937-2372):
“${self ? 'I’m an older adult with a mental health condition, and I' : 'I’m helping ' + (a.name ? a.name + ', an older adult' : 'an older relative') + ' with a mental health condition. They'} ${(a.adl || []).some(v => v !== 'none') ? 'need help with everyday things at home' : 'need help making ends meet'}. Can we get a full benefits check-up — Medicare savings, SNAP, SSI — and an assessment for help at home?”

` : ''}Tips: write down the name of the person you spoke with, the date, and what they said. If you can’t get through, call back — it’s normal to need several tries.${self ? '' : ' With ' + w.n + '’s permission, ask the center to note that you may call on their behalf (a signed release lets staff talk with you).'}`;
  }

  function summaryChips(a) {
    const g = region();
    const q = id => questions.find(x => x.id === id);
    const lbl = (id, v) => { const o = (q(id).opts || []).find(o => o[0] === v); return o ? T(o[1], a) : ''; };
    const out = [];
    if (a.region) out.push(g.name);
    if (a.housing) out.push(lbl('housing', a.housing).split(' — ')[0].split('(')[0].trim());
    if (a.age) out.push('Age ' + lbl('age', a.age).toLowerCase());
    if (a.inc && a.inc.length) out.push(a.inc.map(v => lbl('inc', v).split(' (')[0]).join(', '));
    return out.slice(0, 5);
  }

  /* The plan: first steps, then everything grouped, then paperwork and a call script. */
  function renderPlan() {
    const a = S.a;
    const list = evaluate(a);
    const first = firstSteps(list, a);
    const byCat = {};
    list.forEach(x => (byCat[x.r.cat] = byCat[x.r.cat] || []).push(x));
    const order = Object.keys(cats).filter(c => byCat[c]);
    const strong = list.filter(x => x.lvl === 2).length;
    const f = facts(a);
    const title = a.who === 'self' ? 'Your plan' : (a.name ? `A plan for ${a.name}` : (a.who === 'pro' ? 'A plan for your client' : 'A plan for your loved one'));

    view.innerHTML = `
    <section class="plan-head band fade">
      <div class="wrap">
        <h1 data-focus>${esc(title)}</h1>
        <p>We found ${list.length} programs that may help, ${strong} of them a strong match. You don’t need to do them all at once — start with the three steps below. Each program makes its own decision, but these are the right doors to knock on.</p>
        <ul class="chips">${summaryChips(a).map(c => `<li>${esc(c)}</li>`).join('')}</ul>
        <div class="plan-actions">
          <button type="button" class="gold" data-act="copy">Copy plan as text</button>
          <button type="button" class="ghost" data-act="print">Print</button>
          ${canSpeak ? '<button type="button" class="ghost" data-act="speakplan">Read first steps aloud</button>' : ''}
          <button type="button" class="ghost" data-act="edit">Change my answers</button>
        </div>
      </div>
    </section>

    ${a.safety === 'danger' ? `<section class="band" style="padding-bottom:0"><div class="wrap alert"><h2>Safety first</h2><p>You told us ${H('{n}')} may not be safe. Call or text <a href="tel:988"><b>988</b></a> now${region().lmha.crisis ? `, or ${esc(region().lmha.name)}’s crisis line at <a href="${telHref(region().lmha.crisis)}"><b>${esc(region().lmha.crisis)}</b></a>` : ''}. Call 911 for immediate danger.</p></div></section>` : a.safety === 'soon' ? `<section class="band" style="padding-bottom:0"><div class="wrap local"><strong>Things are getting harder — save these numbers now.</strong>988 (call or text, 24/7)${region().lmha.crisis ? ` · ${esc(region().lmha.name)} crisis line <a class="ph" href="${telHref(region().lmha.crisis)}">${esc(region().lmha.crisis)}</a>` : ''}. You can call before it becomes an emergency.</div></section>` : ''}

    <section class="band">
      <div class="wrap">
        <h2>Your first three steps</h2>
        <p>Start here. These are the strongest matches that open the most other doors.</p>
        <ol class="first">${first.map(x => `<li><h3>${H(x.r.title)}</h3><p>${H(x.why[0] || x.r.why_matters)}</p><p><strong>Do this:</strong> ${H(x.r.step || x.r.how[0])}</p><a href="#r-${x.r.id}" data-jump="r-${x.r.id}">Details ↓</a></li>`).join('')}</ol>
      </div>
    </section>

    <nav class="secnav" aria-label="Plan sections">${order.map(c => `<a href="#c-${c}" data-jump="c-${c}">${esc(cats[c])} <span>${byCat[c].length}</span></a>`).join('')}<a href="#c-papers" data-jump="c-papers">Papers &amp; call script</a></nav>

    <section class="band" style="padding-top:8px">
      <div class="wrap">
        ${order.map(c => `<div class="cat" id="c-${c}"><h2>${esc(cats[c])} <small>${byCat[c].filter(x => x.lvl === 2).length} strong · ${byCat[c].length} total</small></h2><div class="cards">${byCat[c].map(x => card(x, true)).join('')}</div></div>`).join('')}

        <div class="two" id="c-papers">
          <div class="panel">
            <h2>Papers to gather</h2>
            <p>Almost every program asks for these. Missing papers are the #1 cause of delays, so start collecting now — but don’t wait for them before calling.</p>
            <ul class="checklist">${docs.filter(d => !d[3] || d[3](f)).map(d => `<li><label><input type="checkbox" data-doc="${d[0]}" ${S.docs[d[0]] ? 'checked' : ''}><span>${H(d[1])}${d[2] ? `<small>${H(d[2])}</small>` : ''}</span></label></li>`).join('')}</ul>
          </div>
          <div class="panel">
            <h2>What to say when you call</h2>
            <p>Calling is the hardest part. Here’s a script based on your answers:</p>
            <div class="script">${esc(callScript(a))}</div>
            <p style="margin-top:12px"><button type="button" class="ghost" data-act="copyscript">Copy script</button></p>
          </div>
        </div>

        <div class="panel" style="margin-top:16px">
          <h2>Good to know</h2>
          <ul>
            <li><strong>Apply to several things at once.</strong> Waitlists are long; being on many lists at the same time is normal and smart.</li>
            <li><strong>Keep one phone number and address current</strong> with every program. Missed calls and letters are the top reason people lose their place.</li>
            <li><strong>Be careful with unlicensed boarding homes.</strong> Some take a person’s whole SSI check for poor conditions. Ask to see the city permit or state license, visit in person, and check that medication and meals are handled safely.</li>
            <li><strong>Disability rights apply in housing.</strong> A landlord may need to make a reasonable accommodation — for example, reconsidering a past eviction or record linked to illness.</li>
            ${f.older60 ? `<li><strong>Review Medicare every year.</strong> Between October 15 and December 7, check that {their} doctors and every medicine are still covered — plans change each year. People with Medicaid or Extra Help can switch more often.</li>
            <li><strong>Don’t give away money or property to qualify for Medicaid.</strong> Medicaid long-term care looks back 5 years at gifts and can delay coverage. Ask the free Legal Hotline (1-800-622-2520, option 3) about legal options like ABLE accounts, prepaid funerals or a Qualified Income Trust.</li>
            <li><strong>Ask for accommodations.</strong> Any agency can send large-print letters, speak more slowly, call instead of mailing, or let a family member join the call with permission.</li>`.replace(/\{their\}/g, H('{their}')) : ''}
            <li><strong>Hearing “no” isn’t the end.</strong> Ask why, ask what would change the answer, and ask for the decision in writing so it can be appealed.</li>
          </ul>
        </div>
      </div>
    </section>`;
  }

  function renderBrowse(filter) {
    const cat = filter || renderBrowse.cat || 'all';
    renderBrowse.cat = cat;
    const list = resources.filter(r => cat === 'all' || r.cat === cat).map(r => ({ r, lvl: 1, why: [] }));
    const tmp = S.a; // browse uses neutral wording
    const neutral = { who: 'loved' };
    S.a = neutral;
    const html = `
    <section class="band fade">
      <div class="wrap">
        <h1 data-focus>All Texas resources</h1>
        <p>Every program in this guide. For a plan matched to your situation, <button type="button" class="link" data-act="start" style="padding:0">answer the questions</button> instead.</p>
        <div class="filters" role="group" aria-label="Filter by topic">
          <button type="button" class="${cat === 'all' ? '' : 'ghost'}" data-cat="all" aria-pressed="${cat === 'all'}">All (${resources.length})</button>
          ${Object.keys(cats).map(c => `<button type="button" class="${cat === c ? '' : 'ghost'}" data-cat="${c}" aria-pressed="${cat === c}">${esc(cats[c])}</button>`).join('')}
        </div>
        <div class="cards" style="margin-top:20px">${list.map(x => card(x, false)).join('')}</div>
      </div>
    </section>`;
    view.innerHTML = html;
    S.a = tmp;
  }

  /* ---------- plain-text plan for copying / texting to family ---------- */
  function planText() {
    const a = S.a;
    const list = evaluate(a);
    const g = region();
    const lines = [];
    lines.push((a.who === 'self' ? 'MY PLAN' : 'PLAN' + (a.name ? ' FOR ' + a.name.toUpperCase() : '')) + ' — Steady Ground Texas');
    lines.push('Crisis: call or text 988 · Emergency: 911' + (g.lmha.crisis ? ` · ${g.lmha.name}: ${g.lmha.crisis}` : ''));
    lines.push('');
    lines.push('FIRST STEPS');
    firstSteps(list, a).forEach((x, i) => lines.push(`${i + 1}. ${T(x.r.title, a)} — ${T(x.r.step || x.r.how[0], a)}`));
    Object.keys(cats).forEach(c => {
      const items = list.filter(x => x.r.cat === c);
      if (!items.length) return;
      lines.push('', cats[c].toUpperCase());
      items.forEach(x => {
        lines.push(`${S.done[x.r.id] ? '[x]' : '[ ]'} ${T(x.r.title, a)}${x.lvl === 2 ? ' (strong match)' : ''}`);
        if (x.why[0]) lines.push('    Why: ' + T(x.why[0], a));
        if (x.r.phone) lines.push('    Phone: ' + x.r.phone);
        if (x.r.url) lines.push('    ' + x.r.url);
      });
    });
    lines.push('', 'General information only; programs decide eligibility. Reviewed Dec 2026.');
    return lines.join('\n');
  }

  async function copy(text, okMsg) {
    try { await navigator.clipboard.writeText(text); toast(okMsg); }
    catch (e) {
      // Fallback for browsers or frames that block the clipboard API.
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e2) {}
      ta.remove();
      toast(ok ? okMsg : 'Couldn’t copy automatically — select the text and copy it.');
    }
  }

  /* ---------- events (one delegated listener) ---------- */
  let clearArmed = false;
  document.addEventListener('click', e => {
    const jump = e.target.closest('[data-jump]');
    if (jump) {
      e.preventDefault();
      const el = document.getElementById(jump.dataset.jump);
      if (el) { el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
      return;
    }
    const catBtn = e.target.closest('[data-cat]');
    if (catBtn) { renderBrowse(catBtn.dataset.cat); return; }
    const done = e.target.closest('[data-done]');
    if (done) { S.done[done.dataset.done] = done.checked; save(); done.closest('.card').classList.toggle('done', done.checked); return; }
    const doc = e.target.closest('[data-doc]');
    if (doc) { S.docs[doc.dataset.doc] = doc.checked; save(); return; }

    const ts = e.target.closest('[data-ts]');
    if (ts) { setTextSize(+ts.dataset.ts); return; }
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act !== 'clear' && clearArmed) { clearArmed = false; }
    switch (act) {
      case 'home': e.preventDefault(); go('home'); break;
      case 'start': S.finished ? go('plan') : go('questions'); break;
      case 'restart': S = { a: {}, step: 0, done: {}, docs: {}, finished: false }; save(); go('questions'); break;
      case 'browse': go('browse'); break;
      case 'back':
        if (location.hash === '#safety') { S.step = Math.max(0, S.step - 1); S.crisisSeen = false; save(); go('questions'); }
        else { S.step = Math.max(0, S.step - 1); save(); renderQ(); focusMain(); }
        break;
      case 'skip': {
        const q = visibleQs()[S.step];
        if (q && q.id === 'safety') { toast('Please answer this one — it helps keep everyone safe.'); break; }
        next(); break;
      }
      case 'resume': go('questions'); break;
      case 'speak': {
        const legend = document.querySelector('legend');
        const opts = [...document.querySelectorAll('.opt span')].map(x => x.textContent);
        speak((legend ? legend.textContent + '. ' : '') + (opts.length ? 'Choices: ' + opts.join('. ') + '.' : ''));
        break;
      }
      case 'speakplan': {
        const steps = [...document.querySelectorAll('.first li')].map((li, i) => `Step ${i + 1}. ${li.querySelector('h3').textContent}. ${li.querySelectorAll('p')[1]?.textContent || ''}`);
        speak(steps.join(' '));
        break;
      }
      case 'edit': S.step = 0; S.finished = false; save(); go('questions'); break;
      case 'copy': copy(planText(), 'Plan copied — paste it into a text, email or note.'); break;
      case 'copyscript': copy(callScript(S.a), 'Script copied.'); break;
      case 'print':
        try { window.print(); } catch (err) { toast('Use your browser’s Print or Share menu.'); }
        break;
      case 'clear':
        // Two taps instead of a confirm() popup, which some browsers and embedded viewers block.
        if (!clearArmed) {
          clearArmed = true; btn.textContent = 'Tap again to erase everything';
          setTimeout(() => { clearArmed = false; btn.textContent = 'Clear my answers'; }, 4000);
        } else {
          clearArmed = false; btn.textContent = 'Clear my answers';
          S = { a: {}, step: 0, done: {}, docs: {}, finished: false };
          try { localStorage.removeItem(KEY); } catch (err) {}
          toast('All answers erased from this device.');
          go('home');
        }
        break;
    }
  });

  window.addEventListener('hashchange', render);
  render();
}
