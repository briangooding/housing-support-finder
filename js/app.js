/* Housing Support Finder: app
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

  // Light is the default; dark is a preference like text size, so "Clear my answers" leaves it alone too.
  const THEME_KEY = 'sg-tx-theme';
  function setTheme(dark) {
    const root = document.documentElement;
    if (dark) root.setAttribute('data-theme', 'dark'); else root.removeAttribute('data-theme');
    const label = document.querySelector('#themeBtn .theme-label');
    if (label) label.textContent = dark ? 'Light mode' : 'Dark mode';
    try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch (e) {}
  }
  setTheme(document.documentElement.dataset.theme === 'dark');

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

  /* Home: say plainly what this is, show what's in the folder, offer a phone number. */
  function renderHome() {
    const resume = S.step > 0 && !S.finished;
    view.innerHTML = `
    <section class="pad intro">
      <div>
        <h1 data-focus>Housing and benefits help for an older adult living with mental illness</h1>
        <p class="lede">For families and friends in Tarrant County and the rest of Texas. Answer about 20 short questions and you’ll get a list of the programs that fit, why each one fits, who to call and what to say.</p>
        <p>It takes about five minutes. You can skip any question or answer “not sure.” If the text is hard to read, use A+ at the top of the page.</p>
        <div class="actions">
          <button type="button" data-act="start">${resume ? 'Continue the questions' : (S.finished ? 'Open my plan' : 'Start the questions')}</button>
          ${resume || S.finished ? '<button type="button" class="link" data-act="restart">Start over with new answers</button>' : '<button type="button" class="link" data-act="browse">Or look through every program</button>'}
        </div>
        <div class="phonebox">
          <p>Would you rather talk it through with someone? The Aging &amp; Disability Resource Center helps for free, over the phone, and can fill out applications with you.</p>
          <p class="big"><a class="ph" href="tel:18559372372">1-855-937-2372</a></p>
          <p class="fine">For other local help, dial 2-1-1.</p>
        </div>
      </div>
      <div>
        <h2>What your plan covers</h2>
        <ul class="folder-preview">
          <li data-cat="housing">Places to live: senior apartments, vouchers, supportive housing, assisted living</li>
          <li data-cat="care">Mental health care, Medicare and Medicaid, memory concerns</li>
          <li data-cat="money">Income: Social Security, SSI, Medicare savings, VA benefits</li>
          <li data-cat="daily">Bills, food, meals at home, phones and rides</li>
          <li data-cat="legal">Powers of attorney, scams, free legal advice</li>
          <li data-cat="family">Support for you as the caregiver</li>
        </ul>
        <p class="fine" style="margin-top:14px">Your answers stay on this device. There’s no account and nothing is sent anywhere.</p>
      </div>
    </section>`;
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
      body = `<p class="instr">${multi ? 'Check all that apply.' : 'Choose one.'}</p>` +
        `<div class="opts">${q.opts.map(([v, label], i) => {
          const checked = multi ? has(val, v) : val === v;
          return `<label class="opt"><input type="${multi ? 'checkbox' : 'radio'}" name="${q.id}" value="${v}" ${checked ? 'checked' : ''}><span>${H(label)}</span></label>`;
        }).join('')}</div>`;
    } else if (q.type === 'region') {
      const cur = val || 'tarrant'; // most people using this guide are in Tarrant County
      const groups = [...new Set(regions.map(r => r.group))];
      body = `<label for="regionSel" class="hint">Choose the closest area:</label>
        <select id="regionSel" name="region">${groups.map(g => `<optgroup label="${esc(g)}">${regions.filter(r => r.group === g).map(r => `<option value="${r.id}" ${cur === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</optgroup>`).join('')}</select>
        <p class="hint" style="margin-top:10px">Not on the list or not sure? Choose “Somewhere else” and we’ll give you the statewide lookup by county.</p>`;
    } else if (q.type === 'text') {
      body = `<label for="txt" class="hint">This is optional.</label><input id="txt" type="text" autocomplete="off" maxlength="40" placeholder="${esc(q.placeholder || '')}" value="${esc(val || '')}">`;
    }
    view.innerHTML = `
    <section class="pad">
      <div class="form">
        <div class="progress"><span aria-live="polite">Question ${S.step + 1} of ${qs.length}</span><span>${esc(q.section === 'Start' ? 'Getting started' : q.section)}</span></div>
        <div class="bar" aria-hidden="true"><span style="width:${Math.round((S.step + 1) / qs.length * 100)}%"></span></div>
        <form id="qform" novalidate>
          <fieldset>
            <legend data-focus>${H(q.q)}</legend>
            ${q.hint ? `<p class="hint">${H(q.hint)}</p>` : ''}
            <details class="why"><summary>Why does this matter?</summary><p>${H(q.why)}</p></details>
            ${body}
          </fieldset>
          <div class="nav">
            ${S.step > 0 ? '<button type="button" class="ghost" data-act="back">Back</button>' : '<button type="button" class="ghost" data-act="home">Back to start</button>'}
            <div class="right">
              ${canSpeak ? '<button type="button" class="link" data-act="speak">Read aloud</button>' : ''}
              <button type="button" class="link" data-act="skip">Skip this question</button>
              <button type="submit" id="nextBtn">${S.step === qs.length - 1 ? 'See my plan' : 'Next'}</button>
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
    <section class="pad"><div class="form">
      <div class="alert" role="alert">
        <h2 data-focus>Get crisis help first</h2>
        <p>If ${H('{n}')} might hurt ${H('{self}')} or someone else, call now. Housing and benefits can wait a few hours.</p>
        <div class="bignums">
          <div class="bignum"><b><a href="tel:988">988</a></b><span>Call or text the Suicide &amp; Crisis Lifeline, any time. In many areas they can send a mobile crisis team.</span></div>
          <div class="bignum"><b><a href="tel:911">911</a></b><span>For immediate danger or a medical emergency. Say it’s a mental health crisis and ask for a CIT-trained officer.</span></div>
          ${r.lmha.crisis ? `<div class="bignum"><b><a href="${telHref(r.lmha.crisis)}">${esc(r.lmha.crisis)}</a></b><span>${esc(r.lmha.name)}, crisis line, 24 hours</span></div>` : ''}
        </div>
        <p>While you wait, stay with ${H('{n}')} if it’s safe for you. Move firearms, medicines and other dangers out of reach if you can, and speak calmly. You don’t need the perfect words.</p>
      </div>
      <div class="nav"><button type="button" class="ghost" data-act="back">Back</button><div class="right"><button type="button" data-act="resume">Continue the questions</button></div></div>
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
    const site = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t || 'Website')}</a>`;
    if (r.local === 'lmha' || r.local === 'crisis') {
      const l = g.lmha;
      if (g.id === 'other') return `<div class="local"><strong>Find the center for your county</strong><p>Use the ${site(DIRECTORY, 'statewide directory')}, or call 2-1-1.</p></div>`;
      return `<div class="local"><strong>${esc(l.name)}</strong><p>${l.crisis ? `Crisis and intake line, 24 hours: <a class="ph" href="${telHref(l.crisis)}">${esc(l.crisis)}</a>${l.crisis2 ? ` or <a class="ph" href="${telHref(l.crisis2)}">${esc(l.crisis2)}</a>` : ''}.<br>` : ''}${site(l.url)}</p></div>`;
    }
    if (r.local === 'aging') {
      const ag = g.aging || AGING;
      return `<div class="local"><strong>${esc(ag.name)}</strong><p>Call <a class="ph" href="${telHref(ag.phone)}">${esc(ag.phone)}</a>. The statewide Area Agency on Aging line is <a class="ph" href="tel:18002529240">1-800-252-9240</a>.<br>${site(ag.url)}</p></div>`;
    }
    if (r.local === 'meals') {
      if (g.id === 'tarrant') return `<div class="local"><strong>Meals On Wheels of Tarrant County</strong><p>Call <a class="ph" href="tel:8173360912">817-336-0912</a>. They serve anyone in the county who is homebound and can’t cook, based on need rather than age or income.<br>${site('https://mealsonwheels.org')}</p></div>`;
      return `<div class="local"><strong>Find meals near you</strong><p>Call the Area Agency on Aging at <a class="ph" href="tel:18002529240">1-800-252-9240</a>, or 2-1-1.</p></div>`;
    }
    if (r.local === 'ce') {
      const c = g.ce;
      return `<div class="local"><strong>${esc(c.name)}</strong><p>${c.note ? esc(c.note) + '<br>' : ''}${site(c.url)}</p></div>`;
    }
    return '';
  }

  // One program, written like an entry in a printed resource guide.
  function entry(x, personal) {
    const r = x.r;
    const done = !!S.done[r.id];
    const fit = personal && x.lvl === 2;
    return `<article class="entry ${done ? 'done' : ''}" id="r-${r.id}">
      ${r.only === 'tarrant' ? '<p class="where">Tarrant County</p>' : ''}
      <h3>${fit ? `<mark>${H(r.title)}</mark>` : H(r.title)}</h3>
      ${personal && x.why.length ? `<ul class="basedon">${x.why.map(w => `<li>${H(w)}</li>`).join('')}</ul>` : ''}
      <p class="what">${H(r.what)}</p>
      <p class="matters">${H(r.why_matters)}</p>
      ${localBlock(r)}
      <details ${fit ? 'open' : ''}><summary>How to get started</summary><ol>${r.how.map(s => `<li>${H(s)}</li>`).join('')}</ol></details>
      <div class="contact">
        ${r.phone ? `<span class="tel">Call <a class="ph" href="${telHref(r.phone)}">${esc(r.phone)}</a></span>` : ''}
        ${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.link || 'Website')}</a>` : ''}
        ${(r.extra || []).map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join('')}
        ${personal ? `<label class="mark"><input type="checkbox" data-done="${r.id}" ${done ? 'checked' : ''}> I’ve done this</label>` : ''}
      </div>
    </article>`;
  }

  function callScript(a) {
    const w = words(a);
    const self = a.who === 'self';
    const g = region();
    const I = self ? 'I' : 'They', am = self ? 'am' : 'are', my = self ? 'my' : 'their';
    const place = { statehosp: 'a state psychiatric hospital', recentstate: 'just out of a state psychiatric hospital', hosp: 'the hospital', jail: 'jail', nursing: 'a nursing home', alf: 'assisted living' }[a.inst] || 'a facility';
    const situ = {
      street: `${I} ${am} homeless and sleeping outside`, shelter: `${I} ${am} staying in a shelter`, couch: `${I} ${am} staying with friends and family with no place of ${my} own`,
      inst: `${I} ${am} in ${place} and will need somewhere to live`,
      atrisk: `${I} may lose ${my} housing soon`, unaffordable: `${I} can’t afford ${my} current housing`, stable: `${I} have housing but need more support`
    }[a.housing] || `${I} need help with housing`;
    const dx = has(a.cond, 'smi') ? 'a serious mental illness' : 'a mental health condition';
    const who = self ? 'I have' : `I’m calling for ${a.who === 'pro' ? 'a client' : 'someone in my family'}${a.name ? ', ' + a.name + ',' : ''} who has`;
    const older = ['60-61', '62-64', '65+'].includes(a.age);
    return `“Hi, ${who} ${dx}. ${situ}${g.id !== 'other' ? ', in ' + g.name.split(' / ').pop() : ''}.
I’d like to set up an intake for adult mental health services. Can you also check whether we qualify for housing help, like Supportive Housing Rental Assistance${['18-24', '25-59', '60-61'].includes(a.age) ? ' or Section 811' : ''}?
What should I bring, and what happens next?”
${older ? `
Then call the Aging & Disability Resource Center at 1-855-937-2372:
“${self ? 'I’m an older adult with a mental health condition, and I' : 'I’m helping ' + (a.name ? a.name + ', an older adult' : 'an older relative') + ' with a mental health condition. They'} ${(a.adl || []).some(v => v !== 'none') ? 'need help with everyday things at home' : 'are having trouble making ends meet'}. Could someone check every benefit we might get, like Medicare savings, SNAP and SSI, and see about help at home?”
` : ''}
Write down who you spoke with, the date and what they told you. If nobody answers, call again; it often takes a few tries.${self ? '' : ` If ${w.n} agrees, ask the center for a signed release so staff can talk with you directly.`}`;
  }

  function basisLine(a) {
    const g = region();
    const q = id => questions.find(x => x.id === id);
    const lbl = (id, v) => { const o = (q(id).opts || []).find(o => o[0] === v); return o ? T(o[1], a) : ''; };
    const out = [];
    if (a.age) out.push('age ' + lbl('age', a.age).toLowerCase());
    if (a.region) out.push(g.name.split(' / ').pop());
    if (a.housing) out.push(lbl('housing', a.housing).split(' (')[0].toLowerCase());
    return out.length ? 'Based on your answers: ' + out.join('; ') + '.' : '';
  }

  /* The plan: three calls to make first, then the folder, tab by tab. */
  function renderPlan() {
    const a = S.a;
    const list = evaluate(a);
    const first = firstSteps(list, a);
    const byCat = {};
    list.forEach(x => (byCat[x.r.cat] = byCat[x.r.cat] || []).push(x));
    const order = Object.keys(cats).filter(c => byCat[c]);
    const f = facts(a);
    const g = region();
    const title = a.who === 'self' ? 'Your plan' : (a.name ? `${a.name}’s plan` : (a.who === 'pro' ? 'Your client’s plan' : 'Your family member’s plan'));
    const tips = [
      ['Apply to several programs at once.', 'Waitlists are long. Being on many lists at the same time is normal.'],
      ['Keep one phone number and address up to date with every program.', 'Missed calls and letters are the most common reason people lose their place.'],
      ['Be careful with unlicensed boarding homes.', 'Some take a person’s whole check and give poor care. Ask for the license or city permit, visit in person, and ask who handles medicine and meals.'],
      ['Disability rights apply to housing.', 'A landlord may have to reconsider a past eviction or record linked to illness. This is called a reasonable accommodation.']
    ];
    if (f.older60) tips.push(
      ['Review Medicare every fall.', T('Between October 15 and December 7, check that {their} doctors and every medicine are still covered. Plans change each year. People with Medicaid or Extra Help can switch more often.', a)],
      ['Don’t give away money or property to qualify for Medicaid.', 'Medicaid long-term care looks back five years at gifts, which can delay coverage. The free Legal Hotline (1-800-622-2520, option 3) can explain legal options.'],
      ['Ask for accommodations.', 'Agencies can send large-print letters, speak more slowly, phone instead of mailing, or let a family member join the call.']
    );
    tips.push(['A “no” can often be changed.', 'Ask why, ask what would change the answer, and ask for the decision in writing so it can be appealed.']);

    view.innerHTML = `
    <section class="pad plan-head">
      <h1 data-focus>${esc(title)}</h1>
      <p class="basis">${esc(basisLine(a))}</p>
      <p>${list.length} programs could help. Start with the three calls below. The rest are sorted by topic.</p>
      <div class="actions plan-actions">
        <button type="button" data-act="print">Print</button>
        <button type="button" class="ghost" data-act="copy">Copy as text</button>
        ${canSpeak ? '<button type="button" class="ghost" data-act="speakplan">Read the first three aloud</button>' : ''}
        <button type="button" class="link" data-act="edit">Change my answers</button>
      </div>
    </section>

    <div class="plan-grid">
      <aside class="rail">
        <nav aria-label="Sections of the plan">
          <a href="#c-first" data-jump="c-first" style="--tab:var(--ink)">Start here</a>
          ${order.map(c => `<a href="#c-${c}" data-jump="c-${c}" data-cat="${c}">${esc(cats[c])} <span>${byCat[c].length}</span></a>`).join('')}
          <a href="#c-papers" data-jump="c-papers" data-cat="papers">Papers and phone script</a>
        </nav>
      </aside>

      <div class="content">
        ${a.safety === 'danger' ? `<div class="safety"><h2>Safety comes first</h2><p>You said ${H('{n}')} may not be safe. Call or text <a class="ph" href="tel:988">988</a> now${g.lmha.crisis ? `, or ${esc(g.lmha.name)} at <a class="ph" href="${telHref(g.lmha.crisis)}">${esc(g.lmha.crisis)}</a>` : ''}. Call 911 if anyone is in immediate danger.</p></div>`
          : a.safety === 'soon' ? `<div class="heads-up"><p>Things are getting harder, so keep these numbers handy: 988 (call or text, any time)${g.lmha.crisis ? ` and ${esc(g.lmha.name)} at <a class="ph" href="${telHref(g.lmha.crisis)}">${esc(g.lmha.crisis)}</a>` : ''}. You can call before it becomes an emergency.</p></div>` : ''}

        <section id="c-first">
          <h2>Start with these three calls</h2>
          <ol class="calls">${first.map(x => `<li><div><h3>${H(x.r.title)}</h3><p>${H(x.r.step || x.r.how[0])}</p><p class="fine">${H(x.why[0] || x.r.why_matters)} <a href="#r-${x.r.id}" data-jump="r-${x.r.id}">More about this</a></p></div></li>`).join('')}</ol>
        </section>

        <p class="legend-note" style="margin-top:36px"><mark>Highlighted</mark> programs are the strongest matches for ${H('{n}')}. The others are worth a look.</p>
        ${order.map(c => `<section class="section" id="c-${c}" data-cat="${c}">
          <h2 class="divider"><span>${esc(cats[c])}</span><small>${byCat[c].length} program${byCat[c].length === 1 ? '' : 's'}</small></h2>
          ${byCat[c].map(x => entry(x, true)).join('')}
        </section>`).join('')}

        <section class="section" id="c-papers" data-cat="papers">
          <h2 class="divider"><span>Papers and phone script</span></h2>
          <h3 style="margin-top:20px">Papers to gather</h3>
          <p>Most programs ask for these. Missing papers cause more delays than anything else, so start collecting now, but don’t wait for them before you call.</p>
          <ul class="checklist">${docs.filter(d => !d[3] || d[3](f)).map(d => `<li><label><input type="checkbox" data-doc="${d[0]}" ${S.docs[d[0]] ? 'checked' : ''}><span>${H(d[1])}${d[2] ? `<small>${H(d[2])}</small>` : ''}</span></label></li>`).join('')}</ul>

          <h3 style="margin-top:32px">What to say when you call</h3>
          <p>Calling is often the hardest part. This script uses your answers:</p>
          <div class="script">${esc(callScript(a))}</div>
          <p style="margin-top:14px"><button type="button" class="ghost" data-act="copyscript">Copy the script</button></p>

          <h3 style="margin-top:32px">Good to know</h3>
          <ul class="tips">${tips.map(([b, t]) => `<li><strong>${esc(b)}</strong> ${esc(t)}</li>`).join('')}</ul>
        </section>
      </div>
    </div>`;
  }

  function renderBrowse(filter) {
    const cat = filter || renderBrowse.cat || 'all';
    renderBrowse.cat = cat;
    const list = resources.filter(r => cat === 'all' || r.cat === cat).map(r => ({ r, lvl: 1, why: [] }));
    const tmp = S.a; // browse uses neutral wording
    S.a = { who: 'loved' };
    view.innerHTML = `
    <section class="pad">
      <h1 data-focus>Every program in this guide</h1>
      <p>For a list that fits your situation, <button type="button" class="link" data-act="start" style="padding:0;min-height:0">answer the questions</button> instead.</p>
      <div class="filters" role="group" aria-label="Show one topic">
        <button type="button" data-cat-btn="all" aria-pressed="${cat === 'all'}">All ${resources.length}</button>
        ${Object.keys(cats).map(c => `<button type="button" data-cat-btn="${c}" data-cat="${c}" aria-pressed="${cat === c}">${esc(cats[c])}</button>`).join('')}
      </div>
      <div ${cat !== 'all' ? `data-cat="${cat}"` : ''}>${list.map(x => `<div data-cat="${x.r.cat}">${entry(x, false)}</div>`).join('')}</div>
    </section>`;
    S.a = tmp;
  }

  /* ---------- plain-text plan for copying / texting to family ---------- */
  function planText() {
    const a = S.a;
    const list = evaluate(a);
    const g = region();
    const lines = [];
    lines.push((a.who === 'self' ? 'MY PLAN' : 'PLAN' + (a.name ? ' FOR ' + a.name.toUpperCase() : '')) + ' (Housing Support Finder)');
    lines.push('Crisis: call or text 988. Emergency: 911.' + (g.lmha.crisis ? ` ${g.lmha.name}: ${g.lmha.crisis}.` : ''));
    lines.push('');
    lines.push('FIRST STEPS');
    firstSteps(list, a).forEach((x, i) => lines.push(`${i + 1}. ${T(x.r.title, a)}: ${T(x.r.step || x.r.how[0], a)}`));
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
      toast(ok ? okMsg : 'Couldn’t copy automatically. Select the text and copy it yourself.');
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
    const catBtn = e.target.closest('[data-cat-btn]');
    if (catBtn) { renderBrowse(catBtn.dataset.catBtn); return; }
    const done = e.target.closest('[data-done]');
    if (done) { S.done[done.dataset.done] = done.checked; save(); done.closest('.entry').classList.toggle('done', done.checked); return; }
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
      case 'theme': setTheme(document.documentElement.dataset.theme !== 'dark'); break;
      case 'back':
        if (location.hash === '#safety') { S.step = Math.max(0, S.step - 1); S.crisisSeen = false; save(); go('questions'); }
        else { S.step = Math.max(0, S.step - 1); save(); renderQ(); focusMain(); }
        break;
      case 'skip': {
        const q = visibleQs()[S.step];
        if (q && q.id === 'safety') { toast('Please answer this one. It helps keep everyone safe.'); break; }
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
        const steps = [...document.querySelectorAll('.calls li')].map((li, i) => `Call ${i + 1}. ${li.querySelector('h3').textContent}. ${li.querySelector('p')?.textContent || ''}`);
        speak(steps.join(' '));
        break;
      }
      case 'edit': S.step = 0; S.finished = false; save(); go('questions'); break;
      case 'copy': copy(planText(), 'Plan copied. Paste it into a text, email or note.'); break;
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
