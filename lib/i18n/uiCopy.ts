import type { Language } from '@/types/diagnostic';

export const uiCopy = {
  en: {
    nav: {
      examBadge: 'CSE 2027',
      testHub: 'Test Hub',
      weeklyPulse: 'Weekly Pulse',
      mistakeVault: 'Mistake Vault',
      sampleReport: 'Sample Report',
      pricing: 'Pricing',
      signIn: 'Sign In',
      account: 'Account',
      freeDiagnostic: 'Free Diagnostic',
      backHome: 'Back to Home',
      backToSahiTick: 'Back to SahiTick',
      backToTestHub: 'Test Hub',
    },
    hero: {
      badge: 'UPSC Prelims 8-Signal Negative-Marking Engine',
      headlineBefore: 'Stop losing marks to ',
      headlineHighlight: 'UPSC Prelims traps.',
      headlineAfter: '',
      subtext:
        'Whether you are starting your first Prelims attempt or pushing past the cutoff, SahiTick trains your elimination habits on 15-Year PYQs and UPSC-pattern mocks—catching 50-50 guesswork, Bouncer traps, and negative marking before exam day.',
      bullets: [
        '50-50 Elimination Net-ROI Calculator',
        'Must-Do vs Bouncer Attempt Discipline',
        '8-Signal Clickstream Post-Mortem',
        'Sunday Weekly Pulse Coaching Briefs',
      ],
      primaryCta: 'Start Free Baseline Diagnostic',
      secondaryCta: 'Complete Prelims Pass',
      footnote:
        'Try our free GS-1 & CSAT diagnostic mocks with 100% unlocked Reports · No card required.',
    },
    telemetry: {
      eyebrow: 'Live Telemetry Snapshot',
      title: 'Score Leakage & Behavioral Audit',
      actualScore: 'Actual Net Score',
      borderline: 'Borderline Cutoff',
      potentialScore: 'Potential Score',
      safeClearance: 'Safe Clearance',
      fiftyFiftyRoi: '50-50 Elimination Net ROI',
      rightToWrong: 'Right → Wrong Switches',
      bouncerTrapRate: 'Bouncer Ego-Trap Rate',
      attempted: 'attempted',
      leakPrefix: '#1 Behavioral Leak · ',
      dominantLeakLabel: 'Second-Guessing Trap',
      leakBodyBefore:
        'Lock first instinct on 50-50s after 55 seconds and hard-skip zero-anchor Bouncers to recover ',
      leakBodyAfter: ' without adding a single new book.',
      marksSuffix: 'marks',
    },
    pillars: {
      eyebrow: 'Why Behavioral Telemetry Beats Static Scorecards',
      title: 'Four Engines Built Exclusively for UPSC Prelims Elimination',
      items: [
        {
          badge: '01',
          title: '50-50 ROI Audit',
          metric: '+11.33 Net Marks',
          description:
            'Every time you eliminate 2 options and tag 50-50, SahiTick computes your exact expected value (+2.00 vs -0.66) by subject—proving where instinct pays and where to stop gambling.',
        },
        {
          badge: '02',
          title: 'Must-Do vs Bouncer Discipline',
          metric: 'Stop -0.66 Bleed',
          description:
            'Every question is calibrated into Must-Do, 50-50, or Bouncer tiers. See how many marks you donate to ego-trap Bouncers versus easy Must-Dos skipped under clock pressure.',
        },
        {
          badge: '03',
          title: '8-Signal Mistake Post-Mortem',
          metric: 'Clickstream Verified',
          description:
            'We log statement marks, option strikes, time-to-first-click, and Right→Wrong switches to diagnose exact failure modes instead of vague "revise Polity" advice.',
        },
        {
          badge: '04',
          title: 'Sunday Weekly Pulse Briefs',
          metric: 'Every Sunday 7 AM',
          description:
            'Receive a 90-second diagnostic brief every Sunday quantifying your week’s behavioral leakage, weakest PYQ concept clusters, and one targeted "Fix My Leaks" drill.',
        },
      ],
    },
    testHub: {
      eyebrow: 'Interactive Behavioral Test Hub',
      title: 'Audit Your Prelims Temperament Across 5 Exam Tiers',
      subtitle:
        'Every test captures statement-marking logic, option eliminations, confidence tags, and switch telemetry—never just a raw score out of 200.',
      freeLeft: 'Free Left:',
      mockUnit: 'Mock',
      drillsUnit: 'Drills',
      supabaseLive: 'Live Supabase Connected',
      localActive: 'Local Diagnostic Engine Active',
      legendMustDo: 'Must-Do',
      legendFiftyFifty: '50-50 Trap',
      legendBouncer: 'Bouncer',
      tabs: {
        DIAGNOSTIC_MOCKS: {
          label: 'Diagnostic & Full Mocks',
          shortLabel: 'Diagnostic Mocks',
          subtitle:
            'Calibrated GS-1 mocks that separate Must-Do anchors, 50-50 elimination traps, and Bouncers.',
        },
        PYQ_ARCHIVE: {
          label: '15-Yr Verbatim PYQs',
          shortLabel: '15-Yr PYQs',
          subtitle:
            'Authentic verbatim UPSC CSE questions tagged with official keys, peer accuracy, and trap keywords.',
        },
        AROUND_PYQ_DRILLS: {
          label: 'Around-PYQ Static Drills',
          shortLabel: 'Around-PYQ Drills',
          subtitle:
            'Fresh UPSC-style multi-statement questions anchored to past PYQ concept clusters and peripheral clauses.',
        },
        MODULE_TESTS: {
          label: 'Module Tests',
          shortLabel: 'Module Tests',
          subtitle:
            'Subject & module deep dives blending verbatim PYQs, peripheral satellites, and static-linked news.',
        },
        WEEKLY_CA: {
          label: 'Weekly Current Affairs',
          shortLabel: 'Weekly CA',
          subtitle:
            'Zero trivia fluff. High-yield backward static linkage from weekly policy, RBI, and treaty developments.',
        },
      },
      badges: {
        freeTrial: 'FREE TRIAL',
        proUnlocked: 'PRO UNLOCKED',
        trialUsed: 'TRIAL USED',
        foundingSeat: 'PRO PASS',
      },
      metrics: {
        questions: 'Questions',
        duration: 'Duration',
        maxMarks: 'Max Marks',
        qsSuffix: 'Qs',
        minSuffix: 'min',
        marksSuffix: 'M',
        tierMix: 'Tier Mix:',
      },
      actions: {
        unlockedNote: 'Includes 50-50 ROI & Trap Audit',
        lockedNote: 'Included in ₹399 GS-1 Foundation & ₹699 Complete Prelims Pass',
        quickPreview: 'Quick Preview',
        practice: 'Practice',
        examMode: 'Exam Mode',
        unlockSeat: 'Unlock Seat',
      },
    },
    weeklyPulse: {
      eyebrow: 'Automated Sunday Weekly Pulse',
      title: 'Weekly Prelims Behavioral Prescription',
      qsAudited: 'Qs Audited',
      rootCause: 'Root-Cause Diagnosis',
      weakClusters: 'Weakest PYQ Concept Clusters',
      cta: 'Open Weekly Pulse Reports',
    },
    pricing: {
      eyebrow: 'SAHITICK PRELIMS 2027 · ONE-TIME PASS',
      title: 'Two Clear Passes. One Complete Prelims System.',
      subtitle:
        'Start with our free GS-1 & CSAT diagnostic mocks, then unlock the full Prelims engine through UPSC Prelims 2027 with one payment and zero auto-renewal.',
      pageEyebrow: 'SAHITICK PRELIMS 2027 · ZERO AUTO-RENEWAL',
      pageTitle: 'Choose Your UPSC Prelims Pass',
      pageSubtitle:
        'Go beyond raw scores with 8-Signal negative-marking audits, Full-Season Current Affairs drills, and the Complete CSAT Qualifier Vault—all in a single one-time pass.',
      couponPlaceholder: 'Have a coupon code?',
      apply: 'Apply',
      applyCoupon: 'Apply Coupon',
      codeApplied: 'applied',
      off: 'off',
      invalidCoupon: 'Invalid or expired coupon code.',
      couponUnavailable: 'Unable to validate coupon right now.',
      oneTimeNote: 'one-time · zero renewal',
      tillPrelims: 'till Prelims 2027',
      activePlan: 'Active Plan',
      openingRazorpay: 'Opening Razorpay…',
      redirectingSignIn: 'Redirecting to sign in…',
      signInArrow: 'Sign In →',
      signInContinue: 'Sign In to Continue',
      signInUpgrade: 'Sign In & Upgrade',
      signInNotice:
        'Sign in first so Razorpay binds your verified pass directly to your SahiTick account.',
      currentPlan: 'Current Plan:',
      serverVerified: 'Server-verified Prelims Pass active',
      gsBadge: 'GS-1 Foundation',
      gsValidity: 'Valid till Prelims 2027',
      gsName: 'GS-1 Foundation Pass',
      gsTagline:
        'Core GS-1 practice: 15-Year Verbatim PYQs, 20 Calibrated GS-1 Mocks, 8-Signal Negative-Marking Audit & Personal Mistake Vault.',
      gsCtaPrefix: 'Get GS-1 Foundation —',
      gsFeatures: [
        '15-Year Verbatim UPSC CSE GS-1 PYQ Archive Unlocked',
        '20 Calibrated GS-1 Signature Full-Length Mocks',
        'GS-1 8-Signal Negative-Marking & Elimination Audit',
        'Personal Mistake Vault Error Notebook & Revision Tracker',
        'Unlimited "Fix My Leaks" 15-Q Corrective Retests',
        'Automated Sunday Weekly Pulse Diagnostic Briefs',
        'Unlimited Re-Attempts on GS-1 Mocks & PYQ Archive',
      ],
      completeRibbon: 'MOST POPULAR · BEST VALUE',
      completeBadge: 'Complete End-to-End Prelims System',
      completeScope: 'GS-1 + CSAT + Full-Season CA',
      completeName: 'Complete Prelims Pass',
      completeTagline:
        'Not just a CSAT add-on — the complete end-to-end UPSC Prelims system combining Full-Season Current Affairs, CSAT Qualifier Vault, Around-PYQ Theme Drills & Dual-Paper Readiness.',
      completeCtaPrefix: 'Unlock Complete Prelims Pass —',
      valueStackTitle: 'Included Value Stack',
      valueStackTotalLabel: 'Total Value',
      valueStackTotalValue: '₹1,296',
      valueStackTodayLabel: 'Today',
      valueStackSavingsBadge: '46% SAVINGS',
      valueStackItems: [
        {
          label: 'GS-1 Foundation Pass (PYQs + 20 Mocks + 8-Signal)',
          value: '₹399',
        },
        {
          label: 'Full-Season Current Affairs Prelims Engine',
          value: '₹299',
        },
        {
          label: 'Complete CSAT Qualifier Vault (Mocks + PYQs + Sprints)',
          value: '₹399',
        },
        {
          label: 'Around-PYQ Theme Drills & Subject Precision Modules',
          value: '₹199',
        },
      ],
      completeFlagshipBadge: 'FLAGSHIP PILLAR',
      completeFlagshipTitle: 'Full-Season Current Affairs Prelims Engine',
      completeFlagshipDesc:
        'Weekly UPSC-trap statement drills across Polity, Economy, Environment, IR & Sci-Tech + pre-exam CA revisions.',
      completeFeatures: [
        {
          title: 'Complete CSAT Qualifier Vault',
          detail:
            'Full-Length CSAT Mocks (160+ Qs), Official 2023–2025 Series A PYQs with pure math/logic explanations, and Quant/RC/Reasoning speed sprints.',
        },
        {
          title: 'Around-PYQ Theme Drills & Subject-Wise Precision Modules',
          detail:
            'High-probability peripheral UPSC questions engineered around repeating PYQ themes.',
        },
        {
          title: 'Dual-Paper Readiness',
          detail:
            'GS-1 8-Signal Negative-Marking Audit + CSAT 66.67% qualifying safety tracking.',
        },
        {
          title: 'Unlimited Re-Attempts & All Upcoming Drops Free',
          detail:
            'Every upcoming GS-1 mock, CSAT test & Weekly CA drop unlocks free through Prelims 2027.',
        },
        {
          title: 'Everything in ₹399 GS-1 Foundation Pass',
          detail:
            'Full 15-Year GS-1 PYQs, 20 GS-1 Signature Mocks, Mistake Vault & Fix-My-Leaks drills.',
        },
      ],
      tryFreeTitle: 'Try Free First',
      tryFreeNote:
        'Try our free GS-1 & CSAT diagnostic mocks before upgrading. Since full digital access unlocks instantly, completed purchases are final (100% refund within 5–7 business days for any verified duplicate debit).',
      trustUpi: 'UPI, Cards & NetBanking via Razorpay',
      trustVerified: 'HMAC-SHA256 Verified · Instant Activation',
      trustNoRenewal: 'One-Time Payment · Zero Auto-Renewal',
      fullComparison: 'Compare ₹399 vs ₹699 Side-by-Side →',
      founderEyebrow: 'SahiTick Promise · Honest One-Time Pricing',
      founderTitle:
        'Built to replace ₹15,000 test-series anxiety with surgical Prelims clarity',
      founderP1Before:
        'Serious UPSC aspirants already spend enough on books and coaching. SahiTick is priced at ',
      founderP1Bold: '₹399 for GS-1 Foundation and ₹699 for the Complete Prelims Pass',
      founderP1After:
        ' so committed candidates can train both GS-1 and CSAT alongside weekly Current Affairs drills and 8-Signal negative-marking diagnostics through UPSC Prelims 2027 without recurring subscriptions.',
      founderP2:
        'Need help with account access, Razorpay verification, or a question flag? Our team responds directly from the SahiTick Support Desk.',
      founderDesk: 'SahiTick Support Desk',
      founderSla: '24–48h response · One-time pass, zero auto-renewal.',
      compareTitle: '₹399 GS-1 Foundation vs ₹699 Complete Prelims Pass',
      compareSubtitle:
        'Every difference side-by-side — see why serious aspirants pick the complete end-to-end Prelims system.',
      tableFeature: 'What You Get',
      tableFree: 'Free Trial',
      tableGs: 'GS-1 Foundation',
      tableGsPrice: '₹399',
      tableComplete: 'Complete Prelims',
      tableCompletePrice: '₹699',
      tablePopularTag: 'BEST VALUE',
      comparisonRows: [
        {
          feature: '15-Year Verbatim UPSC GS-1 PYQ Archive',
          detail: 'Official keys, peer accuracy & trap annotations',
          gsPro: true,
          completePro: true,
          highlight: false,
        },
        {
          feature: '20 Calibrated GS-1 Signature Mocks',
          detail: 'Full-length 100-Q UPSC pattern simulations',
          gsPro: true,
          completePro: true,
          highlight: false,
        },
        {
          feature: 'GS-1 8-Signal Negative-Marking Audit & Mistake Vault',
          detail: '50-50 ROI, Bouncer traps & Fix-My-Leaks 15-Q drills',
          gsPro: true,
          completePro: true,
          highlight: false,
        },
        {
          feature: 'Full-Season Current Affairs Prelims Engine',
          detail:
            'Weekly UPSC-trap drills (Polity, Economy, Env, IR, Sci-Tech) + pre-exam CA revisions',
          gsPro: false,
          completePro: true,
          highlight: true,
        },
        {
          feature: 'Complete CSAT Qualifier Vault (Full Mocks 160+ Qs)',
          detail: 'Full-length Paper-II simulations + Quant/RC/Reasoning speed sprints',
          gsPro: false,
          completePro: true,
          highlight: true,
        },
        {
          feature: 'Official 2023–2025 CSAT Series A PYQs',
          detail: 'Pure math & logic step-by-step explanations',
          gsPro: false,
          completePro: true,
          highlight: false,
        },
        {
          feature: 'Around-PYQ Theme Drills & Subject-Wise Precision Modules',
          detail: 'High-probability peripheral questions around PYQ themes',
          gsPro: false,
          completePro: true,
          highlight: false,
        },
        {
          feature: 'Dual-Paper Readiness Tracking',
          detail: 'GS-1 8-Signal Audit + CSAT 66.67% qualifying safety tracker',
          gsPro: false,
          completePro: true,
          highlight: false,
        },
        {
          feature: 'Unlimited Re-Attempts & All Upcoming Drops Free',
          detail: 'All upcoming GS-1, CSAT & Weekly CA drops through Prelims 2027',
          gsPro: 'GS-1 Only',
          completePro: true,
          highlight: false,
        },
      ],
    },
    footer: {
      tagline:
        'Precision negative-marking diagnostics for serious UPSC Prelims aspirants.',
      platform: 'Platform',
      legalTrust: 'Legal & Trust',
      pricing: 'Pricing',
      weeklyPulse: 'Weekly Pulse',
      contact: 'Contact',
      terms: 'Terms',
      privacy: 'Privacy',
      refunds: 'Refunds',
      copyright: '© 2026–2027 SahiTick. All rights reserved.',
      disclaimer:
        'Independent UPSC CSE Prelims preparation platform — not affiliated with UPSC.',
    },
    pages: {
      login: {
        badge: 'Aspirant Workspace',
        title: 'Sign in to SahiTick',
        subtitle:
          'Sync your 8-Signal telemetry, Mistake Vault, and Prelims pass across desktop and mobile.',
        googleCta: 'Continue with Google',
        orEmail: 'or with email',
        magicLink: 'Magic Link',
        password: 'Password',
        signUp: 'Sign Up',
        sendMagicLink: 'Send Magic Sign-In Link',
        signInPassword: 'Sign In with Password',
        createAccount: 'Create Free Account',
        exploreFree: 'Or explore free diagnostic trials without signing in →',
      },
      report: {
        eyebrow: 'Post-Mortem Audit',
        sample: 'SAMPLE',
        mistakeVault: 'Mistake Vault',
        shareCard: 'Share Card',
        reviewPractice: 'Review in Practice',
        practice: 'Practice',
        realityCheck: 'Prelims Reality Check',
        actualNetScore: 'Actual Net Score',
        potentialScore: 'Potential Score',
        recoverableGap: 'Recoverable Score Gap',
        leftOnTable: 'Left on the Table',
        zeroTraps: 'Zero Recoverable Traps',
        eightSignalTitle: 'How You Handled Each SahiTick Signal',
        launchFixLeaks: 'Launch 15-Q Fix My Leaks Quiz',
      },
      mistakeVault: {
        eyebrow: 'Personal Error Notebook',
        title: 'Mistake Vault',
        latestReport: 'Latest Report',
        report: 'Report',
        testHub: 'Test Hub',
        proFeature: 'SAHITICK PRO FEATURE',
        unlockTitle: 'Unlock Your Auto-Populated Mistake Vault',
        unlockCta: 'Unlock Mistake Vault (₹399 / ₹699)',
        viewFreeReport: 'View Free Post-Mortem Report',
        heroTitle: 'Eliminate Repeat Mistakes Before Prelims Day',
        heroSubtitle:
          'Every wrong question across your mocks and drills lands here automatically with its 8-Signal mistake trigger, trap keywords, and concept cluster. Mark items revised as you close each leak.',
        revisionProgress: 'Revision Progress',
        groupBy: 'Group By:',
        subject: 'Subject',
        conceptCluster: 'Concept Cluster',
        mistakeCategory: 'Mistake Category',
      },
      weeklyReports: {
        title: 'Weekly Root-Cause Reports',
        subtitle:
          'Your Sunday coaching history: week-over-week deltas, your #1 leak, and a 1-click corrective quiz.',
        proBadge: 'SAHITICK PRO COACHING',
        unlockTitle: 'Unlock Automated Sunday Root-Cause Coaching',
        unlockSubtitle:
          'Every Sunday, SahiTick audits your week-over-week score delta, 50-50 strike rate, Bouncer bleed, and top 3 leaking PYQ concept clusters—and generates a personalized 15-question Fix-My-Leaks drill.',
        claimSeat: 'Unlock Prelims Pass (₹399 / ₹699)',
        alreadyPro: 'Already Pro? Sign In',
      },
      quiz: {
        examMode: 'Exam Mode',
        practiceMode: 'Practice Mode',
        submitTest: 'Submit Test',
        submitting: 'Submitting…',
        previous: 'Previous',
        saveNext: 'Save & Next',
        checkAnswer: 'Check Answer',
        submitAudit: 'Submit & View Audit',
        markReview: 'Mark for Review',
        markedReview: 'Marked for Review',
        paletteTitle: 'Question Palette',
        answered: 'Answered',
        finishSubmit: 'Finish & Submit Test',
        statementTracker: 'Statement-Level Reading Tracker',
        statementHint: 'Tap a statement or pill to mark ✓ True / ✕ False / ? Doubt',
        optionsEngine: 'Options & Elimination Engine',
        confidenceCalibration: 'Confidence Calibration',
        diagnosticExplanation: 'Diagnostic Explanation',
        signalInsight: 'SahiTick 8-Signal Insight',
      },
    },
  },

  hi: {
    nav: {
      examBadge: 'CSE 2027',
      testHub: 'टेस्ट हब',
      weeklyPulse: 'वीकली पल्स',
      mistakeVault: 'मिस्टेक वॉल्ट',
      sampleReport: 'सैंपल रिपोर्ट',
      pricing: 'प्राइसिंग',
      signIn: 'लॉगिन',
      account: 'अकाउंट',
      freeDiagnostic: 'फ्री टेस्ट',
      backHome: 'होम पर वापस जाएँ',
      backToSahiTick: 'SahiTick पर वापस जाएँ',
      backToTestHub: 'टेस्ट हब',
    },
    hero: {
      badge: 'UPSC Prelims 8-Signal Negative-Marking इंजन',
      headlineBefore: 'UPSC Prelims में ',
      headlineHighlight: 'गलत टिक और ट्रैप',
      headlineAfter: ' से नंबर गँवाना बंद करें।',
      subtext:
        'चाहे आपका पहला अटेम्प्ट हो या आप कटऑफ के क़रीब हों—SahiTick 15 साल के PYQs और UPSC-पैटर्न मॉक्स पर आपकी एलिमिनेशन हैबिट्स तैयार करता है, ताकि 50-50 तुक्के और नेगेटिव मार्किंग से हर अंक बचे।',
      bullets: [
        '50-50 Elimination Net-ROI कैलकुलेटर',
        'Must-Do vs Bouncer Attempt डिसिप्लिन',
        '8-Signal Clickstream Post-Mortem Audit',
        'हर संडे Weekly Pulse कोचिंग ब्रीफ',
      ],
      primaryCta: 'फ्री Baseline Diagnostic शुरू करें',
      secondaryCta: 'कम्प्लीट प्रीलिम्स पास',
      footnote:
        'फ्री GS-1 व CSAT डायग्नोस्टिक मॉक और 100% अनलॉक्ड रिपोर्ट बिल्कुल फ्री · किसी कार्ड की ज़रूरत नहीं।',
    },
    telemetry: {
      eyebrow: 'लाइव Telemetry Snapshot',
      title: 'Score Leakage और Behavioral Audit',
      actualScore: 'Actual Net Score',
      borderline: 'Borderline Cutoff',
      potentialScore: 'Potential Score',
      safeClearance: 'Safe Clearance',
      fiftyFiftyRoi: '50-50 Elimination Net ROI',
      rightToWrong: 'Right → Wrong Switches',
      bouncerTrapRate: 'Bouncer Ego-Trap रेट',
      attempted: 'attempt किए',
      leakPrefix: '#1 Behavioral Leak · ',
      dominantLeakLabel: 'Second-Guessing Trap',
      leakBodyBefore:
        '50-50 सवालों पर 55 सेकंड बाद पहला instinct लॉक करें और बिना anchor वाले Bouncers छोड़ें — बिना कोई नई किताब जोड़े ',
      leakBodyAfter: ' आसानी से वापस पाएँ।',
      marksSuffix: 'marks',
    },
    pillars: {
      eyebrow: 'सिर्फ Score नहीं, असली Behavioral Telemetry',
      title: 'UPSC Prelims Elimination के लिए बने 4 Precision इंजन',
      items: [
        {
          badge: '01',
          title: '50-50 ROI Audit',
          metric: '+11.33 Net Marks',
          description:
            'जब भी आप 2 options हटाकर 50-50 मार्क करते हैं, SahiTick subject-wise आपका exact ROI (+2.00 बनाम -0.66) निकालता है — ताकि पता चले कहाँ risk लेना है और कहाँ रुकना है।',
        },
        {
          badge: '02',
          title: 'Must-Do vs Bouncer डिसिप्लिन',
          metric: '-0.66 Bleed रोकें',
          description:
            'हर सवाल Must-Do, 50-50 या Bouncer टियर में टैग होता है। जानें कि ego-trap Bouncers में कितने marks गंवाए और time pressure में कितने आसान Must-Do छूट गए।',
        },
        {
          badge: '03',
          title: '8-Signal Mistake Post-Mortem',
          metric: 'Clickstream Verified',
          description:
            'यह आपके statement marks, option strikes, time-to-first-click और Right→Wrong switches ट्रैक करके सटीक गलती बताता है — न कि सिर्फ "Polity revise करो" जैसी आम सलाह।',
        },
        {
          badge: '04',
          title: 'संडे Weekly Pulse ब्रीफ्स',
          metric: 'हर संडे सुबह 7 बजे',
          description:
            'हर संडे 90 सेकंड का diagnostic brief पाएँ जिसमें पूरे हफ्ते के score leaks, कमज़ोर PYQ concept clusters और एक targeted "Fix My Leaks" drill शामिल हो।',
        },
      ],
    },
    testHub: {
      eyebrow: 'Interactive Behavioral टेस्ट हब',
      title: '5 Exam Tiers में अपना Prelims Temperament Audit करें',
      subtitle:
        'हर टेस्ट आपके statement-marking, option elimination, confidence tags और switch telemetry को ट्रैक करता है — सिर्फ 200 में से raw score नहीं।',
      freeLeft: 'फ्री बाकी:',
      mockUnit: 'Mock',
      drillsUnit: 'Drills',
      supabaseLive: 'Live Supabase कनेक्टेड',
      localActive: 'Local Diagnostic इंजन एक्टिव',
      legendMustDo: 'Must-Do',
      legendFiftyFifty: '50-50 Trap',
      legendBouncer: 'Bouncer',
      tabs: {
        DIAGNOSTIC_MOCKS: {
          label: 'Diagnostic और Full Mocks',
          shortLabel: 'Diagnostic Mocks',
          subtitle:
            'Calibrated GS-1 mocks जो Must-Do anchors, 50-50 traps और Bouncers को साफ़ अलग करते हैं।',
        },
        PYQ_ARCHIVE: {
          label: '15-साल के असली PYQs',
          shortLabel: '15-Yr PYQs',
          subtitle:
            'Official keys, peer accuracy और examiner trap keywords के साथ असली UPSC CSE PYQs।',
        },
        AROUND_PYQ_DRILLS: {
          label: 'Around-PYQ Static Drills',
          shortLabel: 'Around-PYQ Drills',
          subtitle:
            'पिछले PYQ concept clusters और उनके आसपास के topics पर बने नए UPSC-पैटर्न multi-statement सवाल।',
        },
        MODULE_TESTS: {
          label: 'Module टेस्ट्स',
          shortLabel: 'Module टेस्ट्स',
          subtitle:
            'Subject और module-wise deep dive टेस्ट्स — PYQs, आसपास के static topics और current-linked सवालों का मिक्स।',
        },
        WEEKLY_CA: {
          label: 'Weekly Current Affairs',
          shortLabel: 'Weekly CA',
          subtitle:
            'कोई फालतू trivia नहीं। हफ्ते की policy, RBI और treaties से जुड़े high-yield static linkage सवाल।',
        },
      },
      badges: {
        freeTrial: 'फ्री ट्रायल',
        proUnlocked: 'PRO अनलॉक्ड',
        trialUsed: 'ट्रायल पूरा',
        foundingSeat: 'PRO पास',
      },
      metrics: {
        questions: 'सवाल',
        duration: 'समय',
        maxMarks: 'कुल अंक',
        qsSuffix: 'सवाल',
        minSuffix: 'मिनट',
        marksSuffix: 'अंक',
        tierMix: 'टियर मिक्स:',
      },
      actions: {
        unlockedNote: '50-50 ROI और Trap Audit शामिल',
        lockedNote: '₹399 GS-1 फाउंडेशन और ₹699 कम्प्लीट प्रीलिम्स पास में शामिल',
        quickPreview: 'क्विक प्रीव्यू',
        practice: 'प्रैक्टिस',
        examMode: 'एग्ज़ाम मोड',
        unlockSeat: 'सीट अनलॉक करें',
      },
    },
    weeklyPulse: {
      eyebrow: 'ऑटोमेटेड संडे Weekly Pulse',
      title: 'साप्ताहिक Prelims Behavioral रिपोर्ट',
      qsAudited: 'सवाल Audit हुए',
      rootCause: 'असली Root-Cause कारण',
      weakClusters: 'सबसे कमज़ोर PYQ Concept Clusters',
      cta: 'Weekly Pulse रिपोर्ट्स खोलें',
    },
    pricing: {
      eyebrow: 'SAHITICK प्रीलिम्स 2027 · वन-टाइम पास',
      title: 'दो साफ़ प्लान। एक सम्पूर्ण UPSC प्रीलिम्स सिस्टम।',
      subtitle:
        'अपग्रेड से पहले फ्री GS-1 व CSAT डायग्नोस्टिक मॉक देकर क्वालिटी खुद जाँचें, फिर एक बार के भुगतान में UPSC Prelims 2027 तक पूरा इंजन अनलॉक करें — कोई ऑटो-रिन्यूअल नहीं।',
      pageEyebrow: 'SAHITICK प्रीलिम्स 2027 · कोई AUTO-RENEWAL नहीं',
      pageTitle: 'अपना UPSC प्रीलिम्स पास चुनें',
      pageSubtitle:
        'सिर्फ स्कोर नहीं — 8-Signal नेगेटिव-मार्किंग ऑडिट, फुल-सीज़न करंट अफेयर्स इंजन और कम्प्लीट CSAT क्वालिफायर वॉल्ट, सब एक ही वन-टाइम पास में।',
      couponPlaceholder: 'कूपन कोड है?',
      apply: 'लगाएँ',
      applyCoupon: 'कूपन लगाएँ',
      codeApplied: 'लागू हो गया',
      off: 'छूट',
      invalidCoupon: 'यह कूपन कोड अमान्य या एक्सपायर हो चुका है।',
      couponUnavailable: 'अभी कूपन चेक नहीं हो सका।',
      oneTimeNote: 'वन-टाइम · कोई रिन्यूअल नहीं',
      tillPrelims: 'Prelims 2027 तक मान्य',
      activePlan: 'एक्टिव प्लान',
      openingRazorpay: 'Razorpay खुल रहा है…',
      redirectingSignIn: 'लॉगिन पेज पर जा रहे हैं…',
      signInArrow: 'लॉगिन करें →',
      signInContinue: 'आगे बढ़ने के लिए लॉगिन करें',
      signInUpgrade: 'लॉगिन करें और अपग्रेड करें',
      signInNotice:
        'पहले लॉगिन करें ताकि Razorpay आपका वेरिफाइड पास सीधे आपके SahiTick अकाउंट से जोड़ सके।',
      currentPlan: 'मौजूदा प्लान:',
      serverVerified: 'Server-verified प्रीलिम्स पास एक्टिव है',
      gsBadge: 'GS-1 फाउंडेशन',
      gsValidity: 'Prelims 2027 तक मान्य',
      gsName: 'GS-1 फाउंडेशन पास',
      gsTagline:
        'मुख्य GS-1 तैयारी: 15-वर्षीय असली PYQs, 20 कैलिब्रेटेड GS-1 मॉक्स, 8-Signal नेगेटिव-मार्किंग ऑडिट और पर्सनल मिस्टेक वॉल्ट।',
      gsCtaPrefix: 'GS-1 फाउंडेशन लें —',
      gsFeatures: [
        '15 साल का असली UPSC CSE GS-1 PYQ आर्काइव अनलॉक',
        '20 कैलिब्रेटेड GS-1 सिग्नेचर फुल-लेंथ मॉक्स',
        'GS-1 8-Signal नेगेटिव-मार्किंग और एलिमिनेशन ऑडिट',
        'पर्सनल मिस्टेक वॉल्ट Error Notebook और रिवीज़न ट्रैकर',
        'अनलिमिटेड "Fix My Leaks" 15-सवाल वाले री-टेस्ट',
        'हर संडे ऑटोमेटेड Weekly Pulse डायग्नोस्टिक ब्रीफ्स',
        'GS-1 मॉक्स और PYQ आर्काइव पर अनलिमिटेड री-अटेम्प्ट्स',
      ],
      completeRibbon: 'सबसे लोकप्रिय · बेस्ट वैल्यू',
      completeBadge: 'सम्पूर्ण एंड-टू-एंड प्रीलिम्स सिस्टम',
      completeScope: 'GS-1 + CSAT + फुल-सीज़न CA',
      completeName: 'कम्प्लीट प्रीलिम्स पास',
      completeTagline:
        'सिर्फ CSAT ऐड-ऑन नहीं — यह सम्पूर्ण UPSC प्रीलिम्स सिस्टम है: फुल-सीज़न करंट अफेयर्स इंजन, कम्प्लीट CSAT क्वालिफायर वॉल्ट, अराउंड-PYQ थीम ड्रिल्स और डुअल-पेपर रेडीनेस।',
      completeCtaPrefix: 'कम्प्लीट प्रीलिम्स पास अनलॉक करें —',
      valueStackTitle: 'शामिल वैल्यू ब्रेकअप',
      valueStackTotalLabel: 'कुल वैल्यू',
      valueStackTotalValue: '₹1,296',
      valueStackTodayLabel: 'आज सिर्फ',
      valueStackSavingsBadge: '46% बचत',
      valueStackItems: [
        {
          label: 'GS-1 फाउंडेशन पास (PYQs + 20 मॉक्स + 8-Signal)',
          value: '₹399',
        },
        {
          label: 'फुल-सीज़न करंट अफेयर्स प्रीलिम्स इंजन',
          value: '₹299',
        },
        {
          label: 'कम्प्लीट CSAT क्वालिफायर वॉल्ट (मॉक्स + PYQs + स्प्रिंट्स)',
          value: '₹399',
        },
        {
          label: 'अराउंड-PYQ थीम ड्रिल्स व सब्जेक्ट प्रिसिज़न मॉड्यूल',
          value: '₹199',
        },
      ],
      completeFlagshipBadge: 'फ्लैगशिप पिलर',
      completeFlagshipTitle: 'फुल-सीज़न करंट अफेयर्स प्रीलिम्स इंजन',
      completeFlagshipDesc:
        'Polity, Economy, Environment, IR व Sci-Tech पर साप्ताहिक UPSC-ट्रैप स्टेटमेंट ड्रिल्स + प्री-एग्ज़ाम CA रिवीज़न।',
      completeFeatures: [
        {
          title: 'कम्प्लीट CSAT क्वालिफायर वॉल्ट',
          detail:
            'फुल-लेंथ CSAT मॉक्स (160+ प्रश्न), आधिकारिक 2023–2025 सीरीज़ A PYQs (सटीक मैथ्स/लॉजिक व्याख्या सहित) और Quant/RC/Reasoning स्पीड स्प्रिंट्स।',
        },
        {
          title: 'अराउंड-PYQ थीम ड्रिल्स व सब्जेक्ट-वाइज़ प्रिसिज़न मॉड्यूल',
          detail:
            'दोहराए जाने वाले PYQ विषयों के आसपास के हाई-प्रोबैबिलिटी परिधीय UPSC प्रश्न।',
        },
        {
          title: 'डुअल-पेपर रेडीनेस',
          detail:
            'GS-1 8-Signal नेगेटिव-मार्किंग ऑडिट + CSAT 66.67% क्वालिफाइंग सेफ़्टी ट्रैकिंग।',
        },
        {
          title: 'अनलिमिटेड री-अटेम्प्ट्स व सभी आने वाले ड्रॉप्स फ्री',
          detail:
            'प्रीलिम्स 2027 तक सभी आने वाले GS-1, CSAT और साप्ताहिक CA ड्रॉप्स बिल्कुल फ्री।',
        },
        {
          title: '₹399 GS-1 फाउंडेशन पास की हर सुविधा शामिल',
          detail:
            'पूरा 15-वर्षीय GS-1 PYQ आर्काइव, 20 GS-1 सिग्नेचर मॉक्स, मिस्टेक वॉल्ट व Fix-My-Leaks।',
        },
      ],
      tryFreeTitle: 'पहले फ्री जाँचें',
      tryFreeNote:
        'अपग्रेड से पहले फ्री GS-1 व CSAT डायग्नोस्टिक मॉक देकर क्वालिटी खुद जाँचें। डिजिटल एक्सेस तुरंत अनलॉक होने के कारण पूर्ण भुगतान अंतिम होता है (किसी तकनीकी डुप्लिकेट कटौती पर 5–7 कार्यदिवसों में 100% रिफंड)।',
      trustUpi: 'Razorpay से UPI, Cards और NetBanking',
      trustVerified: 'HMAC-SHA256 वेरिफाइड · तुरंत एक्टिवेशन',
      trustNoRenewal: 'वन-टाइम भुगतान · कोई ऑटो-रिन्यूअल नहीं',
      fullComparison: '₹399 बनाम ₹699 सीधी तुलना देखें →',
      founderEyebrow: 'SahiTick वादा · पारदर्शी वन-टाइम प्राइसिंग',
      founderTitle:
        '₹15,000 की टेस्ट-सीरीज़ टेंशन की जगह सटीक प्रीलिम्स क्लैरिटी',
      founderP1Before:
        'गंभीर UPSC अभ्यर्थी पहले ही किताबों और कोचिंग पर काफी खर्च करते हैं। SahiTick की कीमत ',
      founderP1Bold: 'GS-1 फाउंडेशन ₹399 और कम्प्लीट प्रीलिम्स पास ₹699',
      founderP1After:
        ' रखी गई है ताकि हर मेहनती अभ्यर्थी बिना किसी मंथली सब्सक्रिप्शन के UPSC Prelims 2027 तक GS-1, CSAT, वीकली CA ड्रिल्स और 8-Signal ऑडिट का पूरा लाभ ले सके।',
      founderP2:
        'अकाउंट एक्सेस, Razorpay वेरिफिकेशन या किसी सवाल पर मदद के लिए हमारी SahiTick टीम सीधे सहायता करती है।',
      founderDesk: 'SahiTick सपोर्ट डेस्क',
      founderSla: '24–48 घंटे में रिप्लाई · वन-टाइम पास, कोई ऑटो-रिन्यूअल नहीं।',
      compareTitle: '₹399 GS-1 फाउंडेशन बनाम ₹699 कम्प्लीट प्रीलिम्स पास',
      compareSubtitle:
        'हर फ़र्क साफ़-साफ़ देखें — जानिए क्यों गंभीर अभ्यर्थी कम्प्लीट प्रीलिम्स सिस्टम चुनते हैं।',
      tableFeature: 'फीचर / मॉड्यूल',
      tableFree: 'फ्री ट्रायल',
      tableGs: 'GS-1 फाउंडेशन',
      tableGsPrice: '₹399',
      tableComplete: 'कम्प्लीट प्रीलिम्स',
      tableCompletePrice: '₹699',
      tablePopularTag: 'बेस्ट वैल्यू',
      comparisonRows: [
        {
          feature: '15-वर्षीय असली UPSC GS-1 PYQ आर्काइव',
          detail: 'आधिकारिक उत्तर कुंजी, पीयर एक्यूरेसी और ट्रैप टैग्स',
          gsPro: true,
          completePro: true,
          highlight: false,
        },
        {
          feature: '20 कैलिब्रेटेड GS-1 सिग्नेचर मॉक्स',
          detail: '100-प्रश्न फुल-लेंथ UPSC पैटर्न सिमुलेशन',
          gsPro: true,
          completePro: true,
          highlight: false,
        },
        {
          feature: 'GS-1 8-Signal नेगेटिव-मार्किंग ऑडिट व मिस्टेक वॉल्ट',
          detail: '50-50 ROI, बाउंसर ट्रैप्स और Fix-My-Leaks 15-सवाल ड्रिल्स',
          gsPro: true,
          completePro: true,
          highlight: false,
        },
        {
          feature: 'फुल-सीज़न करंट अफेयर्स प्रीलिम्स इंजन',
          detail:
            'Polity, Economy, Env, IR व Sci-Tech साप्ताहिक UPSC-ट्रैप ड्रिल्स + प्री-एग्ज़ाम CA रिवीज़न',
          gsPro: false,
          completePro: true,
          highlight: true,
        },
        {
          feature: 'कम्प्लीट CSAT क्वालिफायर वॉल्ट (फुल मॉक्स 160+ प्रश्न)',
          detail: 'फुल-लेंथ पेपर-II मॉक्स + Quant/RC/Reasoning स्पीड स्प्रिंट्स',
          gsPro: false,
          completePro: true,
          highlight: true,
        },
        {
          feature: 'आधिकारिक 2023–2025 CSAT सीरीज़ A PYQs',
          detail: 'सटीक मैथ्स और लॉजिक चरण-दर-चरण हल सहित',
          gsPro: false,
          completePro: true,
          highlight: false,
        },
        {
          feature: 'अराउंड-PYQ थीम ड्रिल्स व सब्जेक्ट-वाइज़ प्रिसिज़न मॉड्यूल',
          detail: 'PYQ विषयों के आसपास के हाई-प्रोबैबिलिटी परिधीय प्रश्न',
          gsPro: false,
          completePro: true,
          highlight: false,
        },
        {
          feature: 'डुअल-पेपर रेडीनेस ट्रैकिंग',
          detail: 'GS-1 8-Signal ऑडिट + CSAT 66.67% सेफ़्टी ट्रैकिंग',
          gsPro: false,
          completePro: true,
          highlight: false,
        },
        {
          feature: 'अनलिमिटेड री-अटेम्प्ट्स व सभी आने वाले ड्रॉप्स फ्री',
          detail: 'प्रीलिम्स 2027 तक सभी नए GS-1, CSAT और वीकली CA ड्रॉप्स',
          gsPro: 'केवल GS-1',
          completePro: true,
          highlight: false,
        },
      ],
    },
    footer: {
      tagline:
        'Serious UPSC Prelims aspirants के लिए सटीक negative-marking diagnostics।',
      platform: 'प्लेटफ़ॉर्म',
      legalTrust: 'नियम और भरोसा',
      pricing: 'प्राइसिंग',
      weeklyPulse: 'वीकली पल्स',
      contact: 'संपर्क करें',
      terms: 'नियम व शर्तें',
      privacy: 'प्राइवेसी',
      refunds: 'रिफंड पॉलिसी',
      copyright: '© 2026–2027 SahiTick। सर्वाधिकार सुरक्षित।',
      disclaimer:
        'स्वतंत्र UPSC CSE Prelims तैयारी प्लेटफ़ॉर्म — UPSC से संबद्ध नहीं।',
    },
    pages: {
      login: {
        badge: 'Aspirant वर्कस्पेस',
        title: 'SahiTick में लॉगिन करें',
        subtitle:
          'अपनी 8-Signal telemetry, मिस्टेक वॉल्ट और प्रीलिम्स पास को मोबाइल और डेस्कटॉप पर सिंक करें।',
        googleCta: 'Google से जारी रखें',
        orEmail: 'या ईमेल से',
        magicLink: 'मैजिक लिंक',
        password: 'पासवर्ड',
        signUp: 'नया अकाउंट',
        sendMagicLink: 'मैजिक लॉगिन लिंक भेजें',
        signInPassword: 'पासवर्ड से लॉगिन करें',
        createAccount: 'फ्री अकाउंट बनाएँ',
        exploreFree: 'या बिना लॉगिन किए फ्री Diagnostic ट्रायल देखें →',
      },
      report: {
        eyebrow: 'Post-Mortem Audit',
        sample: 'सैंपल',
        mistakeVault: 'मिस्टेक वॉल्ट',
        shareCard: 'स्कोर कार्ड शेयर करें',
        reviewPractice: 'प्रैक्टिस में देखें',
        practice: 'प्रैक्टिस',
        realityCheck: 'Prelims रियलिटी चेक',
        actualNetScore: 'Actual Net Score',
        potentialScore: 'Potential Score',
        recoverableGap: 'Recoverable Score Gap',
        leftOnTable: 'आसानी से बच सकते थे',
        zeroTraps: 'कोई Recoverable Trap नहीं',
        eightSignalTitle: 'इस टेस्ट में 8-Signal प्रदर्शन',
        launchFixLeaks: '15-सवाल वाला Fix My Leaks क्विज़ शुरू करें',
      },
      mistakeVault: {
        eyebrow: 'पर्सनल Error Notebook',
        title: 'मिस्टेक वॉल्ट',
        latestReport: 'ताज़ा रिपोर्ट',
        report: 'रिपोर्ट',
        testHub: 'टेस्ट हब',
        proFeature: 'SAHITICK PRO फीचर',
        unlockTitle: 'अपना ऑटो-पॉपुलेटेड मिस्टेक वॉल्ट अनलॉक करें',
        unlockCta: 'मिस्टेक वॉल्ट अनलॉक करें (₹399 / ₹699)',
        viewFreeReport: 'फ्री Post-Mortem रिपोर्ट देखें',
        heroTitle: 'Prelims से पहले दोहराई जाने वाली गलतियाँ खत्म करें',
        heroSubtitle:
          'आपके mocks और drills का हर गलत सवाल अपने 8-Signal ट्रिगर, trap keywords और concept cluster के साथ यहाँ ऑटोमैटिक सेव होता है।',
        revisionProgress: 'रिवीजन प्रोग्रेस',
        groupBy: 'ग्रुप करें:',
        subject: 'विषय (Subject)',
        conceptCluster: 'Concept Cluster',
        mistakeCategory: 'गलती का प्रकार',
      },
      weeklyReports: {
        title: 'वीकली Root-Cause रिपोर्ट्स',
        subtitle:
          'आपकी हर संडे की कोचिंग हिस्ट्री: हफ्ते-दर-हफ्ते बदलाव, #1 score leak और 1-क्लिक Fix-My-Leaks क्विज़।',
        proBadge: 'SAHITICK PRO कोचिंग',
        unlockTitle: 'ऑटोमेटेड संडे Root-Cause कोचिंग अनलॉक करें',
        unlockSubtitle:
          'हर संडे SahiTick आपके हफ्ते के score delta, 50-50 strike rate, Bouncer नुकसान और टॉप 3 कमज़ोर PYQ concept clusters का ऑडिट करके 15 सवालों की Fix-My-Leaks drill बनाता है।',
        claimSeat: 'प्रीलिम्स पास अनलॉक करें (₹399 / ₹699)',
        alreadyPro: 'पहले से Pro हैं? लॉगिन करें',
      },
      quiz: {
        examMode: 'एग्ज़ाम मोड',
        practiceMode: 'प्रैक्टिस मोड',
        submitTest: 'टेस्ट सबमिट करें',
        submitting: 'सबमिट हो रहा है…',
        previous: 'पिछला',
        saveNext: 'सेव और अगला',
        checkAnswer: 'उत्तर जाँचें',
        submitAudit: 'सबमिट करें और ऑडिट देखें',
        markReview: 'रिव्यू के लिए मार्क करें',
        markedReview: 'रिव्यू के लिए मार्क',
        paletteTitle: 'सवाल पैलेट',
        answered: 'उत्तर दिए',
        finishSubmit: 'टेस्ट पूरा कर सबमिट करें',
        statementTracker: 'Statement-Level रीडिंग ट्रैकर',
        statementHint: 'सही ✓ / गलत ✕ / डाउट ? मार्क करने के लिए स्टेटमेंट टैप करें',
        optionsEngine: 'Options और Elimination इंजन',
        confidenceCalibration: 'Confidence कैलिब्रेशन',
        diagnosticExplanation: 'विस्तृत व्याख्या (Explanation)',
        signalInsight: 'SahiTick 8-Signal विश्लेषण',
      },
    },
  },
} as const;

export function getUiCopy(lang: Language) {
  return uiCopy[lang];
}
