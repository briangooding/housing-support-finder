/* Housing Support Finder: data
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
      age1861: ['18-24', '25-59', '60-61'].includes(a.age),
      older: ['62-64', '65+'].includes(a.age),          // 62+: senior housing, early Social Security
      older60: ['60-61', '62-64', '65+'].includes(a.age), // 60+: Area Agency on Aging, senior SNAP, legal hotline
      older65: a.age === '65+',                          // 65+: Medicare, SSI without proving disability, tax freeze
      adl: (a.adl || []).filter(v => v !== 'none').length > 0,
      adlCare: any(a.adl, ['personal', 'meals', 'falls']),
      adlMeals: has(a.adl, 'meals'),
      memory: has(a.adl, 'memory'),
      medsHelp: has(a.adl, 'meds'),
      senses: has(a.adl, 'senses'),
      falls: has(a.adl, 'falls'),
      owns: a.own === 'yes',
      higherInc: a.amt === '2to3' || a.amt === 'gt3',
      fewAssets: a.assets === 'lt2k',
      someAssets: a.assets === '2to10' || a.assets === 'gt10',
      ss: has(inc, 'ss'),
      alf: a.inst === 'alf',
      tarrant: a.region === 'tarrant',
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
      nursing: a.inst === 'nursing' || a.inst === 'alf',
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
  const AGING = { name: 'Your Area Agency on Aging / Aging & Disability Resource Center', phone: '1-855-937-2372', url: 'https://www.hhs.texas.gov/services/aging/long-term-care/aging-disability-resource-centers' };
  const THN = { name: 'Texas Homeless Network (Balance of State)', url: 'https://www.thn.org', note: 'Covers most counties outside the big cities. Ask 2-1-1 for the coordinated entry point in your county.' };

  const regions = [
    { id: 'tarrant', group: 'North Texas', name: 'Fort Worth / Arlington / Tarrant County', lmha: { name: 'My Health My Resources (MHMR) of Tarrant County', url: 'https://www.mhmrtarrant.org', crisis: '817-335-3022', crisis2: '1-800-866-2465' }, ce: { name: 'Tarrant County Homeless Coalition', url: 'https://ahomewithhope.org' }, aging: { name: 'Aging & Disability Resource Center of Tarrant County (with the Area Agency on Aging, United Way of Tarrant County)', phone: '855-937-2372', url: 'https://unitedwaytarrant.org/aging-disability-resource-center' } },
    { id: 'johnson', group: 'North Texas', name: 'Johnson, Parker, Hood, Erath, Palo Pinto & Somervell counties', lmha: { name: 'Pecan Valley Centers', url: 'https://www.pecanvalley.org', crisis: '1-800-772-5987' }, ce: THN },
    { id: 'wise', group: 'North Texas', name: 'Wise, Wichita & nearby counties', lmha: { name: 'Helen Farabee Centers', url: 'https://www.helenfarabee.org', crisis: '1-800-621-8504' }, ce: THN },
    { id: 'austin', group: 'Other parts of Texas', name: 'Austin / Travis County', lmha: { name: 'Integral Care', url: 'https://integralcare.org', crisis: '512-472-4357' }, ce: { name: 'ECHO (Ending Community Homelessness Coalition)', url: 'https://www.austinecho.org' } },
    { id: 'williamson', group: 'Other parts of Texas', name: 'Williamson, Burnet & nearby counties', lmha: { name: 'Bluebonnet Trails Community Services', url: 'https://bbtrails.org', crisis: '1-800-841-1255' }, ce: THN },
    { id: 'houston', group: 'Other parts of Texas', name: 'Houston / Harris County', lmha: { name: 'The Harris Center for Mental Health and IDD', url: 'https://www.theharriscenter.org', crisis: '713-970-7000' }, ce: { name: 'Coalition for the Homeless of Houston/Harris County', url: 'https://www.homelesshouston.org' } },
    { id: 'fortbend', group: 'Other parts of Texas', name: 'Fort Bend & nearby counties', lmha: { name: 'Texana Center', url: 'https://www.texanacenter.com', crisis: '1-800-633-5686' }, ce: { name: 'Coalition for the Homeless (serves Fort Bend too)', url: 'https://www.homelesshouston.org' } },
    { id: 'montgomery', group: 'Other parts of Texas', name: 'Montgomery, Walker & Liberty counties', lmha: { name: 'Tri-County Behavioral Healthcare', url: 'https://www.tcbhc.org', crisis: '1-800-659-6994' }, ce: { name: 'Coalition for the Homeless (serves Montgomery too)', url: 'https://www.homelesshouston.org' } },
    { id: 'galveston', group: 'Other parts of Texas', name: 'Galveston & Brazoria counties', lmha: { name: 'The Gulf Coast Center', url: 'https://www.gulfcoastcenter.org', crisis: '1-866-729-3848' }, ce: THN },
    { id: 'dallas', group: 'North Texas', name: 'Dallas, Ellis, Kaufman, Rockwall, Hunt & Navarro counties', lmha: { name: 'North Texas Behavioral Health Authority (NTBHA)', url: 'https://www.ntbha.org', crisis: '1-866-260-8000' }, ce: { name: 'Housing Forward', url: 'https://housingforwardntx.org' } },
    { id: 'collin', group: 'North Texas', name: 'Collin County', lmha: { name: 'LifePath Systems', url: 'https://www.lifepathsystems.org', crisis: '1-877-422-5939' }, ce: { name: 'Housing Forward', url: 'https://housingforwardntx.org' } },
    { id: 'denton', group: 'North Texas', name: 'Denton County', lmha: { name: 'Denton County MHMR', url: 'https://www.dentonmhmr.org', crisis: '1-800-762-0157' }, ce: THN },
    { id: 'sanantonio', group: 'Other parts of Texas', name: 'San Antonio / Bexar County', lmha: { name: 'The Center for Health Care Services', url: 'https://chcsbc.org', crisis: '210-223-7233' }, ce: { name: 'SARAH (South Alamo Regional Alliance for the Homeless)', url: 'https://www.sarahomeless.org' } },
    { id: 'elpaso', group: 'Other parts of Texas', name: 'El Paso', lmha: { name: 'Emergence Health Network', url: 'https://ehn.org', crisis: '915-779-1800' }, ce: { name: 'Ask 2-1-1 for El Paso coordinated entry', url: 'https://www.211texas.org' } },
    { id: 'rgv', group: 'Other parts of Texas', name: 'Rio Grande Valley (Hidalgo, Cameron, Willacy)', lmha: { name: 'Tropical Texas Behavioral Health', url: 'https://www.ttbh.org', crisis: '1-877-289-7199' }, ce: THN },
    { id: 'waco', group: 'Other parts of Texas', name: 'Waco & Heart of Texas region', lmha: { name: 'Heart of Texas Behavioral Health Network', url: 'https://www.hotbhn.org', crisis: '1-866-752-3451' }, ce: THN },
    { id: 'brazos', group: 'Other parts of Texas', name: 'Bryan / College Station & Brazos Valley', lmha: { name: 'MHMR Authority of Brazos Valley', url: 'https://www.mhmrabv.org', crisis: '1-888-522-8262' }, ce: THN },
    { id: 'beaumont', group: 'Other parts of Texas', name: 'Beaumont & Southeast Texas', lmha: { name: 'Spindletop Center', url: 'https://www.spindletopcenter.org', crisis: '1-800-937-8097' }, ce: THN },
    { id: 'lubbock', group: 'Other parts of Texas', name: 'Lubbock & South Plains', lmha: { name: 'StarCare Specialty Health System', url: 'https://www.starcarelubbock.org', crisis: '806-740-1421' }, ce: THN },
    { id: 'amarillo', group: 'Other parts of Texas', name: 'Amarillo & the Panhandle', lmha: { name: 'Texas Panhandle Centers', url: 'https://www.texaspanhandlecenters.org', crisis: '1-800-692-4039' }, ce: THN },
    { id: 'other', group: 'Other parts of Texas', name: 'Somewhere else in Texas / not sure', lmha: { name: 'Find the authority for your county', url: DIRECTORY, crisis: '' }, ce: THN }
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
      opts: [['danger', 'No. {N} may hurt {self} or someone else, or is in a severe crisis'], ['soon', 'Safe for now, but things are getting worse'], ['ok', 'Yes, safe']] },
    { id: 'region', section: 'About', type: 'region',
      q: 'Where in Texas {does} {n} live or want to live?',
      why: 'Most help is run locally. This tells us which mental health center and homeless services office covers that area.' },
    { id: 'housing', section: 'Housing', type: 'one',
      q: 'Where {is} {n} staying right now?',
      why: 'Many housing programs give priority based on the current situation, especially for people who are homeless or leaving a hospital or jail.',
      opts: [['street', 'Outside, in a car, or somewhere not meant for sleeping'], ['shelter', 'In an emergency shelter'], ['couch', 'Temporarily with family or friends (couch-surfing)'], ['inst', 'In a hospital, nursing home, assisted living, psychiatric facility or jail'], ['atrisk', 'In a home, but may lose it soon (eviction, can’t pay rent)'], ['unaffordable', 'In a home, but it is too expensive or not the right support'], ['stable', 'Stable housing, but other help is needed'], ['unsure', 'Not sure']] },
    { id: 'inst', section: 'Housing', type: 'one', show: a => a.housing === 'inst',
      q: 'What kind of place?',
      why: 'Texas has housing programs only for people leaving certain places, for example, state psychiatric hospitals or nursing facilities.',
      opts: [['statehosp', 'A Texas state psychiatric hospital'], ['recentstate', 'Left a state psychiatric hospital in the last 60 days'], ['hosp', 'A private or county hospital / psychiatric unit'], ['nursing', 'A nursing home or rehab facility'], ['alf', 'Assisted living or a personal care (boarding) home'], ['jail', 'Jail or prison'], ['unsure', 'Not sure']] },
    { id: 'age', section: 'About', type: 'one',
      q: 'How old {is} {n}?',
      why: 'Many programs start at a certain age. At 60, Area Agency on Aging services and simpler food benefits begin. At 62, senior apartments open up. At 65, Medicare starts and SSI no longer requires proving a disability.',
      opts: [['65+', '65 or older'], ['62-64', '62 to 64'], ['60-61', '60 to 61'], ['25-59', '25 to 59'], ['18-24', '18 to 24'], ['u18', 'Under 18'], ['unsure', 'Not sure']] },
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
      why: 'Some programs exist specifically for people with repeated hospital stays, crises or jail time. This history can actually help qualify.',
      opts: [['hosp', 'A psychiatric hospital stay'], ['longhosp', 'A long or repeated stay in a state psychiatric hospital'], ['er', 'Many ER visits or mental health crises'], ['jail', 'Arrest, jail or probation'], ['foster', 'Was in foster care as a teen'], ['none', 'None of these']] },
    { id: 'adl', section: 'Health', type: 'many',
      q: '{Does} {n} need help with any everyday things? Choose all that fit.',
      why: 'Needing help at home can qualify {n} for free or low-cost in-home help, meals, assisted living services or medical alert devices. Memory problems also change which doctors and programs fit best.',
      opts: [['personal', 'Bathing, dressing or using the toilet'], ['meals', 'Cooking, shopping or housework'], ['meds', 'Taking medicines correctly'], ['memory', 'Memory loss, confusion or getting lost'], ['falls', 'Walking, falls or getting around'], ['senses', 'Hearing, seeing or using the phone'], ['none', 'None of these']] },
    { id: 'own', section: 'Housing', type: 'one', show: a => ['atrisk', 'unaffordable', 'stable'].includes(a.housing),
      q: 'Who owns the home {n} live{s} in?',
      why: 'Texas homeowners 65+ or with a disability can freeze school taxes, get extra exemptions and even put off paying property taxes. There is also help with repairs and accessibility changes.',
      opts: [['yes', '{N} own{s} it'], ['rent', 'A landlord ({n} rent{s})'], ['family', 'A family member'], ['unsure', 'Not sure']] },
    { id: 'vet', section: 'About', type: 'one',
      q: 'Did {n} ever serve in the military?',
      why: 'Veterans can use VA housing vouchers and benefits that move faster than most programs, even with an other-than-honorable discharge in some cases.',
      opts: [['yes', 'Yes'], ['no', 'No'], ['unsure', 'Not sure']] },
    { id: 'kids', section: 'About', type: 'one',
      q: '{Does} {n} live with or care for children under 18?',
      why: 'Families with children can qualify for extra help like TANF cash aid, WIC and CHIP.',
      opts: [['yes', 'Yes'], ['no', 'No']] },
    { id: 'inc', section: 'Money', type: 'many',
      q: 'Where does {their} money come from now? Choose all that fit.',
      why: 'Some benefits automatically unlock others, for example, in Texas getting SSI usually means automatic Medicaid.',
      opts: [['ss', 'Social Security retirement or survivor (widow/widower) benefits'], ['ssi', 'SSI (Supplemental Security Income)'], ['ssdi', 'SSDI (Social Security Disability)'], ['pension', 'A pension, VA payment or retirement account'], ['work', 'A job (full or part-time)'], ['ui', 'Unemployment benefits'], ['family', 'Help from family or friends'], ['other', 'Something else'], ['none', 'No income right now']] },
    { id: 'amt', section: 'Money', type: 'one',
      q: 'About how much income does {n} have each month?',
      why: 'Most subsidized housing and benefits have income limits. A rough guess is fine.',
      opts: [['lt1', 'Under $1,000'], ['1to2', '$1,000 – $2,000'], ['2to3', '$2,000 – $3,000'], ['gt3', 'More than $3,000'], ['unk', 'Don’t know']] },
    { id: 'assets', section: 'Money', type: 'one',
      q: 'About how much does {n} have in savings, checking and investments?',
      why: 'SSI and Medicaid long-term care have a $2,000 savings limit for one person. The home and one car usually don’t count. If savings are over the limit, there are legal ways to use them (like an ABLE account, a prepaid funeral or home repairs) and still qualify.',
      hint: 'Don’t count the home {n} lives in or one car.',
      opts: [['lt2k', 'Under $2,000'], ['2to10', '$2,000 – $10,000'], ['gt10', 'More than $10,000'], ['unk', 'Don’t know']] },
    { id: 'ssa', section: 'Money', type: 'one', show: a => !(has(a.inc, 'ssi') || has(a.inc, 'ssdi')),
      q: '{Has} {n} applied for disability benefits (SSI or SSDI)?',
      why: 'Disability benefits are steady income for people who can’t work steadily, and often the key to Medicaid and housing.',
      opts: [['never', 'Never applied'], ['pending', 'Applied and waiting to hear'], ['denied', 'Applied and was denied'], ['na', 'Not interested / doesn’t apply']] },
    { id: 'ins', section: 'Money', type: 'many',
      q: 'What health coverage does {n} have? Choose all that fit.',
      why: 'Coverage decides where {n} can get care and medicine, and some programs help pay premiums and copays.',
      opts: [['medicaid', 'Medicaid (including STAR, STAR+PLUS)'], ['medicare', 'Medicare'], ['private', 'Private or job insurance / Marketplace plan'], ['none', 'No insurance'], ['unsure', 'Not sure']] },
    { id: 'work', section: 'Money', type: 'one',
      q: 'Which best describes {their} ability to work?',
      why: 'There are programs that help people work without losing benefits, and benefits for people who can’t work right now.',
      opts: [['support', 'Could work with the right support'], ['later', 'Not now, but would like to someday'], ['unable', 'Not able to work'], ['struggle', 'Working, but struggling to keep the job'], ['lost', 'Recently lost a job'], ['unsure', 'Not sure']] },
    { id: 'press', section: 'Needs', type: 'many',
      q: 'What feels hardest right now? Choose all that fit.',
      why: 'We’ll put help for these first, so you can relieve the biggest pressure quickly.',
      opts: [['rent', 'Paying rent or deposits'], ['utilities', 'Electric, gas or water bills'], ['food', 'Food'], ['meds', 'Cost of medicine'], ['phone', 'Phone or internet'], ['transport', 'Getting to appointments'], ['legal', 'Legal trouble, debt or eviction papers'], ['money', 'Managing money or paperwork'], ['scam', 'Worried someone is taking advantage of {n} (scams, money, neglect)'], ['lonely', 'Loneliness or isolation'], ['caregiver', 'I’m worn out as a caregiver']] }
  ];

  /* ---------- Resources ----------
     cat: housing | crisis | care | money | daily | work | legal | family
     p:   priority (lower = more urgent) used to order the plan
     rule(f, a, r): returns null (hide), or { lvl: 2 good fit | 1 worth checking, why: [reasons] } */
  const R = (o) => o;

  const resources = [
    R({ id: 'crisis', cat: 'crisis', p: 0,
      title: 'Crisis help: 988 and your local crisis team',
      what: 'Call or text 988 any time. Trained counselors answer 24/7 and can send a local mobile crisis team in many areas, which is often a safer option than police for a mental health crisis.',
      why_matters: 'Crisis care first keeps people safe and is often the fastest way into ongoing treatment.',
      how: ['Call or text 988, or chat at 988lifeline.org.', 'Ask whether a mobile crisis outreach team can come out.', 'If anyone is in immediate physical danger, call 911 and say it is a mental health emergency; ask for a CIT-trained officer.'],
      phone: '988', url: 'https://hhs.texas.gov/services/mental-health-substance-use/mental-health-crisis-services', link: 'Texas crisis services',
      local: 'crisis',
      rule: (f, a) => a.safety === 'danger' ? { lvl: 2, why: ['You said {n} may not be safe right now.'] }
        : a.safety === 'soon' ? { lvl: 2, why: ['Things are getting worse, so save these numbers now.'] }
        : { lvl: 1, why: ['Good to keep on hand for anyone living with a mental illness.'] } }),

    R({ id: 'lmha', cat: 'care', p: 1, step: 'Call the local center’s access line (in the details) and ask for an adult mental health screening and housing help.',
      title: 'Your local mental health authority (the “front door”)',
      what: 'Every Texas county is served by a public mental health center. It provides psychiatric care, medication, case management, peer support and is the referral point for most mental-health housing programs. Fees are based on income, so care is low cost or free for many people, insured or not.',
      why_matters: 'Most of the housing programs in this plan (Supportive Housing Rental Assistance, Section 811, HCBS-AMH, Project Access) require a referral from this center. Getting connected is the single most important step.',
      how: ['Call the intake or access line (number below) and say you want an adult mental health screening.', 'Ask: “Can you also screen for housing assistance and case management?”', 'Bring ID, proof of income and any hospital or diagnosis papers if you have them, but don’t wait for paperwork to call.'],
      local: 'lmha', url: DIRECTORY, link: 'Statewide directory of local mental health authorities',
      rule: (f, a) => {
        if (!f.adult && a.age) return { lvl: 1, why: ['Local centers also serve children and teens.'] };
        const w = [];
        if (f.lmha) w.push('{N} {is} already connected. Ask the case manager about every housing program below.');
        else w.push('{N} {is} not yet connected (or you aren’t sure), and this unlocks most other programs.');
        if (f.uninsured) w.push('Services are available without insurance, on a sliding scale.');
        if (f.older60) w.push('Older adults are served too. Mention any medical conditions so care can be coordinated with {their} doctors.');
        if (f.memory) w.push('If memory loss is the main problem, ask for a medical evaluation as well. Dementia is usually treated by doctors, not the mental health center.');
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
      why_matters: 'It is permanent, not temporary: rent stays affordable as long as the person is eligible. People with serious mental illness are one of its target groups.',
      how: ['Ask the local mental health authority case manager to refer {n} to Section 811. Referrals come only through participating agencies.', 'Look at the list of participating properties to see what’s available in your area.', 'Have ID, Social Security card and income proof ready; property managers will screen applications.'],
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
      why_matters: 'A history of hospital stays, crises or jail (which can feel like a barrier) is exactly what qualifies someone here.',
      how: ['Ask the local mental health authority or state hospital social worker for an HCBS-AMH assessment.', 'If {n} {is} in jail, ask the jail’s mental health staff or the local mental health authority about HCBS-AMH referral before release.', 'HHSC decides eligibility after an assessment; you don’t have to already have Medicaid to ask.'],
      url: 'https://hhs.texas.gov/services/mental-health-substance-use/adult-mental-health/adult-mental-health-home-community-based-services', link: 'HHS: HCBS-AMH',
      rule: (f) => {
        if (!f.adult || !f.smiMaybe) return null;
        const w = [];
        if (f.longhosp || f.stateHosp) w.push('Long or repeated state hospital stays are a qualifying history.');
        if (f.er) w.push('Many ER visits or crises is a qualifying history.');
        if (f.jail) w.push('Repeated jail involvement can qualify.');
        if (!w.length && f.hosp) return { lvl: 1, why: ['There was a past psychiatric hospital stay, so it’s worth asking whether {n} meet{s} the criteria.'] };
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
        if (f.stateHosp) return { lvl: 2, why: ['{N} {is} in, or recently left, a Texas state psychiatric hospital.', 'Act soon. Eligibility depends on the 60-day window.'] };
        if (f.nursing) return { lvl: 2, why: ['{N} {is} in a nursing facility, one of the qualifying settings.'] };
        if (f.longhosp) return { lvl: 1, why: ['There have been state hospital stays. If {n} go{es} back in, ask about Project Access before discharge.'] };
        return null;
      } }),

    R({ id: 'ce', cat: 'housing', p: 2, step: 'Call 2-1-1 and ask for a “coordinated entry assessment” for housing.',
      title: 'Coordinated entry: the local homeless services system',
      what: 'Each area has one system that screens people who are homeless and matches them to shelter, rapid rehousing (short-term rent help) and permanent supportive housing (long-term rent help plus services, often prioritizing people with disabilities).',
      why_matters: 'Permanent supportive housing is the strongest long-term option for many people with serious mental illness, and coordinated entry is the only way in. Having a disability usually raises priority.',
      how: ['Call 2-1-1 or the local coalition (below) and ask for a “coordinated entry assessment.”', 'Mention the mental illness diagnosis and any hospital stays. These affect priority.', 'Keep a working phone number on file and check in regularly; people are often dropped when they can’t be reached.'],
      local: 'ce', phone: '2-1-1', url: 'https://www.thn.org', link: 'Texas Homeless Network',
      rule: (f) => {
        if (f.homeless) return { lvl: 2, why: ['{N} {is} currently homeless or couch-surfing.', f.smi ? 'A disabling condition usually raises priority for supportive housing.' : 'Ask how disability affects priority.'] };
        if (f.atRisk) return { lvl: 1, why: ['{N} may lose housing soon. Some areas offer homelessness prevention help.'] };
        if (f.inInst) return { lvl: 1, why: ['Ask the discharge planner to connect to coordinated entry before release so {n} isn’t discharged to the street.'] };
        return null;
      } }),

    R({ id: 'hcv', cat: 'housing', p: 5,
      title: 'Housing Choice Vouchers (Section 8) and Mainstream vouchers',
      what: 'Federal vouchers that let a household rent a private apartment and pay about 30% of income. Mainstream vouchers are set aside for non-elderly adults (18–61) with disabilities. Both are run by local public housing authorities.',
      why_matters: 'Waitlists are long, so getting on several lists early matters. Many housing authorities give preference to people who are homeless, disabled or leaving institutions.',
      how: ['Find every housing authority within a reasonable distance and apply to each one whose waitlist is open.', 'Ask each: “Do you have Mainstream vouchers or a disability or homeless preference?”', 'Update your address and phone with every housing authority whenever they change. Missed letters can drop you from a list.'],
      url: 'https://www.hud.gov/program_offices/public_indian_housing/pha/contacts', link: 'HUD: find Texas housing authorities',
      rule: (f, a) => {
        if (!f.adult) return null;
        if (a.housing === 'stable' && !f.p('rent')) return null;
        const w = [];
        if (f.low) w.push('Income appears to be in the range these vouchers serve.');
        if (f.age1861 && (f.smiMaybe || f.phys || f.idd)) w.push('Mainstream vouchers are set aside for adults 18–61 with disabilities.');
        if (f.homeless) w.push('Many housing authorities give homeless households preference.');
        if (f.older) w.push('Also ask about senior (62+) public housing, which often has shorter waits.');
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
        if (!need) return { lvl: 1, why: ['{N} may be a veteran. VA care and benefits may be available.'] };
        return { lvl: f.vet ? 2 : 1, why: [f.vet ? '{N} {is} a veteran.' : 'You aren’t sure about military service, so it’s worth checking.', 'Housing is needed now.'] };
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
      rule: (f) => f.foster && (f.youngAdult) ? { lvl: 2, why: ['{N} {was} in foster care and is 18–24.'] } : f.foster && f.age1861 ? { lvl: 1, why: ['Was in foster care. Some help continues to age 26.'] } : null }),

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
      why_matters: 'IDD waivers have long interest lists. Getting on them early is essential, even if services are years away.',
      how: ['Contact the local IDD authority and ask to be added to the interest lists for HCS, CLASS and other waivers.', 'Ask for a determination of intellectual disability if one hasn’t been done.'],
      url: 'https://resources.hhs.texas.gov/directories/lidda', link: 'Find your local IDD authority',
      rule: (f) => f.idd ? { lvl: 2, why: ['You mentioned an intellectual or developmental disability.'] } : null }),

    R({ id: 'rent', cat: 'daily', p: 2,
      title: 'Emergency rent, utility and eviction help',
      what: 'Local community action agencies, cities, counties, churches and charities offer one-time help with rent, deposits and past-due bills. TDHCA’s Help for Texans tool finds the provider for your city or county.',
      why_matters: 'Stopping an eviction is far easier (and cheaper) than finding new housing after one.',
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
      what: 'SSI pays up to $994 a month in 2026 to people who are 65 or older, blind or disabled and have very little income or savings. SSDI pays based on past work. In Texas, SSI usually comes with automatic Medicaid, and SSDI brings Medicare after 24 months.',
      why_matters: 'Steady monthly income makes rent possible, qualifies people for most housing programs, and (through Medicaid) pays for psychiatric care and medicine.',
      how: ['Start online at ssa.gov/apply or call 1-800-772-1213. Apply as early as possible. Benefits can depend on the application date.', 'Gather a list of every doctor, hospital and clinic, with dates, plus medications.', 'If {n} {is} homeless or at risk, ask for a SOAR-trained helper (below). It greatly improves approval odds.'],
      phone: '1-800-772-1213', url: 'https://www.ssa.gov/apply', link: 'Apply at SSA',
      rule: (f) => {
        if (f.benefits) return { lvl: 1, why: ['{N} already gets benefits. Check that the amount is right and report changes to avoid overpayments.'] };
        if (f.denied) return null; // handled by the appeal card
        if (!f.adult) return { lvl: 1, why: ['Children with disabilities in low-income families can get SSI too.'] };
        if (f.older65 && !f.someAssets) {
          // SSI counts Social Security dollar for dollar after a $20 disregard, so above ~$1,014/month it usually pays nothing.
          if (f.veryLow || f.noIncome) return { lvl: 2, why: ['At 65 or older, SSI does not require proving a disability, only low income and savings under $2,000.', f.ss ? 'With a small Social Security check, SSI can add money each month, and SSI brings full Medicaid in Texas.' : 'SSI also brings full Medicaid in Texas.'] };
          return { lvl: 1, why: ['At 65+, SSI needs no disability proof. If {their} total income is under about $1,014 a month (2026), a small SSI payment can be added, and it brings full Medicaid.'] };
        }
        const w = [];
        if (f.unable) w.push('{N} {is} not able to work right now.');
        if (f.noIncome) w.push('{N} {has} no steady income.');
        if (f.smi) w.push('Serious mental illness is a common basis for approval.');
        if (f.pending) w.push('Already applied. Keep every appointment and respond to every letter.');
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
        if (f.older65 && !f.veryLow) return null; // at 65+ SSI is based on age, so SOAR's disability help matters less
        if (f.homeless || f.atRisk || f.inInst) return { lvl: 2, why: ['{N} {is} homeless, at risk, or leaving an institution. The group SOAR serves.', f.denied ? 'Especially helpful after a denial.' : 'Strongly improves first-time approval odds.'] };
        return null;
      } }),

    R({ id: 'appeal', cat: 'money', p: 1, step: 'Request an appeal within 60 days of the denial letter. Don’t file a new application.',
      title: 'Appealing a disability denial',
      what: 'Most first SSI/SSDI applications are denied, and many are approved on appeal. You generally have 60 days from the denial letter to request reconsideration or a hearing.',
      why_matters: 'Appealing keeps the original application date (which can mean back pay). Starting a new application usually loses it.',
      how: ['Request an appeal at ssa.gov/benefits/disability/appeal within 60 days of the letter.', 'Get free help: Disability Rights Texas, legal aid, or a SOAR worker.', 'Disability lawyers usually charge nothing upfront; fees are capped by law and paid from back pay.'],
      url: 'https://www.ssa.gov/benefits/disability/appeal.html', link: 'SSA: appeal a decision',
      rule: (f) => f.denied ? { lvl: 2, why: ['{N} {was} denied. An appeal is often the fastest path to approval.'] } : null }),

    R({ id: 'snap', cat: 'daily', p: 4,
      title: 'SNAP food benefits and other help through Your Texas Benefits',
      what: 'SNAP puts money for groceries on a Lone Star Card each month. The same site handles Medicaid, CHIP, TANF and Medicare Savings applications.',
      why_matters: 'Food money frees up cash for rent. People with disabilities can often deduct medical costs and may be exempt from work requirements.',
      how: ['Apply at YourTexasBenefits.com or call 2-1-1 (option 2). If everyone in the home is 60+ or disabled, ask for the simplified TSAP application.', 'Mention the disability and any medical expenses over $35 a month (Medicare premiums, prescriptions, rides to the doctor). For people 60+ or disabled, they raise the benefit.', 'If someone is unable to work because of mental illness, ask how to document an exemption from work rules.'],
      phone: '2-1-1', url: 'https://www.yourtexasbenefits.com', link: 'Your Texas Benefits',
      rule: (f) => {
        const w = [];
        if (f.low) w.push('Income appears to be in SNAP range.');
        if (f.p('food')) w.push('You said food is a struggle.');
        if (f.older60 || f.benefits) w.push('Households where everyone is 60+ or disabled can use the shorter Texas Simplified Application (TSAP) and stay approved for 3 years.');
        if (!w.length && !f.modest) return null;
        return { lvl: w.length ? 2 : 1, why: w.length ? w : ['Worth a quick check.'] };
      } }),

    R({ id: 'medicaid', cat: 'care', p: 4,
      title: 'Health coverage: Medicaid, Marketplace and the “coverage gap”',
      what: 'Texas has not expanded Medicaid, so most adults without children qualify only through SSI or a disability determination. Adults with income above roughly $1,300 a month (single) can get subsidized Marketplace plans, often at very low cost. Below that, people fall into a coverage gap.',
      why_matters: 'Coverage decides whether {n} can keep seeing a psychiatrist and afford medication. If {n} fall{s} in the gap, the local mental health authority, community clinics and county programs fill in.',
      how: ['If applying for SSI, Medicaid usually follows approval. Ask about retroactive coverage for recent bills.', 'Check Marketplace options at HealthCare.gov (open enrollment is usually Nov 1 – Jan 15; losing other coverage allows a special enrollment).', 'If in the gap: use the local mental health authority, a community health center and the county indigent health program (below).'],
      url: 'https://www.healthcare.gov', link: 'HealthCare.gov',
      rule: (f) => f.uninsured || f.insUnsure ? { lvl: 2, why: [f.uninsured ? '{N} {has} no health insurance.' : 'You aren’t sure what coverage {n} {has}.', f.older65 ? 'At 65+, {n} can get Medicare and may also qualify for Medicaid for the Elderly. Call the Area Agency on Aging for free help.' : ''] } : null }),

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
      what: 'For people on Medicare with limited income: Medicare Savings Programs pay the Part B premium ($202.90 a month in 2026, normally taken out of the Social Security check) and the most generous level (QMB) also covers Medicare deductibles and copays. Extra Help lowers prescription drug costs to a few dollars per prescription.',
      why_matters: 'Covering the Part B premium alone puts about $2,400 a year back in {their} pocket. Qualifying for any Medicare Savings Program also qualifies {n} for Extra Help automatically.',
      how: ['Apply for Medicare Savings Programs through YourTexasBenefits.com.', 'Apply for Extra Help at ssa.gov/extrahelp.', 'Free counseling: Texas HICAP (health insurance counseling) through 2-1-1 or your Area Agency on Aging.'],
      url: 'https://www.ssa.gov/extrahelp', link: 'SSA Extra Help',
      rule: (f) => f.medicare || f.ssdi || f.older65 ? { lvl: f.modest ? 2 : 1, why: [f.medicare ? '{N} {has} Medicare.' : f.older65 ? 'At 65+, {n} should be on Medicare and may qualify for help paying for it.' : 'SSDI brings Medicare after 24 months.', f.low ? 'Income looks low enough to qualify.' : 'Income limits are higher than many people expect, so it’s worth applying.'] } : null }),

    R({ id: 'mbi', cat: 'work', p: 7,
      title: 'Medicaid Buy-In: keep Medicaid while working',
      what: 'Texas lets people with disabilities who work buy into Medicaid, with a monthly fee for some, so earning more doesn’t mean losing health care.',
      why_matters: 'Fear of losing Medicaid keeps many people from working. This removes that trade-off.',
      how: ['Apply through YourTexasBenefits.com and ask specifically for Medicaid Buy-In for Adults.', 'You must meet the Social Security definition of disability and have some work income.'],
      url: 'https://hhs.texas.gov/services/health/medicaid-chip/programs/medicaid-buy-adults', link: 'HHS Medicaid Buy-In',
      rule: (f, a) => f.working || a.work === 'support' ? { lvl: 1, why: ['{N} work{s} or want{s} to. This protects health coverage.'] } : null }),

    R({ id: 'able', cat: 'money', p: 8,
      title: 'Texas ABLE account: save without losing benefits',
      what: 'A tax-advantaged savings account for people whose disability began before age 46 (expanded from 26 in 2026). Savings up to $100,000 don’t count against SSI’s $2,000 limit, and family can contribute.',
      why_matters: 'SSI is lost if savings top $2,000. An ABLE account lets {n} (or family) build a cushion for a deposit, car repair or emergency safely.',
      how: ['Open an account at TexasABLE.org.', 'If {n} {doesnt} receive disability benefits, a doctor signs a certification that the disability began before 46.', 'Use it for housing, transportation, education and other qualified costs.'],
      url: 'https://www.texasable.org', link: 'Texas ABLE',
      rule: (f) => (f.benefits || f.smi || f.idd || f.phys) && f.adult ? { lvl: f.ssi ? 2 : 1, why: [f.ssi ? '{N} get{s} SSI, which has a strict $2,000 savings limit.' : 'Lets family help financially without risking benefits.'] } : null }),

    R({ id: 'ceap', cat: 'daily', p: 5,
      title: 'Utility bill help (CEAP) and weatherization',
      what: 'The Comprehensive Energy Assistance Program helps low-income households pay electric and gas bills, with priority for people with disabilities. Local agencies also offer weatherization to lower bills long-term.',
      why_matters: 'Texas summers make power a safety issue. Heat is especially dangerous for people on some psychiatric medicines.',
      how: ['Use TDHCA Help for Texans → “Utility bill payment help,” enter city or county.', 'Tell the utility a household member has a disability; ask about payment plans and medical-necessity protections.'],
      url: 'https://tdhca.texas.gov/help-for-texans', link: 'Help for Texans',
      rule: (f) => f.p('utilities') ? { lvl: 2, why: ['You said utility bills are hard right now.', f.older60 ? 'Households with someone 60+ or disabled get priority.' : ''] } : (f.low && !f.literallyHomeless ? { lvl: 1, why: ['Low income households can qualify' + (f.older60 ? ', and seniors get priority.' : '.')] } : null) }),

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
      how: ['Medicaid members: call the health plan’s ride line (on the back of the card), at least 2 business days ahead.', 'Ask your local transit agency about a reduced-fare card (65+, Medicare card holders and people with disabilities usually qualify) and door-to-door paratransit.', 'The Area Agency on Aging can also arrange rides for people 60+.'],
      url: 'https://hhs.texas.gov/services/health/medicaid-chip/programs/medical-transportation-program', link: 'Medicaid transportation',
      rule: (f) => f.p('transport') || f.falls ? { lvl: f.p('transport') ? 2 : 1, why: [f.p('transport') ? 'You said getting to appointments is hard.' : 'Trouble walking makes getting around harder.', f.medicaid ? 'Medicaid covers rides.' : 'Ask about reduced fares and door-to-door paratransit.'] } : null }),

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
      why_matters: 'Applying quickly matters. Benefits usually begin from the week you apply.',
      how: ['Apply at twc.texas.gov or call 800-939-6631.', 'Request payment every two weeks and keep a log of work searches.'],
      phone: '800-939-6631', url: 'https://www.twc.texas.gov/jobseekers/applying-unemployment-benefits', link: 'TWC unemployment',
      rule: (f) => f.lostJob ? { lvl: 2, why: ['{N} recently lost a job.'] } : null }),

    R({ id: 'vita', cat: 'money', p: 9,
      title: 'Free tax filing and the Earned Income Tax Credit',
      what: 'IRS-certified volunteers (VITA) file taxes free for people with modest income and make sure credits like the EITC are claimed.',
      why_matters: 'The EITC can be worth hundreds or thousands of dollars to low-wage workers, and it doesn’t count against SSI for 12 months.',
      how: ['Call 2-1-1 or search “VITA” on irs.gov to find a free site near you.'],
      url: 'https://www.irs.gov/individuals/free-tax-return-preparation-for-qualifying-taxpayers', link: 'IRS free tax help',
      rule: (f) => f.working ? { lvl: 1, why: ['{N} {has} work income.'] } : null }),

    R({ id: 'va', cat: 'money', p: 5,
      title: 'VA disability compensation, pension and health care',
      what: 'Veterans may get monthly VA disability payments (including for PTSD and other mental health conditions connected to service), a needs-based pension, and VA mental health care. Wartime veterans 65+ (and surviving spouses) who need help with daily activities can add Aid & Attendance to the pension, which helps pay for in-home care or assisted living.',
      why_matters: 'VA payments can be much higher than SSI and don’t have SSI’s savings limit.',
      how: ['Get free help from a Texas Veterans Commission claims counselor (tvc.texas.gov) or a county veterans service officer.', 'The Veterans Crisis Line is 988, then press 1.'],
      url: 'https://www.tvc.texas.gov', link: 'Texas Veterans Commission',
      rule: (f) => f.vetMaybe ? { lvl: f.vet ? 2 : 1, why: [f.vet ? '{N} {is} a veteran.' : 'There may have been military service, so it’s worth checking.', (f.older65 || f.adl) ? 'Aid & Attendance may help pay for care at home or in assisted living.' : ''] } : null }),

    R({ id: 'payee', cat: 'legal', p: 7,
      title: 'Help managing money: representative payee and money management',
      what: 'Social Security can appoint a family member or organization as representative payee to receive benefits and pay rent and bills first. Many local mental health centers and nonprofits offer money management help.',
      why_matters: 'Making sure rent is paid first protects housing when symptoms make budgeting hard.',
      how: ['Contact Social Security about becoming a representative payee (ssa.gov/payee).', 'Ask the local mental health center case manager about money management services.'],
      url: 'https://www.ssa.gov/payee', link: 'SSA representative payee',
      rule: (f) => f.p('money') ? { lvl: 2, why: ['You said managing money or paperwork is hard.'] } : (f.benefits ? { lvl: 1, why: ['An option if managing benefits becomes hard.'] } : null) }),

    R({ id: 'sdm', cat: 'legal', p: 8,
      title: 'Planning ahead: supported decision-making and a mental health declaration',
      what: 'Texas has free forms that let a trusted person help without going to court: a Medical Power of Attorney, a Statutory Durable Power of Attorney (for money), a Supported Decision-Making Agreement, a Directive to Physicians, and a Declaration for Mental Health Treatment that records treatment wishes for a future crisis.',
      why_matters: 'Guardianship removes rights and is costly. These tools keep {n} in control while letting you help, and they make crises easier to navigate.',
      how: ['Sign these while {n} can still understand them. Once capacity is lost, the only option may be court guardianship.', 'Free help for people 60+: Legal Hotline for Texans, 1-800-622-2520 (option 3). Templates and guidance: Disability Rights Texas.', 'Give copies to doctors, the hospital, and family.'],
      url: 'https://disabilityrightstx.org', link: 'Disability Rights Texas',
      rule: (f, a) => {
        const urgent = f.memory || f.p('money') || f.older65;
        const w = [a.who !== 'self' ? 'Lets you help without taking away {their} rights.' : 'Puts your wishes in writing for a future crisis.'];
        if (f.memory) w.unshift('With memory problems, signing these soon matters. They must be signed while {n} can understand them.');
        return { lvl: urgent ? 2 : 1, why: w };
      } }),

    R({ id: 'legal', cat: 'legal', p: 4,
      title: 'Free legal help: eviction, benefits, fair housing',
      what: 'Disability Rights Texas protects the rights of people with disabilities (including denied services and housing discrimination). Legal aid organizations handle evictions, benefits appeals, debt and record-clearing for free.',
      why_matters: 'Landlords must make reasonable accommodations for disability, for example, reconsidering a denial caused by a past eviction or record linked to illness. Legal help can stop an eviction.',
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
      why_matters: 'Many families avoid work out of fear of losing benefits. Usually, working leaves people better off. Counselors show the real numbers.',
      how: ['Call the Ticket to Work helpline: 1-866-968-7842.', 'Ask for a WIPA benefits counselor before starting or changing a job.', 'Report earnings to Social Security every month to avoid overpayments.'],
      phone: '1-866-968-7842', url: 'https://choosework.ssa.gov', link: 'Ticket to Work',
      rule: (f) => f.benefits && f.canWork ? { lvl: 2, why: ['{N} get{s} disability benefits and could work.'] } : (f.pending && f.canWork ? { lvl: 1, why: ['Useful once benefits are approved.'] } : null) }),

    R({ id: 'clubhouse', cat: 'work', p: 9,
      title: 'Clubhouses and peer support',
      what: 'Clubhouses are community centers where members with mental illness work side by side with staff, build skills and get help with jobs, housing and benefits. Local mental health centers and peer-run groups also offer peer support from people with lived experience.',
      why_matters: 'Connection and daily structure reduce isolation (a major driver of relapse) and many clubhouses run transitional employment programs.',
      how: ['Search for a Texas clubhouse at clubhouse-intl.org.', 'Ask the local mental health center about peer support specialists.'],
      url: 'https://clubhouse-intl.org', link: 'Clubhouse International',
      rule: (f) => f.adult && f.smiMaybe ? { lvl: 1, why: ['Community, structure and job support.'] } : null }),

    R({ id: 'nami', cat: 'family', p: 5,
      title: 'NAMI Texas: classes and support for families',
      what: 'Free programs including Family-to-Family (an 8-week class for loved ones), family support groups and the NAMI HelpLine for questions about services.',
      why_matters: 'Families who understand the illness and the system can advocate better and are less likely to burn out.',
      how: ['Find your local NAMI affiliate at namitexas.org.', 'NAMI HelpLine: 1-800-950-6264 (weekdays) or text “helpline” to 62640.'],
      phone: '1-800-950-6264', url: 'https://namitexas.org', link: 'NAMI Texas',
      rule: (f, a) => a.who !== 'self' ? { lvl: 2, why: ['Support for you, the person helping.'] } : { lvl: 1, why: ['Peer support groups for people living with mental illness.'] } }),

    R({ id: 'respite', cat: 'family', p: 6,
      title: 'Caregiver respite and support',
      what: 'Take Time Texas connects caregivers with respite (short breaks while someone else provides care) and caregiver support resources.',
      why_matters: 'You can’t pour from an empty cup. Caregiver burnout is common and treatable.',
      how: ['Search respite options at taketimetexas.org.', 'Ask the local mental health center about family support and respite.', 'Your own doctor or an employee assistance program can help with your stress too.'],
      url: 'https://www.taketimetexas.org', link: 'Take Time Texas',
      rule: (f, a) => f.p('caregiver') ? { lvl: 2, why: ['You said you are worn out.'] } : (a.who === 'loved' ? { lvl: 1, why: ['Taking care of yourself helps you keep helping.'] } : null) }),

    /* ===== Older adults ===== */
    R({ id: 'aging', cat: 'care', p: 1, step: 'Call the Aging & Disability Resource Center (in the details) and ask for a free benefits check-up and help at home.',
      title: 'Area Agency on Aging & Aging and Disability Resource Center',
      what: 'Free, local help for people 60+ and adults with disabilities (and their caregivers): benefits counseling, including Medicare help from certified counselors; in-home help, home-delivered meals and rides; caregiver support and respite; legal assistance; and help applying for Medicaid long-term care.',
      why_matters: 'One call reaches someone whose whole job is finding every benefit an older adult qualifies for, and they can fill out applications with you.',
      how: ['Call and say: “I’m helping an older adult with a mental illness. Can we get a benefits check-up and an assessment for help at home?”', 'Ask for a benefits counselor to review Medicare, Medicare Savings Programs, Extra Help and SNAP together.', 'Ask about caregiver support and respite for you.'],
      local: 'aging', phone: '1-855-937-2372', url: 'https://www.hhs.texas.gov/services/aging/long-term-care/aging-disability-resource-centers', link: 'Texas Aging & Disability Resource Centers',
      rule: (f, a) => {
        if (f.older60) return { lvl: 2, why: ['{N} {is} 60 or older, so these services are free.', f.adl ? 'Can arrange help with the everyday tasks you mentioned.' : 'Can screen for every benefit at once.'] };
        if (f.adl && f.adult) return { lvl: 2, why: ['The resource center also serves adults of any age with disabilities who need help at home.'] };
        if (a.who === 'loved' && f.adult) return { lvl: 1, why: ['Caregiver support for family members.'] };
        return null;
      } }),

    R({ id: 'starplus', cat: 'housing', p: 2, step: 'Ask the resource center or YourTexasBenefits about Medicaid for the Elderly and STAR+PLUS help at home.',
      title: 'Medicaid help at home or in assisted living (STAR+PLUS)',
      what: 'Texas Medicaid for adults 65+ or with disabilities, delivered through STAR+PLUS health plans. It can pay for a personal attendant at home, adult day care, home changes like grab bars, respite for caregivers, and, through the STAR+PLUS Home and Community-Based Services program, care services in an assisted living facility or adult foster home for people who would otherwise need a nursing home. In 2026 the income limit for this level of care is about $2,982 a month; people with more income can still qualify by setting up a Qualified Income Trust (“Miller trust”).',
      why_matters: 'This is how many older adults with mental illness get daily help without moving to a nursing home. Medicaid pays for care services, not rent and meals in assisted living, so SSI or Social Security covers room and board.',
      how: ['Apply for Medicaid at YourTexasBenefits.com (choose help for people 65+ or with disabilities), or ask the resource center to help.', 'If {n} already has Medicaid, call the STAR+PLUS health plan and ask for a service coordinator and an assessment for attendant care.', 'If {n} isn’t on Medicaid yet, ask to be put on the STAR+PLUS HCBS interest list now. Waits can be long.', 'Income over the limit? Ask the Legal Hotline (60+: 1-800-622-2520) about a Qualified Income Trust before giving up.'],
      url: 'https://hhs.texas.gov/services/disability/how-pay-services', link: 'HHS: how to pay for long-term services',
      rule: (f) => {
        if (!f.adult) return null;
        if (!(f.older65 || f.benefits || f.smi || f.phys || f.idd)) return f.adl ? { lvl: 1, why: ['Help at home may be available if {n} has a disability.'] } : null;
        const w = [];
        if (f.adlCare || f.memory) w.push('{N} needs help with everyday tasks, which is the kind of care STAR+PLUS pays for.');
        if (f.alf || f.nursing) w.push('Can help pay for care in assisted living instead of a nursing home.');
        if (f.medicaid) w.push('{N} already {has} Medicaid, so ask the health plan for a service coordinator.');
        if (f.higherInc) w.push('Income may be above the limit. A Qualified Income Trust can fix that.');
        if (!w.length) return f.older65 ? { lvl: 1, why: ['Worth knowing about if {n} starts needing help at home.'] } : null;
        return { lvl: 2, why: w };
      } }),

    R({ id: 'senhousing', cat: 'housing', p: 3, step: 'Search HUD’s Resource Locator for “Elderly” apartments near you and call to get on their waiting lists.',
      title: 'Senior apartments: HUD Section 202 and senior affordable housing',
      what: 'Section 202 buildings are for very low-income households with someone 62 or older; rent is usually about 30% of income, and many have a service coordinator who connects residents to help. There are also senior public housing and income-restricted 55+/62+ apartments built with tax credits.',
      why_matters: 'Senior housing waitlists are often much shorter than general voucher lists, and the on-site service coordinator is extra support for someone with a mental illness.',
      how: ['Search HUD’s Resource Locator (choose “Elderly” housing) and TDHCA’s apartment finder.', 'Call each property, ask about the waitlist, and apply to several at once.', 'Ask whether the building has a service coordinator.', 'If a past eviction or record is a problem, ask for a reasonable accommodation.'],
      url: 'https://resources.hud.gov', link: 'HUD Resource Locator',
      rule: (f, a) => {
        if (!f.older) return f.older60 && a.housing !== 'stable' ? { lvl: 1, why: ['Some senior apartments accept residents from age 55; most Section 202 buildings start at 62.'] } : null;
        if (a.housing === 'stable' && !f.p('rent')) return { lvl: 1, why: ['A future option if housing becomes too costly.'] };
        return { lvl: 2, why: ['{N} {is} 62 or older.', f.low ? 'Income appears to be in range for very low-income senior housing.' : 'Income limits vary by building. Ask each one.'] };
      } }),

    R({ id: 'alf', cat: 'housing', p: 4,
      title: 'Choosing assisted living, a personal care home or a nursing home safely',
      what: 'Licensed assisted living facilities provide housing, meals and help with daily care. Texas also has unlicensed “boarding homes” and personal care homes, some good, some dangerous. The state’s Long-Term Care Provider Search shows licensed facilities with inspection results, and the Long-Term Care Ombudsman is a free advocate for residents.',
      why_matters: 'Older adults with mental illness are at real risk in unlicensed homes that take their whole check. Checking the license and inspection history protects {n}.',
      how: ['Look up any facility in the Long-Term Care Provider Search before moving in.', 'Ask: Is Medicaid (STAR+PLUS) accepted? Who manages medicines? How do you handle mental health needs?', 'Contact the Long-Term Care Ombudsman (ltco.texas.gov) for free help with problems in a facility.', 'Report abuse, neglect or exploitation to the Texas Abuse Hotline: 1-800-252-5400.'],
      url: 'https://apps.hhs.texas.gov/LTCSearch/', link: 'Long-Term Care Provider Search',
      rule: (f) => {
        if (f.alf || f.nursing) return { lvl: 2, why: ['{N} {is} in, or may move to, a care facility.'] };
        if ((f.older65 || f.older) && (f.adlCare || f.memory)) return { lvl: 2, why: ['Needing daily help may mean considering assisted living. This keeps the choice safe.'] };
        if (f.older65) return { lvl: 1, why: ['Good to know before you need it.'] };
        return null;
      } }),

    R({ id: 'ssret', cat: 'money', p: 4,
      title: 'Social Security retirement, spousal and survivor benefits',
      what: 'Retirement benefits can start at 62 (reduced) or later (larger). People can also collect on a current, former (married 10+ years) or deceased spouse’s record, sometimes a larger check than their own.',
      why_matters: 'Many older adults with a history of mental illness have short work records and don’t realize a spouse’s or ex-spouse’s record could pay more. And if an SSI or SSDI application is pending, the right order of applying matters.',
      how: ['Call Social Security at 1-800-772-1213 and ask: “Can you check every record {n} could be paid on, own, spouse, ex-spouse and survivor?”', 'Get a free benefits counselor through the Area Agency on Aging before deciding when to claim.', 'Bring marriage and divorce papers and the spouse’s Social Security number if available.'],
      phone: '1-800-772-1213', url: 'https://www.ssa.gov/benefits/retirement/', link: 'SSA retirement benefits',
      rule: (f) => {
        if (!f.older) return null;
        if (f.ss) return { lvl: 1, why: ['Already gets Social Security. Ask whether a spouse’s or survivor record would pay more.'] };
        return { lvl: 2, why: ['{N} {is} 62 or older and doesn’t list Social Security income yet.'] };
      } }),

    R({ id: 'medicaremh', cat: 'care', p: 5,
      title: 'Getting the most from Medicare for mental health',
      what: 'Medicare covers psychiatrists, psychologists, clinical social workers and (since 2024) licensed professional counselors and marriage and family therapists; telehealth therapy; intensive outpatient and partial hospitalization programs; and inpatient psychiatric care (with a 190-day lifetime limit in freestanding psychiatric hospitals, but not in general hospitals). People with both Medicare and Medicaid can change plans more often and may choose a Dual Special Needs Plan (D-SNP) that coordinates both.',
      why_matters: 'Picking a plan whose network includes {their} psychiatrist and medicines can save hundreds of dollars and avoid gaps in care.',
      how: ['Every year between October 15 and December 7, compare plans at Medicare.gov. Check that doctors and every medicine are covered.', 'Get free, unbiased plan help from the Area Agency on Aging’s benefits counselors (HICAP).', 'Medicare: 1-800-633-4227.'],
      phone: '1-800-633-4227', url: 'https://www.medicare.gov/coverage/mental-health-substance-use-disorder', link: 'Medicare mental health coverage',
      rule: (f) => f.medicare || f.older65 ? { lvl: f.medicare && f.smiMaybe ? 2 : 1, why: [f.medicare ? '{N} {has} Medicare.' : 'At 65+, Medicare is {their} main coverage.', f.medicaid ? 'With Medicare and Medicaid both, a Dual Special Needs Plan may fit best.' : ''] } : null }),

    R({ id: 'meals', cat: 'daily', p: 4,
      title: 'Home-delivered meals and senior meal sites',
      what: 'Meals on Wheels and Area Agency on Aging programs deliver hot meals to people who are homebound and can’t easily cook, and run lunch programs at senior centers. A daily visit from a driver is also a safety check.',
      why_matters: 'Good nutrition affects mood, medication and memory, and the daily visit means someone notices if {n} is in trouble.',
      how: ['Call the Area Agency on Aging or local Meals on Wheels to ask for an assessment.', 'Ask about senior center lunches if {n} can get out, they also ease loneliness.'],
      local: 'meals', url: 'https://www.mealsonwheelsamerica.org/find-meals', link: 'Find Meals on Wheels',
      rule: (f) => {
        if (f.adlMeals) return { lvl: 2, why: ['{N} needs help with cooking or shopping.'] };
        if ((f.older60 || f.adl) && (f.p('food') || f.adlCare || f.memory)) return { lvl: 2, why: [f.p('food') ? 'You said food is a struggle.' : 'Help with everyday tasks often includes meals.'] };
        if (f.older60) return { lvl: 1, why: ['Available to people 60+.'] };
        return null;
      } }),

    R({ id: 'dementia', cat: 'care', p: 3,
      title: 'Memory loss and dementia: get a full evaluation and support',
      what: 'Confusion in an older adult can come from dementia, but also from depression, medication side effects, infections, or untreated illness, many of which are treatable. A primary care doctor, geriatrician, neurologist or geriatric psychiatrist can evaluate it. The Alzheimer’s Association runs a free 24/7 helpline for families.',
      why_matters: 'Knowing whether symptoms come from dementia, mental illness or both changes the right treatment, the right housing and which programs pay, and a diagnosis can qualify {n} for memory care support.',
      how: ['Ask {their} doctor for a cognitive evaluation and a review of all medicines.', 'Call the Alzheimer’s Association 24/7 Helpline: 1-800-272-3900.', 'Sign powers of attorney soon (see Legal help & planning).'],
      phone: '1-800-272-3900', url: 'https://www.alz.org/help-support', link: 'Alzheimer’s Association',
      rule: (f) => f.memory ? { lvl: 2, why: ['You mentioned memory loss or confusion.'] } : null }),

    R({ id: 'senses', cat: 'daily', p: 7,
      title: 'Free phones and devices for hearing, vision or speech difficulties',
      what: 'Texas’s Specialized Telecommunications Assistance Program (STAP) gives vouchers for amplified phones, captioned phones and other devices to people with hearing, vision, speech or mobility difficulties. The Texas Talking Book Program mails free audiobooks and players to people who can’t read regular print.',
      why_matters: 'Being able to hear the phone and read letters is how {n} keeps appointments, benefits and housing offers.',
      how: ['Apply for a STAP voucher through Texas HHS (ask the resource center for help).', 'Sign up for Talking Books at tsl.texas.gov/tbp.', 'Ask any program for large-print letters or a phone call instead of mail. It’s a reasonable accommodation.'],
      url: 'https://www.tsl.texas.gov/tbp', link: 'Texas Talking Book Program',
      rule: (f) => f.senses ? { lvl: 2, why: ['You mentioned trouble hearing, seeing or using the phone.'] } : null }),

    R({ id: 'proptax', cat: 'money', p: 5,
      title: 'Property tax relief for homeowners 65+ or with a disability',
      what: 'Texas homeowners 65 or older or with a disability get an extra school-tax exemption on top of the homestead exemption every homeowner gets (Texas voters raised both in 2025), a ceiling that freezes school taxes, and the right to defer (put off) property taxes on the home for as long as they live there. Many cities and counties add their own senior exemptions.',
      why_matters: 'The tax freeze and deferral can keep an older adult in a paid-off home instead of losing it to taxes, often the cheapest housing they’ll ever have.',
      how: ['Apply with the county appraisal district. There’s no fee, and you can apply as soon as {n} turns 65 or qualifies for disability.', 'If taxes are past due, ask the appraisal district about a tax deferral affidavit before any foreclosure.', 'For repairs or accessibility changes, ask the Area Agency on Aging and TDHCA (Help for Texans) about home repair programs.'],
      url: 'https://comptroller.texas.gov/taxes/property-tax/exemptions/age65older-disabled-faq.php', link: 'Texas Comptroller: 65+ and disabled exemptions',
      rule: (f) => f.owns ? { lvl: (f.older65 || f.benefits || f.smi) ? 2 : 1, why: ['{N} own{s} {their} home.', f.older65 ? 'At 65+, {n} qualifies by age alone.' : 'A disability under Social Security rules also qualifies.'] } : null }),

    R({ id: 'protect', cat: 'legal', p: 3,
      title: 'Protection from scams, financial exploitation and neglect',
      what: 'Adult Protective Services investigates abuse, neglect and financial exploitation of people 65+ and adults with disabilities. Banks can add a “trusted contact.” AARP’s Fraud Watch helpline is free for anyone.',
      why_matters: 'Older adults with mental illness are targeted by scammers and sometimes by people close to them. Acting early can recover money and prevent housing loss.',
      how: ['Report suspected abuse, neglect or exploitation: Texas Abuse Hotline 1-800-252-5400 or txabusehotline.org (call 911 if there’s immediate danger).', 'AARP Fraud Watch Network helpline: 1-877-908-3360.', 'Ask {their} bank to add you as a trusted contact and to set up alerts.', 'Consider a representative payee or power of attorney (see this section).'],
      phone: '1-800-252-5400', url: 'https://www.txabusehotline.org', link: 'Texas Abuse Hotline',
      rule: (f) => f.p('scam') ? { lvl: 2, why: ['You’re worried someone may be taking advantage of {n}.'] } : ((f.older65 && (f.memory || f.p('money'))) ? { lvl: 1, why: ['Memory or money-management problems raise the risk of scams.'] } : null) }),

    R({ id: 'seniorlegal', cat: 'legal', p: 5,
      title: 'Free legal advice for Texans 60+',
      what: 'The Legal Hotline for Texans (Texas Legal Services Center) gives free phone advice to people 60 and older on wills and powers of attorney, consumer debt and scams, and to anyone on Medicaid, Medicare and long-term care questions.',
      why_matters: 'A free lawyer can answer the questions that decide benefits (like Qualified Income Trusts, spend-down, and protecting a home) before costly mistakes.',
      how: ['Call 1-800-622-2520 and choose option 3.'],
      phone: '1-800-622-2520', url: 'https://www.tlsc.org/seniors', link: 'Legal Hotline for Texans 60+',
      rule: (f) => f.older60 ? { lvl: (f.p('legal') || f.p('scam') || f.p('money') || f.someAssets || f.owns) ? 2 : 1, why: ['{N} {is} 60 or older.'] } : null }),

    R({ id: 'checkup', cat: 'money', p: 6,
      title: 'BenefitsCheckUp: a full benefits screening for older adults',
      what: 'A free screening tool from the National Council on Aging that checks hundreds of federal, state and local programs for people 55+ (including Texas-specific ones) and prints application forms.',
      why_matters: 'The average older adult leaves benefits unclaimed. A second screening catches anything this guide doesn’t cover.',
      how: ['Go to benefitscheckup.org and enter the ZIP code, or ask the Area Agency on Aging to do it with you.'],
      url: 'https://benefitscheckup.org', link: 'BenefitsCheckUp',
      rule: (f) => f.older60 ? { lvl: 1, why: ['Catches local programs that change often.'] } : null }),

    R({ id: 'lonely', cat: 'family', p: 6,
      title: 'Loneliness and isolation: friendly calls and senior centers',
      what: 'The Friendship Line is a free 24/7 call line for people 60+ and adults with disabilities who feel lonely or depressed, staff also make regular check-in calls. Senior centers offer meals, activities and company.',
      why_matters: 'Isolation worsens depression and memory and is linked to hospital stays. Regular contact is protective.',
      how: ['Friendship Line: 1-800-971-0016 (24/7).', 'Ask the Area Agency on Aging about senior centers and telephone reassurance programs nearby.', 'Clubhouses and peer support groups also welcome older adults.'],
      phone: '1-800-971-0016', url: 'https://www.ioaging.org/services/friendship-line', link: 'Friendship Line',
      rule: (f) => f.p('lonely') ? { lvl: 2, why: ['You mentioned loneliness or isolation.'] } : (f.older60 ? { lvl: 1, why: ['Extra connection helps protect mental health.'] } : null) }),

    /* ===== Tarrant County only ===== */
    R({ id: 't-jps', cat: 'care', p: 4, only: 'tarrant',
      title: 'JPS Connection (Tarrant County residents)',
      what: 'JPS Health Network’s financial assistance program for Tarrant County residents with low income: reduced-cost or free care at JPS hospitals and clinics, including psychiatric services. A track for people with Medicare (income under 250% of the poverty level) helps with costs Medicare doesn’t cover.',
      why_matters: 'Fills the gaps for uninsured residents and lowers out-of-pocket costs for people on Medicare.',
      how: ['Call a JPS financial counselor: 817-702-1001.', 'Bring ID, proof of Tarrant County address and proof of income.', 'You can apply during a visit or up to 90 days after.'],
      phone: '817-702-1001', url: 'https://jpshealthnet.org/financial-resources/jps-connection', link: 'JPS Connection',
      rule: (f) => (f.uninsured || f.insUnsure || f.p('meds') || (f.medicare && f.modest)) ? { lvl: 2, why: [f.uninsured ? 'Without insurance, JPS Connection is the county’s safety net.' : f.medicare ? 'Can help with costs Medicare leaves behind.' : 'Lowers the cost of care and medicine.'] } : null }),

    R({ id: 't-housing', cat: 'housing', p: 5, only: 'tarrant',
      title: 'Tarrant County housing authorities',
      what: 'Three main housing authorities serve the area: Fort Worth Housing Solutions (Fort Worth), the Arlington Housing Authority (Arlington), and the Tarrant County Housing Assistance Office (most other cities, and runs a Mainstream voucher program for non-elderly adults with disabilities). Their voucher waitlists open rarely and briefly.',
      why_matters: 'Because lists open only now and then, signing up for alerts from all three is the only way not to miss a window.',
      how: ['Check each website and sign up for waitlist notices; apply to all three when lists open.', 'Ask Fort Worth Housing Solutions about senior and disabled public housing communities, which may have separate lists.', 'Never pay anyone to apply. Real applications are free and only through the housing authority.'],
      url: 'https://www.tarrantcountytx.gov/en/housing-assistance-office/apply-for-housing/waiting-list-information.html', link: 'Tarrant County Housing Assistance Office',
      extra: [['Fort Worth Housing Solutions', 'https://fwhs.org'], ['Arlington Housing Authority', 'https://www.arlingtontx.gov/City-Services/Housing/Housing-Choice-Voucher-Program']],
      rule: (f, a) => f.adult && (a.housing !== 'stable' || f.p('rent')) ? { lvl: f.low ? 2 : 1, why: ['Local voucher and public housing options for Tarrant County.'] } : null }),

    R({ id: 't-ride', cat: 'daily', p: 6, only: 'tarrant',
      title: 'Trinity Metro reduced fares and ACCESS door-to-door rides',
      what: 'Trinity Metro offers about half-price fares to people 65+, Medicare card holders, people with disabilities and veterans, and ACCESS / On-Demand Paratransit door-to-door rides for people whose disability keeps them from using the bus.',
      why_matters: 'Reliable rides keep {n} connected to the doctor, pharmacy and mental health center.',
      how: ['Call Trinity Metro at 817-215-8600 to get a reduced-fare ID and an ACCESS application.', 'A doctor or professional may need to complete part of the ACCESS application.'],
      phone: '817-215-8600', url: 'https://ridetrinitymetro.org/services/access/', link: 'Trinity Metro ACCESS',
      rule: (f) => (f.p('transport') || f.falls || f.older65) ? { lvl: (f.p('transport') || f.falls) ? 2 : 1, why: [f.older65 ? 'At 65+, {n} qualifies for reduced fares.' : 'Help getting to appointments.'] } : null }),

    R({ id: 't-tax', cat: 'money', p: 5, only: 'tarrant',
      title: 'Tarrant Appraisal District: 65+ and disability exemptions',
      what: 'Apply for the over-65 or disability homestead exemption, school-tax ceiling and tax deferral with the Tarrant Appraisal District.',
      why_matters: 'There is no fee, and the exemption can be applied the year {n} turns 65.',
      how: ['Apply at tad.org or call an exemptions specialist at 817-284-4063.'],
      phone: '817-284-4063', url: 'https://tad.org/applying-for-a-homestead-exemption', link: 'TAD homestead exemptions',
      rule: (f) => f.owns ? { lvl: 2, why: ['{N} own{s} a home in Tarrant County.'] } : null }),

    R({ id: 't-help', cat: 'daily', p: 5, only: 'tarrant',
      title: 'Fort Worth Community Action Partners & Tarrant Area Food Bank',
      what: 'Community Action Partners helps low-income Tarrant County households with utility bills, rent, water bills and case management. Tarrant Area Food Bank supplies pantries and mobile markets across the county.',
      why_matters: 'Local, quick help with the bills and groceries that squeeze a fixed income.',
      how: ['Check Community Action Partners’ required documents and apply (fortworthtexas.gov/CAP).', 'Find a pantry or mobile market near you at tafb.org.'],
      url: 'https://fortworthtexas.gov/CAP', link: 'Community Action Partners',
      extra: [['Tarrant Area Food Bank', 'https://tafb.org']],
      rule: (f) => (f.p('utilities') || f.p('food') || f.p('rent')) ? { lvl: 2, why: ['Local help with the bills you mentioned.'] } : (f.low ? { lvl: 1, why: ['Local help for households with low income.'] } : null) }),

    R({ id: 't-nami', cat: 'family', p: 6, only: 'tarrant',
      title: 'NAMI Tarrant County',
      what: 'The local NAMI affiliate runs free family classes, support groups and education on navigating Tarrant County’s mental health system.',
      why_matters: 'Local families know which doors open fastest here.',
      how: ['Find classes and groups at namitarrant.org.'],
      url: 'https://namitarrant.org', link: 'NAMI Tarrant County',
      rule: (f, a) => a.who !== 'self' ? { lvl: 1, why: ['Local support for families.'] } : { lvl: 1, why: ['Local peer support groups.'] } }),

    R({ id: '211', cat: 'daily', p: 9,
      title: '2-1-1 Texas: one number for local help',
      what: 'Free, confidential information and referral for rent, utilities, food, shelter, mental health and more. Run by the state, 24/7.',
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
    ['income', 'Proof of income (benefit letter, pay stubs), or a statement of no income', ''],
    ['med', 'List of doctors, hospitals and clinics with dates; list of medicines', 'This is the heart of an SSI/SSDI application.'],
    ['dx', 'Any letter or record showing the diagnosis', 'The local mental health center can provide one after intake.'],
    ['dis', 'Hospital or jail discharge papers', ''],
    ['lease', 'Current lease, eviction notice, or letter from where {n} {is} staying', ''],
    ['dd214', 'DD-214 (military discharge papers)', 'For veterans; the VA can request it.', f => f.vetMaybe],
    ['ins', 'Insurance cards (Medicaid, Medicare, any supplement or drug plan)', ''],
    ['award', 'Social Security award letter (shows the monthly amount)', 'Get a copy at ssa.gov/myaccount or by calling 1-800-772-1213.', f => f.benefits || f.ss || f.older],
    ['bank', 'Last 3 months of bank statements', 'Medicaid long-term care and SSI check savings.', f => f.older60 || f.benefits],
    ['deed', 'Property tax statement or deed for the home', '', f => f.owns],
    ['poa', 'Any power of attorney, guardianship or advance directive papers', '', f => f.older60 || f.memory],
    ['meds', 'A current list of all medicines and doses (or a bag with every bottle)', 'Bring it to every appointment. It prevents dangerous interactions.', f => f.older60 || f.medsHelp]
  ];

  return { questions, regions, resources, cats, docs, facts, has, DIRECTORY, AGING };
})();
