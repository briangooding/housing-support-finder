/* Steady Ground Texas — data
   Everything the guide knows lives here: the questions, the regions and every
   resource with the rule that decides when it is shown.
   To update a phone number or link, edit it here; app.js never hard-codes them.
   Reviewed: December 2026. */

window.SG = (function () {
  'use strict';

  /* ---------- Small helpers used by the rules below ---------- */
  const has = (list, v) => Array.isArray(list) && list.includes(v);
  const any = (list, vs) => vs.some(v => has(list, v));

  // Derived facts. Each rule asks plain questions like "is this person homeless?"
  // so the eligibility logic below reads close to how a caseworker would say it.
  function facts(a) {
    const inc = a.inc || [];
    const benefits = any(inc, ['ssi', 'ssdi']);
    const f = {
      homeless: ['street', 'shelter', 'couch'].includes(a.housing),
      literallyHomeless: ['street', 'shelter'].includes(a.housing),
      atRisk: a.housing === 'atrisk' || has(a.press, 'rent'),
      inInst: a.housing === 'inst',
      adult: a.age && a.age !== 'u18',
      age1861: a.age === '18-24' || a.age === '25-61',
      older: a.age === '62+',
      youngAdult: a.age === '18-24',
      smi: has(a.cond, 'smi'),
      smiMaybe: has(a.cond, 'smi') || has(a.cond, 'unsure') || !(a.cond && a.cond.length),
      sud: has(a.cond, 'sud'),
      idd: has(a.cond, 'idd'),
      phys: has(a.cond, 'phys'),
      hiv: has(a.cond, 'hiv'),
      vet: a.vet === 'yes',
      vetMaybe: a.vet === 'yes' || a.vet === 'unsure',
      ssi: has(inc, 'ssi'),
      ssdi: has(inc, 'ssdi'),
      benefits,
      noIncome: has(inc, 'none') || a.amt === 'lt1' && !benefits && !has(inc, 'work'),
      working: has(inc, 'work') || a.work === 'struggle',
      veryLow: a.amt === 'lt1' || has(inc, 'none') || (has(inc, 'ssi') && a.amt !== 'gt3' && a.amt !== '2to3'),
      low: ['lt1', '1to2'].includes(a.amt) || has(inc, 'none') || has(inc, 'ssi') || a.amt === 'unk' || !a.amt,
      modest: a.amt !== 'gt3',
      medicaid: has(a.ins, 'medicaid'),
      medicare: has(a.ins, 'medicare'),
      uninsured: has(a.ins, 'none'),
      insUnsure: has(a.ins, 'unsure') || !(a.ins && a.ins.length),
      lmha: a.lmha === 'yes',
      hosp: has(a.hist, 'hosp'),
      longhosp: has(a.hist, 'longhosp'),
      er: has(a.hist, 'er'),
      jail: has(a.hist, 'jail') || a.inst === 'jail',
      foster: has(a.hist, 'foster'),
      stateHosp: a.inst === 'statehosp' || a.inst === 'recentstate',
      nursing: a.inst === 'nursing',
      canWork: ['support', 'later', 'struggle', 'lost'].includes(a.work),
      unable: a.work === 'unable',
      lostJob: a.work === 'lost',
      kids: a.kids === 'yes',
      denied: a.ssa === 'denied',
      pending: a.ssa === 'pending',
      neverApplied: a.ssa === 'never' || (!benefits && !a.ssa),
      p: k => has(a.press, k)
    };
    return f;
  }

  /* ---------- Regions ----------
     lmha = Local Mental Health Authority (the public "front door" for adult
     mental health care, case management and most mental-health housing programs).
     ce   = the local homeless response system / coordinated entry.
     Crisis numbers are each authority's 24/7 line. */
  const DIRECTORY = 'https://resources.hhs.texas.gov/directories/lmha';
  const THN = { name: 'Texas Homeless Network (Balance of State)', url: 'https://www.thn.org', note: 'Covers most counties outside the big cities. Ask 2-1-1 for the coordinated entry point in your county.' };

  const regions = [
    { id: 'austin', name: 'Austin / Travis County', lmha: { name: 'Integral Care', url: 'https://integralcare.org', crisis: '512-472-4357' }, ce: { name: 'ECHO — Ending Community Homelessness Coalition', url: 'https://www.austinecho.org' } },
    { id: 'williamson', name: 'Williamson, Burnet & nearby counties', lmha: { name: 'Bluebonnet Trails Community Services', url: 'https://bbtrails.org', crisis: '1-800-841-1255' }, ce: THN },
    { id: 'houston', name: 'Houston / Harris County', lmha: { name: 'The Harris Center for Mental Health and IDD', url: 'https://www.theharriscenter.org', crisis: '713-970-7000' }, ce: { name: 'Coalition for the Homeless of Houston/Harris County', url: 'https://www.homelesshouston.org' } },
    { id: 'fortbend', name: 'Fort Bend & nearby counties', lmha: { name: 'Texana Center', url: 'https://www.texanacenter.com', crisis: '1-800-633-5686' }, ce: { name: 'Coalition for the Homeless (serves Fort Bend too)', url: 'https://www.homelesshouston.org' } },
    { id: 'montgomery', name: 'Montgomery, Walker & Liberty counties', lmha: { name: 'Tri-County Behavioral Healthcare', url: 'https://www.tcbhc.org', crisis: '1-800-659-6994' }, ce: { name: 'Coalition for the Homeless (serves Montgomery too)', url: 'https://www.homelesshouston.org' } },
    { id: 'galveston', name: 'Galveston & Brazoria counties', lmha: { name: 'The Gulf Coast Center', url: 'https://www.gulfcoastcenter.org', crisis: '1-866-729-3848' }, ce: THN },
    { id: 'dallas', name: 'Dallas County & nearby', lmha: { name: 'North Texas Behavioral Health Authority (NTBHA)', url: 'https://www.ntbha.org', crisis: '1-866-260-8000' }, ce: { name: 'Housing Forward', url: 'https://housingforwardntx.org' } },
    { id: 'collin', name: 'Collin County', lmha: { name: 'LifePath Systems', url: 'https://www.lifepathsystems.org', crisis: '1-877-422-5939' }, ce: { name: 'Housing Forward', url: 'https://housingforwardntx.org' } },
    { id: 'denton', name: 'Denton County', lmha: { name: 'Denton County MHMR', url: 'https://www.dentonmhmr.org', crisis: '1-800-762-0157' }, ce: THN },
    { id: 'tarrant', name: 'Fort Worth / Tarrant County', lmha: { name: 'My Health My Resources (MHMR) of Tarrant County', url: 'https://www.mhmrtc.org', crisis: '817-335-3022' }, ce: { name: 'Tarrant County Homeless Coalition', url: 'https://ahomewithhope.org' } },
    { id: 'sanantonio', name: 'San Antonio / Bexar County', lmha: { name: 'The Center for Health Care Services', url: 'https://chcsbc.org', crisis: '210-223-7233' }, ce: { name: 'SARAH — South Alamo Regional Alliance for the Homeless', url: 'https://www.sarahomeless.org' } },
    { id: 'elpaso', name: 'El Paso', lmha: { name: 'Emergence Health Network', url: 'https://ehn.org', crisis: '915-779-1800' }, ce: { name: 'Ask 2-1-1 for El Paso coordinated entry', url: 'https://www.211texas.org' } },
    { id: 'rgv', name: 'Rio Grande Valley (Hidalgo, Cameron, Willacy)', lmha: { name: 'Tropical Texas Behavioral Health', url: 'https://www.ttbh.org', crisis: '1-877-289-7199' }, ce: THN },
    { id: 'waco', name: 'Waco & Heart of Texas region', lmha: { name: 'Heart of Texas Behavioral Health Network', url: 'https://www.hotbhn.org', crisis: '1-866-752-3451' }, ce: THN },
    { id: 'brazos', name: 'Bryan / College Station & Brazos Valley', lmha: { name: 'MHMR Authority of Brazos Valley', url: 'https://www.mhmrabv.org', crisis: '1-888-522-8262' }, ce: THN },
    { id: 'beaumont', name: 'Beaumont & Southeast Texas', lmha: { name: 'Spindletop Center', url: 'https://www.spindletopcenter.org', crisis: '1-800-937-8097' }, ce: THN },
    { id: 'lubbock', name: 'Lubbock & South Plains', lmha: { name: 'StarCare Specialty Health System', url: 'https://www.starcarelubbock.org', crisis: '806-740-1421' }, ce: THN },
    { id: 'amarillo', name: 'Amarillo & the Panhandle', lmha: { name: 'Texas Panhandle Centers', url: 'https://www.texaspanhandlecenters.org', crisis: '1-800-692-4039' }, ce: THN },
    { id: 'other', name: 'Somewhere else in Texas / not sure', lmha: { name: 'Find the authority for your county', url: DIRECTORY, crisis: '' }, ce: THN }
  ];

  /* ---------- Questions ----------
     Each question says why it is asked, because people share more honestly
     (and worry less) when they know what an answer is used for.
     `show(a)` hides questions that do not apply. */
  const questions = [
    { id: 'who', section: 'Start', type: 'one',
      q: 'Who are you looking for help for?',
      why: 'So the guide can speak to you naturally and suggest family support where it helps.',
      opts: [['loved', 'A family member or friend'], ['self', 'Myself'], ['pro', 'A client (I am a professional or volunteer)']] },
    { id: 'name', section: 'Start', type: 'text', show: a => a.who && a.who !== 'self',
      q: 'What should we call them? (optional)',
      why: 'Only to make the questions easier to read. It stays on this device and is never sent anywhere.',
      placeholder: 'First name or nickname' },
    { id: 'safety', section: 'Safety', type: 'one',
      q: 'Right now, {is} {n} safe?',
      why: 'If someone is in danger, getting crisis help comes before housing or benefits. We will show you exactly who to call.',
      opts: [['danger', 'No — {n} may hurt {self} or someone else, or is in a severe crisis'], ['soon', 'Safe for now, but things are getting worse'], ['ok', 'Yes, safe']] },
    { id: 'region', section: 'About', type: 'region',
      q: 'Where in Texas {does} {n} live or want to live?',
      why: 'Most help is run locally. This tells us which mental health center and homeless services office covers that area.' },
    { id: 'housing', section: 'Housing', type: 'one',
      q: 'Where {is} {n} staying right now?',
      why: 'Many housing programs give priority based on the current situation, especially for people who are homeless or leaving a hospital or jail.',
      opts: [['street', 'Outside, in a car, or somewhere not meant for sleeping'], ['shelter', 'In an emergency shelter'], ['couch', 'Temporarily with family or friends (couch-surfing)'], ['inst', 'In a hospital, psychiatric facility, jail or nursing facility'], ['atrisk', 'In a home, but may lose it soon (eviction, can’t pay rent)'], ['unaffordable', 'In a home, but it is too expensive or not the right support'], ['stable', 'Stable housing — mainly need other help']] },
    { id: 'inst', section: 'Housing', type: 'one', show: a => a.housing === 'inst',
      q: 'What kind of place?',
      why: 'Texas has housing programs only for people leaving certain places — for example, state psychiatric hospitals or nursing facilities.',
      opts: [['statehosp', 'A Texas state psychiatric hospital'], ['recentstate', 'Left a state psychiatric hospital in the last 60 days'], ['hosp', 'A private or county hospital / psychiatric unit'], ['jail', 'Jail or prison'], ['nursing', 'A nursing facility']] },
    { id: 'age', section: 'About', type: 'one',
      q: 'How old {is} {n}?',
      why: 'Several programs have age limits — for example, Section 811 housing is for ages 18–61 and some help is only for young adults leaving foster care.',
      opts: [['u18', 'Under 18'], ['18-24', '18 to 24'], ['25-61', '25 to 61'], ['62+', '62 or older']] },
    { id: 'cond', section: 'Health', type: 'many',
      q: 'Which of these apply to {n}? Choose all that fit.',
      why: 'A diagnosis isn’t required to get started, but certain conditions open doors to specific programs.',
      hint: 'Serious mental illness includes conditions like schizophrenia, bipolar disorder, major depression, PTSD or schizoaffective disorder.',
      opts: [['smi', 'Serious mental illness (diagnosed)'], ['sud', 'Alcohol or drug use problem'], ['idd', 'Intellectual or developmental disability (including autism)'], ['phys', 'Physical disability or chronic illness'], ['hiv', 'HIV / AIDS'], ['unsure', 'Not diagnosed yet / not sure']] },
    { id: 'lmha', section: 'Health', type: 'one',
      q: '{Is} {n} getting care from the local public mental health center now?',
      why: 'In Texas, the local mental health authority is the gateway to most housing programs for people with mental illness. Being connected helps a lot.',
      hint: 'These centers often have names like “MHMR,” “Integral Care,” “The Harris Center” or “Behavioral Health Network.”',
      opts: [['yes', 'Yes'], ['no', 'No'], ['unsure', 'Not sure']] },
    { id: 'hist', section: 'Health', type: 'many',
      q: '{Has} {n} had any of these in the last few years? Choose all that fit.',
      why: 'Some programs exist specifically for people with repeated hospital stays, crises or jail time — this history can actually help qualify.',
      opts: [['hosp', 'A psychiatric hospital stay'], ['longhosp', 'A long or repeated stay in a state psychiatric hospital'], ['er', 'Many ER visits or mental health crises'], ['jail', 'Arrest, jail or probation'], ['foster', 'Was in foster care as a teen'], ['none', 'None of these']] },
    { id: 'vet', section: 'About', type: 'one',
      q: 'Did {n} ever serve in the military?',
      why: 'Veterans can use VA housing vouchers and benefits that move faster than most programs — even with an other-than-honorable discharge in some cases.',
      opts: [['yes', 'Yes'], ['no', 'No'], ['unsure', 'Not sure']] },
    { id: 'kids', section: 'About', type: 'one',
      q: '{Does} {n} live with or care for children under 18?',
      why: 'Families with children can qualify for extra help like TANF cash aid, WIC and CHIP.',
      opts: [['yes', 'Yes'], ['no', 'No']] },
    { id: 'inc', section: 'Money', type: 'many',
      q: 'Where does {their} money come from now? Choose all that fit.',
      why: 'Some benefits automatically unlock others — for example, in Texas getting SSI usually means automatic Medicaid.',
      opts: [['none', 'No income right now'], ['ssi', 'SSI (Supplemental Security Income)'], ['ssdi', 'SSDI (Social Security Disability)'], ['work', 'A job (full or part-time)'], ['ui', 'Unemployment benefits'], ['family', 'Help from family or friends'], ['other', 'Something else (pension, child support…)']] },
    { id: 'amt', section: 'Money', type: 'one',
      q: 'About how much income does {n} have each month?',
      why: 'Most subsidized housing and benefits have income limits. A rough guess is fine.',
      opts: [['lt1', 'Under $1,000'], ['1to2', '$1,000 – $2,000'], ['2to3', '$2,000 – $3,000'], ['gt3', 'More than $3,000'], ['unk', 'Don’t know']] },
    { id: 'ssa', section: 'Money', type: 'one', show: a => !(has(a.inc, 'ssi') || has(a.inc, 'ssdi')),
      q: '{Has} {n} applied for disability benefits (SSI or SSDI)?',
      why: 'Disability benefits are steady income for people who can’t work steadily, and often the key to Medicaid and housing.',
      opts: [['never', 'Never applied'], ['pending', 'Applied — waiting to hear'], ['denied', 'Applied and was denied'], ['na', 'Not interested / doesn’t apply']] },
    { id: 'ins', section: 'Money', type: 'many',
      q: 'What health coverage does {n} have? Choose all that fit.',
      why: 'Coverage decides where {n} can get care and medicine, and some programs help pay premiums and copays.',
      opts: [['medicaid', 'Medicaid (including STAR, STAR+PLUS)'], ['medicare', 'Medicare'], ['private', 'Private or job insurance / Marketplace plan'], ['none', 'No insurance'], ['unsure', 'Not sure']] },
    { id: 'work', section: 'Money', type: 'one',
      q: 'Which best describes {their} ability to work?',
      why: 'There are programs that help people work without losing benefits — and benefits for people who can’t work right now.',
      opts: [['support', 'Could work with the right support'], ['later', 'Not now, but would like to someday'], ['unable', 'Not able to work'], ['struggle', 'Working, but struggling to keep the job'], ['lost', 'Recently lost a job']] },
    { id: 'press', section: 'Needs', type: 'many',
      q: 'What feels hardest right now? Choose all that fit.',
      why: 'We’ll put help for these first, so you can relieve the biggest pressure quickly.',
      opts: [['rent', 'Paying rent or deposits'], ['utilities', 'Electric, gas or water bills'], ['food', 'Food'], ['meds', 'Cost of medicine'], ['phone', 'Phone or internet'], ['transport', 'Getting to appointments'], ['legal', 'Legal trouble, debt or eviction papers'], ['money', 'Managing money or paperwork'], ['caregiver', 'I’m worn out as a caregiver']] }
  ];

  /* ---------- Resources ----------
     cat: housing | crisis | care | money | daily | work | legal | family
     p:   priority (lower = more urgent) used to order the plan
     rule(f, a, r): returns null (hide), or { lvl: 2 good fit | 1 worth checking, why: [reasons] } */
  const R = (o) => o;

  const resources = [
    R({ id: 'crisis', cat: 'crisis', p: 0,
      title: 'Crisis help — 988 and your local crisis team',
      what: 'Call or text 988 any time. Trained counselors answer 24/7 and can send a local mobile crisis team in many areas, which is often a safer option than police for a mental health crisis.',
      why_matters: 'Crisis care first keeps people safe and is often the fastest way into ongoing treatment.',
      how: ['Call or text 988, or chat at 988lifeline.org.', 'Ask whether a mobile crisis outreach team can come out.', 'If anyone is in immediate physical danger, call 911 and say it is a mental health emergency; ask for a CIT-trained officer.'],
      phone: '988', url: 'https://hhs.texas.gov/services/mental-health-substance-use/mental-health-crisis-services', link: 'Texas crisis services',
      local: 'crisis',
      rule: (f, a) => a.safety === 'danger' ? { lvl: 2, why: ['You said {n} may not be safe right now.'] }
        : a.safety === 'soon' ? { lvl: 2, why: ['Things are getting worse — save these numbers now so you’re ready.'] }
        : { lvl: 1, why: ['Good to keep on hand for anyone living with a mental illness.'] } }),

    R({ id: 'lmha', cat: 'care', p: 1, step: 'Call the local center’s access line (in the details) and ask for an adult mental health screening and housing help.',
      title: 'Your local mental health authority (the “front door”)',
      what: 'Every Texas county is served by a public mental health center. It provides psychiatric care, medication, case management, peer support and is the referral point for most mental-health housing programs. Fees are based on income — low or no cost for many people, insured or not.',
      why_matters: 'Most of the housing programs in this plan (Supportive Housing Rental Assistance, Section 811, HCBS-AMH, Project Access) require a referral from this center. Getting connected is the single most important step.',
      how: ['Call the intake or access line (number below) and say you want an adult mental health screening.', 'Ask: “Can you also screen for housing assistance and case management?”', 'Bring ID, proof of income and any hospital or diagnosis papers if you have them — but don’t wait for paperwork to call.'],
      local: 'lmha', url: DIRECTORY, link: 'Statewide directory of local mental health authorities',
      rule: (f, a) => {
        if (!f.adult && a.age) return { lvl: 1, why: ['Local centers also serve children and teens.'] };
        const w = [];
        if (f.lmha) w.push('{N} {is} already connected — ask the case manager about every housing program below.');
        else w.push('{N} {is} not yet connected (or you aren’t sure), and this unlocks most other programs.');
        if (f.uninsured) w.push('Services are available without insurance, on a sliding scale.');
        return { lvl: f.smiMaybe ? 2 : 1, why: w };
      } }),

    R({ id: 'shr', cat: 'housing', p: 2, step: 'At intake, ask the case manager: “Can you refer us to Supportive Housing Rental Assistance?”',
      title: 'Supportive Housing Rental Assistance (through the local mental health center)',
      what: 'A Texas program that pays temporary rent, utilities, deposits and moving costs for people with mental illness who are homeless or at risk of homelessness, paired with a case manager.',
      why_matters: 'It can move faster than federal vouchers and is designed for exactly this situation. State reports show it reduces crises and hospital stays.',
      how: ['Get connected to the local mental health authority (see above).', 'Ask the case manager: “Can you refer us to Supportive Housing Rental Assistance?”', 'At the same time, apply for a long-term voucher (Section 8 / Mainstream) so there is a plan when temporary help ends.'],
      url: 'https://hhs.texas.gov/services/mental-health-substance-use/adult-mental-health/adult-mental-health-housing', link: 'HHS adult mental health housing',
      rule: (f) => {
        if (!f.adult) return null;
        const need = f.homeless || f.atRisk || f.inInst || f.p('rent');
        if (!need) return null;
        const w = [];
        if (f.homeless) w.push('{N} {is} currently without a stable home.');
        if (f.atRisk) w.push('{N} may lose {their} housing soon.');
        if (f.inInst) w.push('{N} will need a place to live when leaving the facility.');
        if (f.smi) w.push('Serves adults with serious mental illness.');
        return { lvl: f.smi ? 2 : 1, why: w };
      } }),

    R({ id: 's811', cat: 'housing', p: 3, step: 'Ask the mental health center case manager to refer {n} to Section 811 rental assistance.',
      title: 'Section 811 Project Rental Assistance (TDHCA)',
      what: 'Long-term rent help in specific apartment communities across Texas. The tenant usually pays about 30% of their income in rent. For extremely low-income adults ages 18–61 with a disability who get services from a participating agency.',
      why_matters: 'It is permanent, not temporary — rent stays affordable as long as the person is eligible. People with serious mental illness are one of its target groups.',
      how: ['Ask the local mental health authority case manager to refer {n} to Section 811 — referrals come only through participating agencies.', 'Look at the list of participating properties to see what’s available in your area.', 'Have ID, Social Security card and income proof ready; property managers will screen applications.'],
      url: 'https://www.tdhca.texas.gov/programs/section-811-project-rental-assistance-program', link: 'TDHCA Section 811',
      rule: (f) => {
        if (!f.age1861) return null;
        if (!f.smiMaybe && !f.idd && !f.foster) return null;
        const w = ['{N} {is} in the 18–61 age range.'];
        if (f.smi) w.push('Serious mental illness is a target population.');
        if (f.foster && f.youngAdult) w.push('Young adults who were in foster care are also a target population.');
        if (f.low) w.push('Income appears low enough to qualify (extremely low income is required).');
        return { lvl: (f.smi || (f.foster && f.youngAdult)) && f.low ? 2 : 1, why: w };
      } }),

    R({ id: 'hcbs', cat: 'housing', p: 4, step: 'Ask the mental health center or hospital social worker for an HCBS-AMH assessment.',
      title: 'HCBS-AMH: Home & Community-Based Services for Adult Mental Health',
      what: 'A Texas Medicaid program for adults with serious mental illness who have had long psychiatric hospital stays, many ER visits or crises, or repeated jail time. It provides help finding and keeping housing, supported living, peer support, employment services, nursing and more.',
      why_matters: 'A history of hospital stays, crises or jail — which can feel like a barrier — is exactly what qualifies someone here.',
      how: ['Ask the local mental health authority or state hospital social worker for an HCBS-AMH assessment.', 'If {n} {is} in jail, ask the jail’s mental health staff or the local mental health authority about HCBS-AMH referral before release.', 'HHSC decides eligibility after an assessment; you don’t have to already have Medicaid to ask.'],
      url: 'https://hhs.texas.gov/services/mental-health-substance-use/adult-mental-health/adult-mental-health-home-community-based-services', link: 'HHS: HCBS-AMH',
      rule: (f) => {
        if (!f.adult || !f.smiMaybe) return null;
        const w = [];
        if (f.longhosp || f.stateHosp) w.push('Long or repeated state hospital stays are a qualifying history.');
        if (f.er) w.push('Many ER visits or crises is a qualifying history.');
        if (f.jail) w.push('Repeated jail involvement can qualify.');
        if (!w.length && f.hosp) return { lvl: 1, why: ['A past psychiatric hospital stay — worth asking whether {n} meet{s} the criteria.'] };
        if (!w.length) return null;
        return { lvl: f.smi ? 2 : 1, why: w };
      } }),

    R({ id: 'access', cat: 'housing', p: 2,
      title: 'Project Access vouchers (leaving a state hospital or nursing facility)',
      what: 'Housing vouchers from TDHCA for people moving out of a Texas state psychiatric hospital, nursing facility or similar setting. A pilot reserves vouchers for people in a state psychiatric hospital or discharged in the last 60 days.',
      why_matters: 'There is a short window. Applying while still in the hospital (or within 60 days of leaving) can mean a voucher instead of years on a regular waitlist.',
      how: ['Ask the hospital social worker today: “Can you complete a Project Access application?”', 'If already discharged (under 60 days), ask the local mental health authority to help apply.', 'Ask about interim rent help (HOME tenant-based rental assistance) while waiting.'],
      url: 'https://www.tdhca.texas.gov/project-access', link: 'TDHCA Project Access',
      rule: (f) => {
        if (f.stateHosp) return { lvl: 2, why: ['{N} {is} in, or recently left, a Texas state psychiatric hospital.', 'Act soon — eligibility depends on the 60-day window.'] };
        if (f.nursing) return { lvl: 2, why: ['{N} {is} in a nursing facility, one of the qualifying settings.'] };
        if (f.longhosp) return { lvl: 1, why: ['Has had state hospital stays — if {n} go{es} back in, ask about Project Access before discharge.'] };
        return null;
      } }),

    R({ id: 'ce', cat: 'housing', p: 2, step: 'Call 2-1-1 and ask for a “coordinated entry assessment” for housing.',
      title: 'Coordinated entry — the local homeless services system',
      what: 'Each area has one system that screens people who are homeless and matches them to shelter, rapid rehousing (short-term rent help) and permanent supportive housing (long-term rent help plus services, often prioritizing people with disabilities).',
      why_matters: 'Permanent supportive housing is the strongest long-term option for many people with serious mental illness, and coordinated entry is the only way in. Having a disability usually raises priority.',
      how: ['Call 2-1-1 or the local coalition (below) and ask for a “coordinated entry assessment.”', 'Mention the mental illness diagnosis and any hospital stays — these affect priority.', 'Keep a working phone number on file and check in regularly; people are often dropped when they can’t be reached.'],
      local: 'ce', phone: '2-1-1', url: 'https://www.thn.org', link: 'Texas Homeless Network',
      rule: (f) => {
        if (f.homeless) return { lvl: 2, why: ['{N} {is} currently homeless or couch-surfing.', f.smi ? 'A disabling condition usually raises priority for supportive housing.' : 'Ask how disability affects priority.'] };
        if (f.atRisk) return { lvl: 1, why: ['{N} may lose housing soon — some areas offer homelessness prevention help.'] };
        if (f.inInst) return { lvl: 1, why: ['Ask the discharge planner to connect to coordinated entry before release so {n} isn’t discharged to the street.'] };
        return null;
      } }),

    R({ id: 'hcv', cat: 'housing', p: 5,
      title: 'Housing Choice Vouchers (Section 8) and Mainstream vouchers',
      what: 'Federal vouchers that let a household rent a private apartment and pay about 30% of income. Mainstream vouchers are set aside for non-elderly adults (18–61) with disabilities. Both are run by local public housing authorities.',
      why_matters: 'Waitlists are long, so getting on several lists early matters. Many housing authorities give preference to people who are homeless, disabled or leaving institutions.',
      how: ['Find every housing authority within a reasonable distance and apply to each one whose waitlist is open.', 'Ask each: “Do you have Mainstream vouchers or a disability or homeless preference?”', 'Update your address and phone with every housing authority whenever they change — missed letters can drop you from a list.'],
      url: 'https://www.hud.gov/program_offices/public_indian_housing/pha/contacts', link: 'HUD: find Texas housing authorities',
      rule: (f, a) => {
        if (!f.adult) return null;
        if (a.housing === 'stable' && !f.p('rent')) return null;
        const w = [];
        if (f.low) w.push('Income appears to be in the range these vouchers serve.');
        if (f.age1861 && (f.smiMaybe || f.phys || f.idd)) w.push('Mainstream vouchers are set aside for adults 18–61 with disabilities.');
        if (f.homeless) w.push('Many housing authorities give homeless households preference.');
        return { lvl: f.low ? 2 : 1, why: w.length ? w : ['Long-term rent help for people with modest income.'] };
      } }),

    R({ id: 'apts', cat: 'housing', p: 7,
      title: 'Affordable apartments (income-restricted properties)',
      what: 'Thousands of Texas apartments built with tax credits or state funding charge below-market rents to people under certain incomes. Some set aside units for people with disabilities. No voucher needed.',
      why_matters: 'A realistic option while waiting on voucher lists, especially for someone with steady SSI/SSDI or part-time income.',
      how: ['Search TDHCA’s apartment finder by city or county.', 'Call properties and ask about “units for persons with disabilities” and current waitlists.', 'If a past eviction or record comes up, ask for a reasonable accommodation (see legal help).'],
      url: 'https://www.tdhca.texas.gov/fair-housing-find-apartment', link: 'TDHCA: find an affordable apartment',
      rule: (f, a) => {
        if (!f.adult) return null;
        if (f.literallyHomeless && f.noIncome) return { lvl: 1, why: ['Will be easier once {n} {has} steady income such as SSI.'] };
        if (['atrisk', 'unaffordable', 'couch', 'inst'].includes(a.housing) || f.p('rent')) return { lvl: f.modest ? 2 : 1, why: ['Lower rent without waiting years for a voucher.'] };
        return { lvl: 1, why: ['Lower rent options in your area.'] };
      } }),

    R({ id: 'vash', cat: 'housing', p: 1,
      title: 'VA housing help for veterans (HUD-VASH and SSVF)',
      what: 'HUD-VASH combines a rental voucher with VA case management. SSVF provides rapid rehousing and homelessness prevention money for veteran households. The VA homeless line is answered 24/7.',
      why_matters: 'Veteran programs usually move much faster than general programs, and some serve veterans with other-than-honorable discharges.',
      how: ['Call the National Call Center for Homeless Veterans: 1-877-424-3838.', 'Have the DD-214 if you can find it (the VA can help locate it).', 'Ask about both HUD-VASH and SSVF, and about VA mental health care.'],
      phone: '1-877-424-3838', url: 'https://www.va.gov/homeless/', link: 'VA homeless programs',
      rule: (f) => {
        if (!f.vetMaybe) return null;
        const need = f.homeless || f.atRisk || f.inInst || f.p('rent');
        if (!need) return { lvl: 1, why: ['{N} may be a veteran — VA care and benefits may be available.'] };
        return { lvl: f.vet ? 2 : 1, why: [f.vet ? '{N} {is} a veteran.' : 'You aren’t sure about military service — worth checking.', 'Housing is needed now.'] };
      } }),

    R({ id: 'recovery', cat: 'housing', p: 6,
      title: 'Recovery housing (for co-occurring alcohol or drug use)',
      what: 'Sober living homes like Oxford Houses are shared, self-run, low-cost homes for people in recovery. Rent is split among residents. Texas recovery residences can be searched through the Texas Recovery Oriented Housing Network.',
      why_matters: 'A supportive, affordable option that can be available quickly when substance use is part of the picture.',
      how: ['Search open beds at oxfordhouse.org (filter to Texas).', 'Ask the local mental health authority or a treatment provider about recovery housing that also supports mental health needs.', 'Find treatment options at FindTreatment.gov.'],
      url: 'https://www.oxfordhouse.org', link: 'Oxford House vacancies',
      rule: (f) => f.sud && f.adult ? { lvl: f.homeless || f.atRisk ? 2 : 1, why: ['You mentioned alcohol or drug use.'] } : null }),

    R({ id: 'youth', cat: 'housing', p: 4,
      title: 'Help for young adults who were in foster care',
      what: 'Texas young adults who aged out of foster care can get Foster Youth to Independence (FYI) housing vouchers, transitional living help, Preparation for Adult Living (PAL) support, Medicaid to age 26, and Education & Training Vouchers.',
      why_matters: 'These programs exist only for former foster youth and often have shorter waits.',
      how: ['Contact the DFPS Transitional Living Services / PAL staff in your region.', 'Ask the local housing authority about FYI vouchers.', 'Confirm Former Foster Care Children Medicaid (coverage to age 26).'],
      url: 'https://www.dfps.texas.gov/Child_Protection/Youth_and_Young_Adults/Transitional_Living/default.asp', link: 'DFPS Transitional Living',
      rule: (f) => f.foster && (f.youngAdult) ? { lvl: 2, why: ['{N} {was} in foster care and is 18–24.'] } : f.foster && f.age1861 ? { lvl: 1, why: ['Was in foster care — some help continues to age 26.'] } : null }),

    R({ id: 'hopwa', cat: 'housing', p: 6,
      title: 'Housing for people living with HIV (HOPWA)',
      what: 'Housing Opportunities for Persons With AIDS provides rent, mortgage and utility help plus case management for low-income people living with HIV.',
      why_matters: 'Dedicated funding, separate from crowded general waitlists.',
      how: ['Call 2-1-1 and ask for the HOPWA provider in your area.', 'Ask the HIV clinic or Ryan White case manager for a referral.'],
      phone: '2-1-1', url: 'https://www.211texas.org', link: '2-1-1 Texas',
      rule: (f) => f.hiv ? { lvl: f.homeless || f.atRisk || f.low ? 2 : 1, why: ['You mentioned HIV/AIDS.'] } : null }),

    R({ id: 'lidda', cat: 'care', p: 3,
      title: 'Local intellectual & developmental disability authority (LIDDA)',
      what: 'The front door for Texas IDD services, including waiver programs that can pay for in-home supports, group homes and host homes.',
      why_matters: 'IDD waivers have long interest lists — getting on them early is essential, even if services are years away.',
      how: ['Contact the local IDD authority and ask to be added to the interest lists for HCS, CLASS and other waivers.', 'Ask for a determination of intellectual disability if one hasn’t been done.'],
      url: 'https://resources.hhs.texas.gov/directories/lidda', link: 'Find your local IDD authority',
      rule: (f) => f.idd ? { lvl: 2, why: ['You mentioned an intellectual or developmental disability.'] } : null }),

    R({ id: 'rent', cat: 'daily', p: 2,
      title: 'Emergency rent, utility and eviction help',
      what: 'Local community action agencies, cities, counties, churches and charities offer one-time help with rent, deposits and past-due bills. TDHCA’s Help for Texans tool finds the provider for your city or county.',
      why_matters: 'Stopping an eviction is far easier — and cheaper — than finding new housing after one.',
      how: ['Use Help for Texans: choose the type of help, enter city or county.', 'Call 2-1-1 and ask for rent assistance and eviction prevention.', 'If there are eviction papers, contact legal aid right away (see legal help) and do not miss the court date.'],
      phone: '2-1-1', url: 'https://tdhca.texas.gov/help-for-texans', link: 'TDHCA Help for Texans',
      rule: (f, a) => {
        const w = [];
        if (a.housing === 'atrisk') w.push('{N} may lose {their} home soon.');
        if (f.p('rent')) w.push('You said rent or deposits are hard right now.');
        if (f.p('utilities')) w.push('Also covers utility bill help.');
        return w.length ? { lvl: 2, why: w } : null;
      } }),

    R({ id: 'ssi', cat: 'money', p: 3,
      title: 'Disability benefits: SSI and SSDI',
      what: 'SSI pays up to $994 a month in 2026 to people with disabilities and very little income or savings. SSDI pays based on past work. In Texas, SSI usually comes with automatic Medicaid, and SSDI brings Medicare after 24 months.',
      why_matters: 'Steady monthly income makes rent possible, qualifies people for most housing programs, and — through Medicaid — pays for psychiatric care and medicine.',
      how: ['Start online at ssa.gov/apply or call 1-800-772-1213. Apply as early as possible — benefits can depend on the application date.', 'Gather a list of every doctor, hospital and clinic, with dates, plus medications.', 'If {n} {is} homeless or at risk, ask for a SOAR-trained helper (below) — it greatly improves approval odds.'],
      phone: '1-800-772-1213', url: 'https://www.ssa.gov/apply', link: 'Apply at SSA',
      rule: (f) => {
        if (f.benefits) return { lvl: 1, why: ['{N} already gets benefits — check that the amount is right and report changes to avoid overpayments.'] };
        if (f.denied) return null; // handled by the appeal card
        if (!f.adult) return { lvl: 1, why: ['Children with disabilities in low-income families can get SSI too.'] };
        const w = [];
        if (f.unable) w.push('{N} {is} not able to work right now.');
        if (f.noIncome) w.push('{N} {has} no steady income.');
        if (f.smi) w.push('Serious mental illness is a common basis for approval.');
        if (f.pending) w.push('Already applied — keep every appointment and respond to every letter.');
        if (!w.length && !f.canWork) return null;
        return { lvl: (f.unable || f.noIncome) ? 2 : 1, why: w.length ? w : ['If symptoms keep {n} from steady work, this is worth exploring.'] };
      } }),

    R({ id: 'soar', cat: 'money', p: 2, step: 'Ask the mental health center or shelter: “Do you have a SOAR worker who can help with SSI?”',
      title: 'SOAR: free expert help applying for SSI/SSDI',
      what: 'SOAR-trained case managers help people who are homeless or at risk (and who have a mental illness) apply for SSI/SSDI. They collect medical records and write a detailed report for Social Security.',
      why_matters: 'Applications done with SOAR are approved far more often and faster than typical first applications.',
      how: ['Ask the local mental health authority, shelter or homeless coalition: “Do you have a SOAR worker?”', 'Or find a SOAR contact for Texas in the national directory.'],
      url: 'https://soarworks.samhsa.gov/state-directory', link: 'SOAR state directory',
      rule: (f) => {
        if (f.benefits) return null;
        if (f.homeless || f.atRisk || f.inInst) return { lvl: 2, why: ['{N} {is} homeless, at risk, or leaving an institution — the group SOAR serves.', f.denied ? 'Especially helpful after a denial.' : 'Strongly improves first-time approval odds.'] };
        return null;
      } }),

    R({ id: 'appeal', cat: 'money', p: 1, step: 'Request an appeal within 60 days of the denial letter — don’t file a new application.',
      title: 'Appeal a disability denial — don’t start over',
      what: 'Most first SSI/SSDI applications are denied, and many are approved on appeal. You generally have 60 days from the denial letter to request reconsideration or a hearing.',
      why_matters: 'Appealing keeps the original application date (which can mean back pay). Starting a new application usually loses it.',
      how: ['Request an appeal at ssa.gov/benefits/disability/appeal within 60 days of the letter.', 'Get free help: Disability Rights Texas, legal aid, or a SOAR worker.', 'Disability lawyers usually charge nothing upfront; fees are capped by law and paid from back pay.'],
      url: 'https://www.ssa.gov/benefits/disability/appeal.html', link: 'SSA: appeal a decision',
      rule: (f) => f.denied ? { lvl: 2, why: ['{N} {was} denied — an appeal is often the fastest path to approval.'] } : null }),

    R({ id: 'snap', cat: 'daily', p: 4,
      title: 'SNAP food benefits and other help through Your Texas Benefits',
      what: 'SNAP puts money for groceries on a Lone Star Card each month. The same site handles Medicaid, CHIP, TANF and Medicare Savings applications.',
      why_matters: 'Food money frees up cash for rent. People with disabilities can often deduct medical costs and may be exempt from work requirements.',
      how: ['Apply at YourTexasBenefits.com or call 2-1-1 (option 2).', 'Mention the disability and any medical expenses — they can raise the benefit.', 'If someone is unable to work because of mental illness, ask how to document an exemption from work rules.'],
      phone: '2-1-1', url: 'https://www.yourtexasbenefits.com', link: 'Your Texas Benefits',
      rule: (f) => {
        const w = [];
        if (f.low) w.push('Income appears to be in SNAP range.');
        if (f.p('food')) w.push('You said food is a struggle.');
        if (!w.length && !f.modest) return null;
        return { lvl: w.length ? 2 : 1, why: w.length ? w : ['Worth a quick check.'] };
      } }),

    R({ id: 'medicaid', cat: 'care', p: 4,
      title: 'Health coverage: Medicaid, Marketplace and the “coverage gap”',
      what: 'Texas has not expanded Medicaid, so most adults without children qualify only through SSI or a disability determination. Adults with income above roughly $1,300 a month (single) can get subsidized Marketplace plans — often very low cost. Below that, people fall into a coverage gap.',
      why_matters: 'Coverage decides whether {n} can keep seeing a psychiatrist and afford medication. If {n} fall{s} in the gap, the local mental health authority, community clinics and county programs fill in.',
      how: ['If applying for SSI, Medicaid usually follows approval — ask about retroactive coverage for recent bills.', 'Check Marketplace options at HealthCare.gov (open enrollment is usually Nov 1 – Jan 15; losing other coverage allows a special enrollment).', 'If in the gap: use the local mental health authority, a community health center and the county indigent health program (below).'],
      url: 'https://www.healthcare.gov', link: 'HealthCare.gov',
      rule: (f) => f.uninsured || f.insUnsure ? { lvl: 2, why: [f.uninsured ? '{N} {has} no health insurance.' : 'You aren’t sure what coverage {n} {has}.'] } : null }),

    R({ id: 'clinics', cat: 'care', p: 6,
      title: 'Community health centers and county indigent care',
      what: 'Federally qualified health centers charge on a sliding scale and many offer behavioral health. Texas counties and hospital districts also run indigent health programs for very low-income residents who don’t qualify for Medicaid.',
      why_matters: 'Affordable primary care catches medication side effects and other health problems that often go untreated alongside mental illness.',
      how: ['Find a nearby center at findahealthcenter.hrsa.gov.', 'Call 2-1-1 and ask for the county indigent health care program or hospital district financial assistance.'],
      url: 'https://findahealthcenter.hrsa.gov', link: 'Find a health center',
      rule: (f) => f.uninsured || (f.insUnsure && f.low) ? { lvl: f.uninsured ? 2 : 1, why: ['Low-cost care without insurance.'] } : null }),

    R({ id: 'meds', cat: 'care', p: 5,
      title: 'Help paying for medication',
      what: 'Drug-maker patient assistance programs give many psychiatric medicines free to people with low income. Local mental health authorities often have their own pharmacy programs, and discount programs can cut generic prices sharply.',
      why_matters: 'Staying on medication is one of the strongest protections against crises, hospital stays and housing loss.',
      how: ['Ask the prescriber or local mental health center: “Are there patient assistance or sample programs for this medicine?”', 'Search the medicine at NeedyMeds.org for free programs and coupons.', 'If on Medicare with limited income, apply for Extra Help (below).'],
      url: 'https://www.needymeds.org', link: 'NeedyMeds',
      rule: (f) => f.p('meds') || f.uninsured ? { lvl: 2, why: [f.p('meds') ? 'You said medicine costs are hard.' : 'Without insurance, medicine costs add up fast.'] } : null }),

    R({ id: 'msp', cat: 'money', p: 6,
      title: 'Medicare Savings Programs and Extra Help',
      what: 'For people on Medicare with limited income: Medicare Savings Programs can pay the Part B premium (which otherwise comes out of the Social Security check), and Extra Help lowers prescription costs.',
      why_matters: 'Can add well over $150 a month back into the budget just by having the premium covered.',
      how: ['Apply for Medicare Savings Programs through YourTexasBenefits.com.', 'Apply for Extra Help at ssa.gov/extrahelp.', 'Free counseling: Texas HICAP (health insurance counseling) through 2-1-1 or your Area Agency on Aging.'],
      url: 'https://www.ssa.gov/extrahelp', link: 'SSA Extra Help',
      rule: (f) => f.medicare || f.ssdi ? { lvl: f.modest ? 2 : 1, why: [f.medicare ? '{N} {has} Medicare.' : 'SSDI brings Medicare after 24 months.'] } : null }),

    R({ id: 'mbi', cat: 'work', p: 7,
      title: 'Medicaid Buy-In: keep Medicaid while working',
      what: 'Texas lets people with disabilities who work buy into Medicaid, with a monthly fee for some, so earning more doesn’t mean losing health care.',
      why_matters: 'Fear of losing Medicaid keeps many people from working. This removes that trade-off.',
      how: ['Apply through YourTexasBenefits.com and ask specifically for Medicaid Buy-In for Adults.', 'You must meet the Social Security definition of disability and have some work income.'],
      url: 'https://hhs.texas.gov/services/health/medicaid-chip/programs/medicaid-buy-adults', link: 'HHS Medicaid Buy-In',
      rule: (f, a) => f.working || a.work === 'support' ? { lvl: 1, why: ['{N} work{s} or want{s} to — this protects health coverage.'] } : null }),

    R({ id: 'able', cat: 'money', p: 8,
      title: 'Texas ABLE account: save without losing benefits',
      what: 'A tax-advantaged savings account for people whose disability began before age 46 (expanded from 26 in 2026). Savings up to $100,000 don’t count against SSI’s $2,000 limit, and family can contribute.',
      why_matters: 'SSI is lost if savings top $2,000. An ABLE account lets {n} — or family — build a cushion for a deposit, car repair or emergency safely.',
      how: ['Open an account at TexasABLE.org.', 'If {n} {doesnt} receive disability benefits, a doctor signs a certification that the disability began before 46.', 'Use it for housing, transportation, education and other qualified costs.'],
      url: 'https://www.texasable.org', link: 'Texas ABLE',
      rule: (f) => (f.benefits || f.smi || f.idd || f.phys) && f.adult ? { lvl: f.ssi ? 2 : 1, why: [f.ssi ? '{N} get{s} SSI, which has a strict $2,000 savings limit.' : 'Lets family help financially without risking benefits.'] } : null }),

    R({ id: 'ceap', cat: 'daily', p: 5,
      title: 'Utility bill help (CEAP) and weatherization',
      what: 'The Comprehensive Energy Assistance Program helps low-income households pay electric and gas bills, with priority for people with disabilities. Local agencies also offer weatherization to lower bills long-term.',
      why_matters: 'Texas summers make power a safety issue — heat is especially dangerous for people on some psychiatric medicines.',
      how: ['Use TDHCA Help for Texans → “Utility bill payment help,” enter city or county.', 'Tell the utility a household member has a disability; ask about payment plans and medical-necessity protections.'],
      url: 'https://tdhca.texas.gov/help-for-texans', link: 'Help for Texans',
      rule: (f) => f.p('utilities') ? { lvl: 2, why: ['You said utility bills are hard right now.'] } : (f.low && !f.literallyHomeless ? { lvl: 1, why: ['Low income households can qualify.'] } : null) }),

    R({ id: 'lifeline', cat: 'daily', p: 7,
      title: 'Lifeline phone discount',
      what: 'A federal discount on phone or internet service for people on SNAP, Medicaid, SSI or with low income. Some providers include a free phone.',
      why_matters: 'A working phone is how case managers, housing waitlists and doctors reach you. Missed calls are a top reason people lose their spot.',
      how: ['Check eligibility and find providers at lifelinesupport.org.'],
      url: 'https://www.lifelinesupport.org', link: 'Lifeline',
      rule: (f) => f.p('phone') || f.homeless ? { lvl: 2, why: [f.p('phone') ? 'You said phone or internet is hard.' : 'Staying reachable keeps {n} on housing lists.'] } : (f.low ? { lvl: 1, why: ['Low-cost service for people with low income.'] } : null) }),

    R({ id: 'food', cat: 'daily', p: 6,
      title: 'Food banks and pantries',
      what: 'Feeding Texas member food banks supply local pantries, mobile pantries and meal programs in every county.',
      why_matters: 'Immediate help while SNAP applications are processed.',
      how: ['Find a food bank at feedingtexas.org, then ask for nearby pantry days.', 'Or call 2-1-1.'],
      url: 'https://www.feedingtexas.org', link: 'Feeding Texas',
      rule: (f) => f.p('food') || f.homeless ? { lvl: 2, why: ['Food help available right away.'] } : null }),

    R({ id: 'ride', cat: 'daily', p: 8,
      title: 'Rides to medical appointments',
      what: 'Texas Medicaid covers free rides to medical, mental health and pharmacy visits. Many transit agencies offer reduced fares and paratransit for people with disabilities.',
      why_matters: 'Missed appointments can mean losing services or a housing referral.',
      how: ['Medicaid members: call the health plan’s ride line (on the back of the card), at least 2 business days ahead.', 'Ask your local transit agency about a reduced-fare disability card.'],
      url: 'https://hhs.texas.gov/services/health/medicaid-chip/programs/medical-transportation-program', link: 'Medicaid transportation',
      rule: (f) => f.p('transport') ? { lvl: 2, why: ['You said getting to appointments is hard.', f.medicaid ? 'Medicaid covers rides.' : 'Ask about reduced fares.'] } : null }),

    R({ id: 'family', cat: 'money', p: 7,
      title: 'Help for families with children: TANF, WIC and CHIP',
      what: 'TANF provides cash help to low-income families with children; WIC provides food for young kids and pregnant moms; CHIP and children’s Medicaid cover kids’ health care.',
      why_matters: 'Children in the home often qualify even when the adult does not.',
      how: ['Apply at YourTexasBenefits.com.', 'For WIC, call 1-800-942-3678 or visit texaswic.org.'],
      url: 'https://www.yourtexasbenefits.com', link: 'Your Texas Benefits',
      rule: (f) => f.kids ? { lvl: f.modest ? 2 : 1, why: ['Children live in the household.'] } : null }),

    R({ id: 'ui', cat: 'money', p: 4,
      title: 'Unemployment benefits',
      what: 'If {n} recently lost a job through no fault of {their} own, the Texas Workforce Commission may pay weekly benefits.',
      why_matters: 'Applying quickly matters — benefits usually begin from the week you apply.',
      how: ['Apply at twc.texas.gov or call 800-939-6631.', 'Request payment every two weeks and keep a log of work searches.'],
      phone: '800-939-6631', url: 'https://www.twc.texas.gov/jobseekers/applying-unemployment-benefits', link: 'TWC unemployment',
      rule: (f) => f.lostJob ? { lvl: 2, why: ['{N} recently lost a job.'] } : null }),

    R({ id: 'vita', cat: 'money', p: 9,
      title: 'Free tax filing and the Earned Income Tax Credit',
      what: 'IRS-certified volunteers (VITA) file taxes free for people with modest income and make sure credits like the EITC are claimed.',
      why_matters: 'The EITC can be worth hundreds or thousands of dollars to low-wage workers — and it doesn’t count against SSI for 12 months.',
      how: ['Call 2-1-1 or search “VITA” on irs.gov to find a free site near you.'],
      url: 'https://www.irs.gov/individuals/free-tax-return-preparation-for-qualifying-taxpayers', link: 'IRS free tax help',
      rule: (f) => f.working ? { lvl: 1, why: ['{N} {has} work income.'] } : null }),

    R({ id: 'va', cat: 'money', p: 5,
      title: 'VA disability compensation, pension and health care',
      what: 'Veterans may get monthly VA disability payments (including for PTSD and other mental health conditions connected to service), a needs-based pension, and VA mental health care.',
      why_matters: 'VA payments can be much higher than SSI and don’t have SSI’s savings limit.',
      how: ['Get free help from a Texas Veterans Commission claims counselor (tvc.texas.gov) or a county veterans service officer.', 'The Veterans Crisis Line is 988, then press 1.'],
      url: 'https://www.tvc.texas.gov', link: 'Texas Veterans Commission',
      rule: (f) => f.vetMaybe ? { lvl: f.vet ? 2 : 1, why: [f.vet ? '{N} {is} a veteran.' : 'Possible military service — worth checking.'] } : null }),

    R({ id: 'payee', cat: 'legal', p: 7,
      title: 'Help managing money: representative payee and money management',
      what: 'Social Security can appoint a family member or organization as representative payee to receive benefits and pay rent and bills first. Many local mental health centers and nonprofits offer money management help.',
      why_matters: 'Making sure rent is paid first protects housing when symptoms make budgeting hard.',
      how: ['Contact Social Security about becoming a representative payee (ssa.gov/payee).', 'Ask the local mental health center case manager about money management services.'],
      url: 'https://www.ssa.gov/payee', link: 'SSA representative payee',
      rule: (f) => f.p('money') ? { lvl: 2, why: ['You said managing money or paperwork is hard.'] } : (f.benefits ? { lvl: 1, why: ['An option if managing benefits becomes hard.'] } : null) }),

    R({ id: 'sdm', cat: 'legal', p: 8,
      title: 'Planning ahead: supported decision-making and a mental health declaration',
      what: 'Texas recognizes Supported Decision-Making Agreements, which let a trusted person help make decisions without guardianship. A Declaration for Mental Health Treatment records treatment wishes for a future crisis.',
      why_matters: 'Guardianship removes rights and is costly. These tools keep {n} in control while letting you help — and they make crises easier to navigate.',
      how: ['Find free templates and guidance from Disability Rights Texas.', 'Complete the Declaration for Mental Health Treatment while {n} {is} well; give copies to doctors and family.'],
      url: 'https://disabilityrightstx.org', link: 'Disability Rights Texas',
      rule: (f, a) => a.who !== 'self' || f.p('money') ? { lvl: f.p('money') ? 2 : 1, why: ['Lets you help without taking away {their} rights.'] } : { lvl: 1, why: ['Puts your wishes in writing for a future crisis.'] } }),

    R({ id: 'legal', cat: 'legal', p: 4,
      title: 'Free legal help: eviction, benefits, fair housing',
      what: 'Disability Rights Texas protects the rights of people with disabilities (including denied services and housing discrimination). Legal aid organizations handle evictions, benefits appeals, debt and record-clearing for free.',
      why_matters: 'Landlords must make reasonable accommodations for disability — for example, reconsidering a denial caused by a past eviction or record linked to illness. Legal help can stop an eviction.',
      how: ['Find your legal aid office and self-help forms at TexasLawHelp.org.', 'Disability Rights Texas intake: 1-800-252-9108.', 'Fair housing complaints: Texas Workforce Commission Civil Rights Division or HUD.'],
      phone: '1-800-252-9108', url: 'https://texaslawhelp.org', link: 'TexasLawHelp.org',
      rule: (f, a) => {
        const w = [];
        if (f.p('legal')) w.push('You mentioned legal trouble, debt or eviction papers.');
        if (a.housing === 'atrisk') w.push('Legal aid can often delay or stop an eviction.');
        if (f.jail) w.push('A record can be a barrier to housing; ask about reasonable accommodations and record clearing.');
        if (f.denied) w.push('Help with disability appeals.');
        return w.length ? { lvl: 2, why: w } : null;
      } }),

    R({ id: 'tcoommi', cat: 'legal', p: 3,
      title: 'Justice involvement: TCOOMMI and jail diversion',
      what: 'The Texas Correctional Office on Offenders with Medical or Mental Impairments funds mental health case management for people on probation, parole or leaving prison, through local mental health authorities. Many counties also have mental health courts.',
      why_matters: 'Continuity of care after release lowers re-arrest and homelessness, and reentry programs often include housing help.',
      how: ['Ask the probation/parole officer or jail staff for a TCOOMMI referral.', 'Ask the local mental health authority about their TCOOMMI or jail diversion program.', 'Ask the defense attorney whether a mental health court or diversion program is available.'],
      url: 'https://www.tdcj.texas.gov/divisions/rid/tcoommi/index.html', link: 'TDCJ: TCOOMMI',
      rule: (f) => f.jail && f.adult ? { lvl: 2, why: ['{N} {has} involvement with the justice system.'] } : null }),

    R({ id: 'vr', cat: 'work', p: 6,
      title: 'Texas Workforce Solutions – Vocational Rehabilitation',
      what: 'Free help for people with disabilities, including mental illness, to prepare for, find and keep a job: counseling, training, job coaching and placement.',
      why_matters: 'Work with the right support can add income, structure and confidence without risking benefits when planned carefully.',
      how: ['Submit the online referral at twc.texas.gov or call 512-936-6400 to reach a VR office.', 'Ask the local mental health authority about IPS supported employment, which works alongside VR.'],
      url: 'https://www.twc.texas.gov/programs/vocational-rehabilitation/adults', link: 'TWC Vocational Rehabilitation',
      rule: (f, a) => {
        if (!f.adult || f.older) return null;
        if (['support', 'struggle', 'lost'].includes(a.work)) return { lvl: 2, why: [a.work === 'struggle' ? 'Job coaching can help {n} keep the job.' : '{N} could work with the right support.'] };
        if (a.work === 'later') return { lvl: 1, why: ['For when {n} {is} ready.'] };
        return null;
      } }),

    R({ id: 'ticket', cat: 'work', p: 5,
      title: 'Work without losing benefits: Ticket to Work and free benefits counseling',
      what: 'People on SSI or SSDI can work and keep much of their benefits and health coverage through work incentive rules. Free WIPA benefits counselors explain exactly how much can be earned safely.',
      why_matters: 'Many families avoid work out of fear of losing benefits. Usually, working leaves people better off — counselors show the real numbers.',
      how: ['Call the Ticket to Work helpline: 1-866-968-7842.', 'Ask for a WIPA benefits counselor before starting or changing a job.', 'Report earnings to Social Security every month to avoid overpayments.'],
      phone: '1-866-968-7842', url: 'https://choosework.ssa.gov', link: 'Ticket to Work',
      rule: (f) => f.benefits && f.canWork ? { lvl: 2, why: ['{N} get{s} disability benefits and could work.'] } : (f.pending && f.canWork ? { lvl: 1, why: ['Useful once benefits are approved.'] } : null) }),

    R({ id: 'clubhouse', cat: 'work', p: 9,
      title: 'Clubhouses and peer support',
      what: 'Clubhouses are community centers where members with mental illness work side by side with staff, build skills and get help with jobs, housing and benefits. Local mental health centers and peer-run groups also offer peer support from people with lived experience.',
      why_matters: 'Connection and daily structure reduce isolation — a major driver of relapse — and many clubhouses run transitional employment programs.',
      how: ['Search for a Texas clubhouse at clubhouse-intl.org.', 'Ask the local mental health center about peer support specialists.'],
      url: 'https://clubhouse-intl.org', link: 'Clubhouse International',
      rule: (f) => f.adult && f.smiMaybe ? { lvl: 1, why: ['Community, structure and job support.'] } : null }),

    R({ id: 'nami', cat: 'family', p: 5,
      title: 'NAMI Texas: classes and support for families',
      what: 'Free programs including Family-to-Family (an 8-week class for loved ones), family support groups and the NAMI HelpLine for questions about services.',
      why_matters: 'Families who understand the illness and the system can advocate better — and are less likely to burn out.',
      how: ['Find your local NAMI affiliate at namitexas.org.', 'NAMI HelpLine: 1-800-950-6264 (weekdays) or text “helpline” to 62640.'],
      phone: '1-800-950-6264', url: 'https://namitexas.org', link: 'NAMI Texas',
      rule: (f, a) => a.who !== 'self' ? { lvl: 2, why: ['Support for you, the person helping.'] } : { lvl: 1, why: ['Peer support groups for people living with mental illness.'] } }),

    R({ id: 'respite', cat: 'family', p: 6,
      title: 'Caregiver respite and support',
      what: 'Take Time Texas connects caregivers with respite — short breaks while someone else provides care — and caregiver support resources.',
      why_matters: 'You can’t pour from an empty cup. Caregiver burnout is common and treatable.',
      how: ['Search respite options at taketimetexas.org.', 'Ask the local mental health center about family support and respite.', 'Your own doctor or an employee assistance program can help with your stress too.'],
      url: 'https://www.taketimetexas.org', link: 'Take Time Texas',
      rule: (f, a) => f.p('caregiver') ? { lvl: 2, why: ['You said you are worn out.'] } : (a.who === 'loved' ? { lvl: 1, why: ['Taking care of yourself helps you keep helping.'] } : null) }),

    R({ id: '211', cat: 'daily', p: 9,
      title: '2-1-1 Texas: one number for local help',
      what: 'Free, confidential information and referral for rent, utilities, food, shelter, mental health and more — run by the state, 24/7.',
      why_matters: 'Local charities and programs change constantly; 2-1-1 has the current list for your ZIP code.',
      how: ['Dial 2-1-1 (or 877-541-7905) and press option 8 for mental health and substance use, or search at 211texas.org.'],
      phone: '2-1-1', url: 'https://www.211texas.org', link: '2-1-1 Texas',
      rule: () => ({ lvl: 1, why: ['Fills gaps with local options.'] }) })
  ];

  const cats = {
    crisis: 'Crisis & safety',
    housing: 'Housing',
    care: 'Mental health & medical care',
    money: 'Income & benefits',
    daily: 'Bills, food & everyday costs',
    work: 'Work & daily structure',
    legal: 'Legal help & planning',
    family: 'Support for you'
  };

  /* Paperwork that comes up again and again. Gathering it once saves weeks. */
  const docs = [
    ['id', 'Photo ID (Texas ID card or driver’s license)', 'Replacement IDs: Texas DPS. Ask the local mental health center or a shelter about fee waivers.'],
    ['ssn', 'Social Security card (or number)', 'Replace free at ssa.gov/number-card.'],
    ['birth', 'Birth certificate', 'Texas Vital Statistics; homeless Texans can get a free copy with a verification letter.'],
    ['income', 'Proof of income (benefit letter, pay stubs) — or a statement of no income', ''],
    ['med', 'List of doctors, hospitals and clinics with dates; list of medicines', 'This is the heart of an SSI/SSDI application.'],
    ['dx', 'Any letter or record showing the diagnosis', 'The local mental health center can provide one after intake.'],
    ['dis', 'Hospital or jail discharge papers', ''],
    ['lease', 'Current lease, eviction notice, or letter from where {n} {is} staying', ''],
    ['dd214', 'DD-214 (military discharge papers)', 'For veterans; the VA can request it.', f => f.vetMaybe],
    ['ins', 'Insurance cards (Medicaid, Medicare)', '']
  ];

  return { questions, regions, resources, cats, docs, facts, has, DIRECTORY };
})();
