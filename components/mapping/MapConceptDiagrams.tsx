'use client';

import React, { useEffect, useId, useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import type { ConceptDiagramId } from '@/lib/mapTheoryGlossary';

export type { ConceptDiagramId };

export interface MapConceptDiagramProps {
  diagramId: ConceptDiagramId;
  lang: 'en' | 'hi';
  className?: string;
}

interface DiagramMeta {
  title_en: string;
  title_hi: string;
  caption_en: string;
  caption_hi: string;
}

const DIAGRAM_META: Record<ConceptDiagramId, DiagramMeta> = {
  'antecedent-river': {
    title_en: 'Antecedent River: Sawing Through Rising Mountains',
    title_hi: 'पूर्ववर्ती नदी: उठते पर्वत को आरी की तरह काटना',
    caption_en:
      'The river existed before the Himalayas rose; as crust uplifted, the river kept cutting down into a deep gorge.',
    caption_hi:
      'हिमालय के उठने से पहले नदी बह रही थी; पर्वत ऊपर उठता गया और नदी नीचे काटकर गहरा गॉर्ज बनाती गई।',
  },
  'rift-valley': {
    title_en: 'Rift Valley (Graben) & Block Mountains (Horst)',
    title_hi: 'भ्रंश घाटी (ग्राबेन) एवं ब्लॉक पर्वत (हॉर्स्ट)',
    caption_en:
      'Crust stretches along parallel faults: the middle block drops down (Narmada Rift) while flanks stand up (Vindhya & Satpura).',
    caption_hi:
      'समानांतर भ्रंशों के बीच मध्य भाग नीचे धँसता है (नर्मदा भ्रंश घाटी) और दोनों किनारे ऊपर खड़े रहते हैं (विंध्य व सतपुड़ा)।',
  },
  'v-vs-u-valley': {
    title_en: 'V-Shaped River Gorge vs U-Shaped Glacial Valley',
    title_hi: 'V-आकार नदी गॉर्ज बनाम U-आकार हिमनद घाटी',
    caption_en:
      'Fast youth-stage rivers slice vertically downward (sharp V); thick glaciers scrape both walls and floor wide (flat U).',
    caption_hi:
      'तेज़ नदी नीचे की ओर गहरा काटती है (तीखा V); भारी हिमनद दीवारों और तल दोनों को घिसकर चौड़ा करता है (सपाट U)।',
  },
  'drainage-patterns': {
    title_en: 'Four Classic Drainage Patterns',
    title_hi: 'चार प्रमुख अपवाह प्रतिरूप (Drainage Patterns)',
    caption_en:
      'Slope and rock hardness sculpt rivers into Dendritic (tree), Trellis (90° ridges), Radial (outward dome), or Centripetal (inward basin).',
    caption_hi:
      'ढाल और चट्टानों के अनुसार नदियाँ वृक्षाकार, जालीनुमा (90°), अरीय (बाहर की ओर) या अभिकेंद्रीय (केंद्र की ओर) आकृति बनाती हैं।',
  },
  'estuary-vs-delta': {
    title_en: 'Estuary (Funnel Mouth) vs Delta (Silt Fan)',
    title_hi: 'ज्वारनदमुख (Estuary) बनाम डेल्टा (Delta)',
    caption_en:
      'Fast west-flowing rivers flush silt out to form clean tidal funnels; slow east-flowing rivers drop silt to build branching delta islands.',
    caption_hi:
      'तेज़ पश्चिम-प्रवाही नदियाँ बिना गाद जमाए कीपाकार मुहाना बनाती हैं; धीमी पूर्वी नदियाँ गाद जमाकर वितरिकाओं व द्वीपों वाला डेल्टा बनाती हैं।',
  },
  'oxbow-meander': {
    title_en: 'Meander → Oxbow Lake & Braided River Islands',
    title_hi: 'विसर्प → गोखुर झील एवं गुंफित नदी द्वीप',
    caption_en:
      'Floods slice across a tight meander neck leaving a crescent Oxbow Lake (Kanwar); silt-choked rivers split into braided channels (Majuli).',
    caption_hi:
      'बाढ़ संकरे विसर्प को सीधा काटकर अर्धचंद्राकार गोखुर झील (कांवर) छोड़ती है; भारी गाद वाली नदी गुंफित धाराओं व द्वीपों (माजुली) में बँटती है।',
  },
  'bhabar-terai': {
    title_en: 'Himalayan Foothill Profile: Bhabar → Terai → Plains',
    title_hi: 'हिमालयी गिरिपाद प्रोफ़ाइल: भाबर → तराई → मैदान',
    caption_en:
      'Streams sink beneath coarse Bhabar pebbles, re-emerge in swampy Terai, and flow past upland Bhangar and fertile Khadar floodplains.',
    caption_hi:
      'नदियाँ भाबर के बड़े कंकड़ों में भूमिगत हो जाती हैं, तराई में पुनः प्रकट होकर दलदल बनाती हैं, फिर बांगर व खादर से बहती हैं।',
  },
  'orographic-rainshadow': {
    title_en: 'Orographic Rainfall & Leeward Rain Shadow',
    title_hi: 'पर्वतीय वर्षा एवं वृष्टि छाया क्षेत्र (Rain Shadow)',
    caption_en:
      'Moist monsoon winds rise, cool, and pour heavy rain on the windward slope (Konkan), then sink dry and warm over the leeward Deccan.',
    caption_hi:
      'नम मानसूनी हवाएँ पवन-अभिमुख ढाल (कोंकण) पर चढ़कर भारी वर्षा करती हैं, फिर पीछे (दक्कन) उतरकर गर्म व शुष्क हो जाती हैं।',
  },
  'coral-atoll-lagoon': {
    title_en: 'Coral Atoll (Lakshadweep) & Coastal Sandbar Lagoon',
    title_hi: 'प्रवाल एटॉल (लक्षद्वीप) एवं तटीय बालू-रोधिका लैगून',
    caption_en:
      'Coral rings grow upward around sinking volcanic islands to enclose lagoons; coastal sandbars trap brackish bays like Chilika & Pulicat.',
    caption_hi:
      'डूबते ज्वालामुखीय द्वीप के चारों ओर प्रवाल वलय लैगून घेरते हैं; तटीय बालू रोधिकाएँ चिल्का व पुलिकट जैसे खारे लैगून बनाती हैं।',
  },
  'consequent-superimposed': {
    title_en: 'Consequent vs Superimposed River Course',
    title_hi: 'अनुवर्ती (Consequent) बनाम अध्यारोपित (Superimposed) नदी',
    caption_en:
      'Consequent rivers follow the natural slope; Superimposed rivers keep their old path even after eroding down into buried hard rocks.',
    caption_hi:
      'अनुवर्ती नदी प्राकृतिक ढाल पर बहती है; अध्यारोपित नदी ऊपरी मुलायम परत कटने के बाद नीचे की कठोर चट्टानों पर भी वही मार्ग काटती है।',
  },
  'mountain-pass': {
    title_en: 'Mountain Pass (La / Ghat): Low Saddle Corridor',
    title_hi: 'पर्वतीय दर्रा (ला / घाट): दो शिखरों के बीच निचला मार्ग',
    caption_en:
      'A natural U-notch between high peaks acting as a trade, military, and river-entry corridor across mountain barriers.',
    caption_hi:
      'दो ऊँचे शिखरों के बीच प्राकृतिक निचला मार्ग जो व्यापार, सामरिक आवागमन और नदियों के प्रवेश का रास्ता बनता है।',
  },
  'lake-types': {
    title_en: 'Three Lake Origins: Tectonic, Crater & Glacial Tarn',
    title_hi: 'तीन झील प्रकार: विवर्तनिक, उल्कापिंड क्रेटर एवं हिमनदीय',
    caption_en:
      'Wular fills a faulted tectonic trough; Lonar fills a meteor-blasted basalt crater; Gurudongmar sits in an ice-scooped glacial bowl.',
    caption_hi:
      'वुलर विवर्तनिक भ्रंश में, लोनार उल्कापिंड क्रेटर में, और गुरुडोंगमार हिमनद द्वारा खोदी गई द्रोणी में बनी झील है।',
  },
};

function DiagramSvg({
  diagramId,
  lang,
  uid,
}: {
  diagramId: ConceptDiagramId;
  lang: 'en' | 'hi';
  uid: string;
}) {
  const isHi = lang === 'hi';
  const labelFont = isHi
    ? 'system-ui, "Noto Sans Devanagari", sans-serif'
    : 'ui-sans-serif, system-ui, -apple-system, sans-serif';
  const monoFont = 'ui-monospace, SFMono-Regular, Menlo, monospace';

  switch (diagramId) {
    // ------------------------------------------------------------------------
    // 1. ANTECEDENT RIVER
    // ------------------------------------------------------------------------
    case 'antecedent-river':
      return (
        <svg
          viewBox="0 0 360 150"
          role="img"
          aria-label={isHi ? DIAGRAM_META[diagramId].title_hi : DIAGRAM_META[diagramId].title_en}
          className="h-auto w-full select-none"
        >
          <defs>
            <marker id={`${uid}-up`} viewBox="0 0 10 10" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M 1 9 L 5 1 L 9 9 z" className="fill-[#B45309] dark:fill-[#FBBF24]" />
            </marker>
            <marker id={`${uid}-down`} viewBox="0 0 10 10" refX="5" refY="7" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M 1 1 L 5 9 L 9 1 z" className="fill-[#0369A1] dark:fill-[#38BDF8]" />
            </marker>
            <marker id={`${uid}-flow`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" className="fill-[#0369A1] dark:fill-[#38BDF8]" />
            </marker>
          </defs>

          {/* Left Panel: BEFORE */}
          <rect x="8" y="8" width="150" height="118" rx="8" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <rect x="16" y="14" width="66" height="15" rx="4" className="fill-[#E7DEC9] dark:fill-[#26231E]" />
          <text x="49" y="24" textAnchor="middle" fontSize="7.5" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#5C564C] dark:fill-[#D5CEC2]">
            {isHi ? '1. पहले (समतल)' : '1. BEFORE'}
          </text>

          {/* Flat crust layers */}
          <rect x="16" y="76" width="134" height="22" rx="2" className="fill-[#D6C7AE] dark:fill-[#3A332A]" />
          <rect x="16" y="98" width="134" height="20" rx="2" className="fill-[#BFA98B] dark:fill-[#2B2620]" />
          {/* Shallow river channel on flat land */}
          <path d="M 65 76 Q 83 88 101 76 Z" className="fill-[#0284C7] dark:fill-[#38BDF8]" />
          <line x1="34" y1="68" x2="128" y2="68" strokeWidth="1.6" strokeDasharray="3 3" markerEnd={`url(#${uid}-flow)`} className="stroke-[#0369A1] dark:stroke-[#38BDF8]" />
          <text x="83" y="61" textAnchor="middle" fontSize="8" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#0369A1] dark:fill-[#7DD3FC]">
            {isHi ? 'नदी पहले से बहती है' : 'River flows first'}
          </text>
          <text x="83" y="111" textAnchor="middle" fontSize="7.5" fontWeight="600" style={{ fontFamily: labelFont }} className="fill-[#4A4238] dark:fill-[#C5BEB2]">
            {isHi ? 'समतल भूमि' : 'Flat Crust'}
          </text>

          {/* Center Transition Arrow */}
          <path d="M 164 68 L 180 68" strokeWidth="2.4" strokeLinecap="round" className="stroke-[#B45309] dark:stroke-[#FBBF24]" />
          <path d="M 176 63 L 183 68 L 176 73" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="stroke-[#B45309] dark:stroke-[#FBBF24]" />

          {/* Right Panel: AFTER UPLIFT */}
          <rect x="188" y="8" width="164" height="118" rx="8" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <rect x="196" y="14" width="82" height="15" rx="4" className="fill-[#B45309]/15 dark:fill-[#FBBF24]/15" />
          <text x="237" y="24" textAnchor="middle" fontSize="7.5" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#9A3412] dark:fill-[#FBBF24]">
            {isHi ? '2. उत्थान के बाद' : '2. AFTER UPLIFT'}
          </text>

          {/* Uplifted Mountain flanks with deep central gorge */}
          <path d="M 196 118 L 196 72 L 226 36 L 254 44 L 265 102 L 277 102 L 288 44 L 316 36 L 344 72 L 344 118 Z" className="fill-[#CBB697] stroke-[#8C7355] dark:fill-[#3C342B] dark:stroke-[#6E5F4E]" strokeWidth="1.2" />
          {/* Snow caps */}
          <path d="M 218 46 L 226 36 L 236 39 L 230 47 Z" className="fill-[#FBF8F1] dark:fill-[#E5DFD3]" />
          <path d="M 306 39 L 316 36 L 324 46 L 312 47 Z" className="fill-[#FBF8F1] dark:fill-[#E5DFD3]" />

          {/* River at bottom of deep gorge */}
          <path d="M 263 96 L 265 108 L 277 108 L 279 96 Z" className="fill-[#0284C7] dark:fill-[#38BDF8]" />

          {/* Uplift arrows UP */}
          <line x1="226" y1="98" x2="226" y2="62" strokeWidth="2" markerEnd={`url(#${uid}-up)`} className="stroke-[#B45309] dark:stroke-[#FBBF24]" />
          <line x1="316" y1="98" x2="316" y2="62" strokeWidth="2" markerEnd={`url(#${uid}-up)`} className="stroke-[#B45309] dark:stroke-[#FBBF24]" />
          <text x="226" y="111" textAnchor="middle" fontSize="7.5" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#9A3412] dark:fill-[#FBBF24]">
            {isHi ? 'उत्थान ↑' : 'Uplift ↑'}
          </text>
          <text x="316" y="111" textAnchor="middle" fontSize="7.5" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#9A3412] dark:fill-[#FBBF24]">
            {isHi ? 'उत्थान ↑' : 'Uplift ↑'}
          </text>

          {/* River sawing arrow DOWN */}
          <line x1="271" y1="42" x2="271" y2="88" strokeWidth="2.2" markerEnd={`url(#${uid}-down)`} className="stroke-[#0369A1] dark:stroke-[#38BDF8]" />
          <text x="271" y="38" textAnchor="middle" fontSize="7.5" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#0369A1] dark:fill-[#7DD3FC]">
            {isHi ? 'आरी कटाव ↓' : 'Sawing ↓'}
          </text>
          <text x="271" y="119" textAnchor="middle" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#0369A1] dark:fill-[#7DD3FC]">
            {isHi ? 'गहरा गॉर्ज' : 'DEEP GORGE'}
          </text>

          {/* Footer examples */}
          <text x="180" y="142" textAnchor="middle" fontSize="8" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#14532D] dark:fill-[#6EE7B7]">
            {isHi ? 'उदाहरण: सिंधु · सतलज · ब्रह्मपुत्र (हिमालय से पुरानी नदियाँ)' : 'Examples: Indus · Sutlej · Brahmaputra (older than Himalayas)'}
          </text>
        </svg>
      );

    // ------------------------------------------------------------------------
    // 2. RIFT VALLEY (HORST & GRABEN)
    // ------------------------------------------------------------------------
    case 'rift-valley':
      return (
        <svg
          viewBox="0 0 360 150"
          role="img"
          aria-label={isHi ? DIAGRAM_META[diagramId].title_hi : DIAGRAM_META[diagramId].title_en}
          className="h-auto w-full select-none"
        >
          <defs>
            <marker id={`${uid}-rdown`} viewBox="0 0 10 10" refX="5" refY="7" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M 1 1 L 5 9 L 9 1 z" className="fill-[#DC2626] dark:fill-[#F87171]" />
            </marker>
            <marker id={`${uid}-rup`} viewBox="0 0 10 10" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M 1 9 L 5 1 L 9 9 z" className="fill-[#14532D] dark:fill-[#6EE7B7]" />
            </marker>
          </defs>

          <rect x="8" y="8" width="344" height="118" rx="8" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />

          {/* Left Horst Block (Vindhya) */}
          <path d="M 20 116 L 20 44 L 106 44 L 128 116 Z" className="fill-[#D6C3A5] stroke-[#8C7355] dark:fill-[#3C3329] dark:stroke-[#786854]" strokeWidth="1.2" />
          <path d="M 20 68 L 113 68" className="stroke-[#A68F70] dark:stroke-[#5C5042]" strokeWidth="1" strokeDasharray="3 2" />
          <path d="M 20 92 L 121 92" className="stroke-[#A68F70] dark:stroke-[#5C5042]" strokeWidth="1" strokeDasharray="3 2" />

          {/* Center Graben Block (Sunk Down) */}
          <path d="M 118 82 L 242 82 L 232 116 L 128 116 Z" className="fill-[#C2AD8D] stroke-[#8C7355] dark:fill-[#2D261F] dark:stroke-[#786854]" strokeWidth="1.2" />
          <path d="M 123 99 L 237 99" className="stroke-[#998264] dark:stroke-[#52463A]" strokeWidth="1" strokeDasharray="3 2" />

          {/* Right Horst Block (Satpura) */}
          <path d="M 232 116 L 254 44 L 340 44 L 340 116 Z" className="fill-[#D6C3A5] stroke-[#8C7355] dark:fill-[#3C3329] dark:stroke-[#786854]" strokeWidth="1.2" />
          <path d="M 247 68 L 340 68" className="stroke-[#A68F70] dark:stroke-[#5C5042]" strokeWidth="1" strokeDasharray="3 2" />
          <path d="M 239 92 L 340 92" className="stroke-[#A68F70] dark:stroke-[#5C5042]" strokeWidth="1" strokeDasharray="3 2" />

          {/* Diagonal Fault Lines */}
          <line x1="102" y1="30" x2="132" y2="122" strokeWidth="2" strokeDasharray="4 3" className="stroke-[#DC2626] dark:stroke-[#F87171]" />
          <line x1="258" y1="30" x2="228" y2="122" strokeWidth="2" strokeDasharray="4 3" className="stroke-[#DC2626] dark:stroke-[#F87171]" />

          {/* River inside Rift Valley */}
          <path d="M 152 82 Q 180 96 208 82 Z" className="fill-[#0284C7] dark:fill-[#38BDF8]" />

          {/* Down arrow in Graben */}
          <line x1="180" y1="44" x2="180" y2="74" strokeWidth="2.2" markerEnd={`url(#${uid}-rdown)`} className="stroke-[#DC2626] dark:stroke-[#F87171]" />

          {/* Up arrows on Horsts */}
          <line x1="62" y1="88" x2="62" y2="56" strokeWidth="1.8" markerEnd={`url(#${uid}-rup)`} className="stroke-[#14532D] dark:stroke-[#6EE7B7]" />
          <line x1="298" y1="88" x2="298" y2="56" strokeWidth="1.8" markerEnd={`url(#${uid}-rup)`} className="stroke-[#14532D] dark:stroke-[#6EE7B7]" />

          {/* Labels */}
          <text x="62" y="25" textAnchor="middle" fontSize="7.5" fontWeight="800" style={{ fontFamily: monoFont }} className="fill-[#14532D] dark:fill-[#6EE7B7]">
            {isHi ? 'हॉर्स्ट (ब्लॉक पर्वत)' : 'HORST / BLOCK MT'}
          </text>
          <text x="62" y="37" textAnchor="middle" fontSize="8.5" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#1A1815] dark:fill-[#F3EFE6]">
            {isHi ? 'विंध्य' : 'Vindhya'}
          </text>

          <text x="180" y="25" textAnchor="middle" fontSize="7.5" fontWeight="800" style={{ fontFamily: monoFont }} className="fill-[#DC2626] dark:fill-[#F87171]">
            {isHi ? 'ग्राबेन / भ्रंश घाटी' : 'GRABEN / RIFT VALLEY'}
          </text>
          <text x="180" y="37" textAnchor="middle" fontSize="7.5" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#5C564C] dark:fill-[#C5BEB2]">
            {isHi ? 'ब्लॉक नीचे धँसा ↓' : 'Block Drops Down ↓'}
          </text>
          <text x="180" y="109" textAnchor="middle" fontSize="8.5" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#0369A1] dark:fill-[#7DD3FC]">
            {isHi ? 'नर्मदा नदी' : 'Narmada River'}
          </text>

          <text x="298" y="25" textAnchor="middle" fontSize="7.5" fontWeight="800" style={{ fontFamily: monoFont }} className="fill-[#14532D] dark:fill-[#6EE7B7]">
            {isHi ? 'हॉर्स्ट (ब्लॉक पर्वत)' : 'HORST / BLOCK MT'}
          </text>
          <text x="298" y="37" textAnchor="middle" fontSize="8.5" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#1A1815] dark:fill-[#F3EFE6]">
            {isHi ? 'सतपुड़ा' : 'Satpura'}
          </text>

          {/* Fault tag */}
          <text x="106" y="122" textAnchor="end" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#DC2626] dark:fill-[#F87171]">
            {isHi ? 'भ्रंश रेखा' : 'FAULT'}
          </text>
          <text x="254" y="122" textAnchor="start" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#DC2626] dark:fill-[#F87171]">
            {isHi ? 'भ्रंश रेखा' : 'FAULT'}
          </text>

          <text x="180" y="142" textAnchor="middle" fontSize="8" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#5C564C] dark:fill-[#C5BEB2]">
            {isHi ? 'क्रम (उत्तर→दक्षिण): विंध्य → नर्मदा → सतपुड़ा → तापी' : 'Order (N → S): Vindhya → Narmada → Satpura → Tapi'}
          </text>
        </svg>
      );

    // ------------------------------------------------------------------------
    // 3. V-SHAPED VS U-SHAPED VALLEY
    // ------------------------------------------------------------------------
    case 'v-vs-u-valley':
      return (
        <svg
          viewBox="0 0 360 150"
          role="img"
          aria-label={isHi ? DIAGRAM_META[diagramId].title_hi : DIAGRAM_META[diagramId].title_en}
          className="h-auto w-full select-none"
        >
          <defs>
            <marker id={`${uid}-vdown`} viewBox="0 0 10 10" refX="5" refY="7" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M 1 1 L 5 9 L 9 1 z" className="fill-[#0369A1] dark:fill-[#38BDF8]" />
            </marker>
            <marker id={`${uid}-scrape`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" className="fill-[#0F766E] dark:fill-[#2DD4BF]" />
            </marker>
          </defs>

          {/* Left: V-Shaped Valley */}
          <rect x="8" y="8" width="166" height="134" rx="8" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <text x="91" y="23" textAnchor="middle" fontSize="8.5" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#0369A1] dark:fill-[#7DD3FC]">
            {isHi ? 'V-आकार घाटी / गॉर्ज' : 'V-SHAPED VALLEY / GORGE'}
          </text>
          {/* V Rock profile */}
          <path d="M 18 112 L 18 36 L 44 36 L 91 100 L 138 36 L 164 36 L 164 112 Z" className="fill-[#CBB697] stroke-[#8C7355] dark:fill-[#3C3329] dark:stroke-[#786854]" strokeWidth="1.2" />
          {/* Fast river at point */}
          <path d="M 81 86 L 91 100 L 101 86 Z" className="fill-[#0284C7] dark:fill-[#38BDF8]" />
          {/* Downward vertical erosion arrow */}
          <line x1="91" y1="42" x2="91" y2="79" strokeWidth="2.2" markerEnd={`url(#${uid}-vdown)`} className="stroke-[#0369A1] dark:stroke-[#38BDF8]" />
          <text x="91" y="38" textAnchor="middle" fontSize="7" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#5C564C] dark:fill-[#C5BEB2]">
            {isHi ? 'तेज़ नदी का सीधा कटाव' : 'Fast river vertical cut'}
          </text>
          <text x="91" y="124" textAnchor="middle" fontSize="7.5" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#1A1815] dark:fill-[#F3EFE6]">
            {isHi ? 'गहरा व संकरा तल' : 'Narrow bottom, steep walls'}
          </text>
          <text x="91" y="135" textAnchor="middle" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#B45309] dark:fill-[#FBBF24]">
            {isHi ? 'सिंधु · भेड़ाघाट · सतकोसिया' : 'Indus · Bhedaghat · Satkosia'}
          </text>

          {/* Right: U-Shaped Valley */}
          <rect x="186" y="8" width="166" height="134" rx="8" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <text x="269" y="23" textAnchor="middle" fontSize="8.5" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#0F766E] dark:fill-[#5EEAD4]">
            {isHi ? 'U-आकार हिमनद घाटी' : 'U-SHAPED GLACIAL VALLEY'}
          </text>
          {/* U Rock profile */}
          <path d="M 196 112 L 196 36 L 216 36 L 222 86 Q 224 102 246 102 L 292 102 Q 314 102 316 86 L 322 36 L 342 36 L 342 112 Z" className="fill-[#CBB697] stroke-[#8C7355] dark:fill-[#3C3329] dark:stroke-[#786854]" strokeWidth="1.2" />
          {/* Glacier ice body */}
          <path d="M 222 68 Q 269 62 316 68 L 315 86 Q 313 101 292 101 L 246 101 Q 225 101 223 86 Z" className="fill-[#BAE6FD]/85 stroke-[#0EA5E9] dark:fill-[#0C4A6E]/80 dark:stroke-[#38BDF8]" strokeWidth="1.1" />
          <text x="269" y="86" textAnchor="middle" fontSize="7.5" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#0369A1] dark:fill-[#E0F2FE]">
            {isHi ? 'हिमनद (Glacier)' : 'GLACIER ICE'}
          </text>
          {/* Scraping arrows outward + down */}
          <line x1="246" y1="78" x2="227" y2="78" strokeWidth="1.6" markerEnd={`url(#${uid}-scrape)`} className="stroke-[#0F766E] dark:stroke-[#2DD4BF]" />
          <line x1="292" y1="78" x2="311" y2="78" strokeWidth="1.6" markerEnd={`url(#${uid}-scrape)`} className="stroke-[#0F766E] dark:stroke-[#2DD4BF]" />
          <text x="269" y="54" textAnchor="middle" fontSize="7" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#5C564C] dark:fill-[#C5BEB2]">
            {isHi ? 'बर्फ दीवारों व तल को घिसती है' : 'Ice scrapes walls & floor'}
          </text>
          <text x="269" y="124" textAnchor="middle" fontSize="7.5" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#1A1815] dark:fill-[#F3EFE6]">
            {isHi ? 'चौड़ा व सपाट तल' : 'Wide flat floor, smooth sides'}
          </text>
          <text x="269" y="135" textAnchor="middle" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#B45309] dark:fill-[#FBBF24]">
            {isHi ? 'ज़ांस्कर · स्पीति · कश्मीर' : 'Zanskar · Spiti · Glacial Valleys'}
          </text>
        </svg>
      );

    // ------------------------------------------------------------------------
    // 4. DRAINAGE PATTERNS (2x2 GRID)
    // ------------------------------------------------------------------------
    case 'drainage-patterns':
      return (
        <svg
          viewBox="0 0 360 150"
          role="img"
          aria-label={isHi ? DIAGRAM_META[diagramId].title_hi : DIAGRAM_META[diagramId].title_en}
          className="h-auto w-full select-none"
        >
          <defs>
            <marker id={`${uid}-dp`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" className="fill-[#0369A1] dark:fill-[#38BDF8]" />
            </marker>
          </defs>

          {/* 1. DENDRITIC (Top-Left) */}
          <rect x="8" y="6" width="168" height="65" rx="7" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <text x="16" y="20" fontSize="8" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#1A1815] dark:fill-[#F3EFE6]">
            {isHi ? '1. वृक्षाकार (Dendritic)' : '1. Dendritic'}
          </text>
          <text x="16" y="31" fontSize="7" fontWeight="600" style={{ fontFamily: labelFont }} className="fill-[#5C564C] dark:fill-[#A39B8E]">
            {isHi ? 'पेड़ की शाखाएँ' : 'Tree branches'}
          </text>
          <text x="16" y="63" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#14532D] dark:fill-[#6EE7B7]">
            {isHi ? 'गंगा · गोदावरी' : 'Ganga · Plains'}
          </text>
          {/* Tree branches drawing */}
          <g className="stroke-[#0284C7] dark:stroke-[#38BDF8]" fill="none" strokeLinecap="round">
            <path d="M 102 58 Q 124 44 162 20" strokeWidth="2.4" />
            <path d="M 116 49 L 104 34" strokeWidth="1.5" />
            <path d="M 134 38 L 122 20" strokeWidth="1.5" />
            <path d="M 128 42 L 152 44" strokeWidth="1.5" />
            <path d="M 145 31 L 164 34" strokeWidth="1.3" />
            <path d="M 110 41 L 114 29" strokeWidth="1.1" />
          </g>

          {/* 2. TRELLIS (Top-Right) */}
          <rect x="184" y="6" width="168" height="65" rx="7" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <text x="192" y="20" fontSize="8" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#1A1815] dark:fill-[#F3EFE6]">
            {isHi ? '2. जालीनुमा (Trellis)' : '2. Trellis'}
          </text>
          <text x="192" y="31" fontSize="7" fontWeight="600" style={{ fontFamily: labelFont }} className="fill-[#5C564C] dark:fill-[#A39B8E]">
            {isHi ? '90° समकोण जोड़' : '90° parallel ridges'}
          </text>
          <text x="192" y="63" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#14532D] dark:fill-[#6EE7B7]">
            {isHi ? 'वलित पर्वत घाटियाँ' : 'Folded Ridges'}
          </text>
          {/* Parallel rock ridges */}
          <rect x="278" y="14" width="6" height="46" rx="2" className="fill-[#D6C3A5] dark:fill-[#3C3329]" />
          <rect x="304" y="14" width="6" height="46" rx="2" className="fill-[#D6C3A5] dark:fill-[#3C3329]" />
          <rect x="330" y="14" width="6" height="46" rx="2" className="fill-[#D6C3A5] dark:fill-[#3C3329]" />
          {/* 90-degree streams */}
          <g className="stroke-[#0284C7] dark:stroke-[#38BDF8]" fill="none" strokeLinecap="round">
            <path d="M 272 58 L 342 58" strokeWidth="2.2" />
            <path d="M 294 14 L 294 58" strokeWidth="1.6" />
            <path d="M 320 14 L 320 58" strokeWidth="1.6" />
            <path d="M 284 26 L 294 26 M 284 42 L 294 42 M 310 22 L 320 22 M 310 38 L 320 38" strokeWidth="1.3" />
          </g>

          {/* 3. RADIAL (Bottom-Left) */}
          <rect x="8" y="79" width="168" height="65" rx="7" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <text x="16" y="93" fontSize="8" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#1A1815] dark:fill-[#F3EFE6]">
            {isHi ? '3. अरीय (Radial)' : '3. Radial'}
          </text>
          <text x="16" y="104" fontSize="7" fontWeight="600" style={{ fontFamily: labelFont }} className="fill-[#5C564C] dark:fill-[#A39B8E]">
            {isHi ? 'शिखर से बाहर की ओर' : 'Outward from dome'}
          </text>
          <text x="16" y="136" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#B45309] dark:fill-[#FBBF24]">
            {isHi ? 'अमरकंटक (नर्मदा/सोन)' : 'Amarkantak Dome'}
          </text>
          {/* Central dome + outward arrows */}
          <circle cx="136" cy="112" r="9" className="fill-[#D6C3A5] stroke-[#B45309] dark:fill-[#3C3329] dark:stroke-[#FBBF24]" strokeWidth="1.3" />
          <circle cx="136" cy="112" r="3" className="fill-[#B45309] dark:fill-[#FBBF24]" />
          <g className="stroke-[#0284C7] dark:stroke-[#38BDF8]" strokeWidth="1.5" markerEnd={`url(#${uid}-dp)`}>
            <line x1="136" y1="101" x2="136" y2="86" />
            <line x1="136" y1="123" x2="136" y2="138" />
            <line x1="125" y1="112" x2="108" y2="112" />
            <line x1="147" y1="112" x2="164" y2="112" />
            <line x1="128" y1="104" x2="116" y2="92" />
            <line x1="144" y1="120" x2="156" y2="132" />
          </g>

          {/* 4. CENTRIPETAL (Bottom-Right) */}
          <rect x="184" y="79" width="168" height="65" rx="7" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <text x="192" y="93" fontSize="8" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#1A1815] dark:fill-[#F3EFE6]">
            {isHi ? '4. अभिकेंद्रीय (Centripetal)' : '4. Centripetal'}
          </text>
          <text x="192" y="104" fontSize="7" fontWeight="600" style={{ fontFamily: labelFont }} className="fill-[#5C564C] dark:fill-[#A39B8E]">
            {isHi ? 'चारों ओर से झील में' : 'Inward into basin'}
          </text>
          <text x="192" y="136" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#0F766E] dark:fill-[#5EEAD4]">
            {isHi ? 'लोकतक · सांभर झील' : 'Loktak · Sambhar'}
          </text>
          {/* Central lake + inward arrows */}
          <circle cx="314" cy="112" r="10" className="fill-[#0284C7]/25 stroke-[#0284C7] dark:fill-[#38BDF8]/25 dark:stroke-[#38BDF8]" strokeWidth="1.4" />
          <g className="stroke-[#0284C7] dark:stroke-[#38BDF8]" strokeWidth="1.5" markerEnd={`url(#${uid}-dp)`}>
            <line x1="314" y1="84" x2="314" y2="99" />
            <line x1="314" y1="140" x2="314" y2="125" />
            <line x1="286" y1="112" x2="301" y2="112" />
            <line x1="342" y1="112" x2="327" y2="112" />
            <line x1="294" y1="92" x2="305" y2="103" />
            <line x1="334" y1="132" x2="323" y2="121" />
          </g>
        </svg>
      );

    // ------------------------------------------------------------------------
    // 5. ESTUARY VS DELTA
    // ------------------------------------------------------------------------
    case 'estuary-vs-delta':
      return (
        <svg
          viewBox="0 0 360 150"
          role="img"
          aria-label={isHi ? DIAGRAM_META[diagramId].title_hi : DIAGRAM_META[diagramId].title_en}
          className="h-auto w-full select-none"
        >
          <defs>
            <marker id={`${uid}-ed`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" className="fill-[#FBF8F1] dark:fill-[#0B1116]" />
            </marker>
          </defs>

          {/* Left: ESTUARY */}
          <rect x="8" y="8" width="166" height="134" rx="8" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <text x="91" y="22" textAnchor="middle" fontSize="8.5" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#0369A1] dark:fill-[#7DD3FC]">
            {isHi ? 'ज्वारनदमुख (ESTUARY)' : 'ESTUARY (Funnel Mouth)'}
          </text>
          {/* Land & Sea top-down */}
          <rect x="16" y="30" width="150" height="76" rx="6" className="fill-[#0284C7]/20 dark:fill-[#0C4A6E]/55" />
          {/* Coastland left side opening into funnel */}
          <path d="M 16 30 L 106 30 Q 100 50 74 58 L 16 60 Z" className="fill-[#D6C3A5] stroke-[#8C7355] dark:fill-[#3C3329] dark:stroke-[#786854]" strokeWidth="1" />
          <path d="M 16 106 L 106 106 Q 100 86 74 78 L 16 76 Z" className="fill-[#D6C3A5] stroke-[#8C7355] dark:fill-[#3C3329] dark:stroke-[#786854]" strokeWidth="1" />
          {/* Deep funnel stream */}
          <path d="M 16 60 L 74 58 Q 104 48 124 38 L 124 98 Q 104 88 74 78 L 16 76 Z" className="fill-[#0284C7] dark:fill-[#38BDF8]" />
          <line x1="28" y1="68" x2="108" y2="68" strokeWidth="2" markerEnd={`url(#${uid}-ed)`} className="stroke-[#FBF8F1] dark:stroke-[#0B1116]" />
          {/* Sea waves */}
          <path d="M 134 52 Q 140 48 146 52 Q 152 56 158 52" fill="none" strokeWidth="1.4" className="stroke-[#0369A1] dark:stroke-[#7DD3FC]" />
          <path d="M 134 72 Q 140 68 146 72 Q 152 76 158 72" fill="none" strokeWidth="1.4" className="stroke-[#0369A1] dark:stroke-[#7DD3FC]" />
          <text x="146" y="96" textAnchor="middle" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#0369A1] dark:fill-[#7DD3FC]">
            {isHi ? 'सागर' : 'SEA'}
          </text>
          <text x="91" y="121" textAnchor="middle" fontSize="7.5" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#1A1815] dark:fill-[#F3EFE6]">
            {isHi ? 'तेज़ प्रवाह · गाद नहीं जमती' : 'Single fast funnel · No silt'}
          </text>
          <text x="91" y="134" textAnchor="middle" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#B45309] dark:fill-[#FBBF24]">
            {isHi ? 'नर्मदा · तापी (अरब सागर)' : 'Narmada · Tapi (West Coast)'}
          </text>

          {/* Right: DELTA */}
          <rect x="186" y="8" width="166" height="134" rx="8" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <text x="269" y="22" textAnchor="middle" fontSize="8.5" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#14532D] dark:fill-[#6EE7B7]">
            {isHi ? 'डेल्टा (DELTA)' : 'DELTA (Branching Silt Fan)'}
          </text>
          <rect x="194" y="30" width="150" height="76" rx="6" className="fill-[#0284C7]/20 dark:fill-[#0C4A6E]/55" />
          {/* Left bank land */}
          <rect x="194" y="30" width="44" height="76" className="fill-[#D6C3A5] dark:fill-[#3C3329]" />
          {/* Triangular delta silt body */}
          <path d="M 238 56 Q 278 36 312 40 Q 320 68 312 96 Q 278 100 238 80 Z" className="fill-[#C5A86E] stroke-[#8C7355] dark:fill-[#4B412D] dark:stroke-[#786854]" strokeWidth="1" />
          {/* Distributary river channels splitting through silt */}
          <g className="stroke-[#0284C7] dark:stroke-[#38BDF8]" fill="none" strokeLinecap="round">
            <path d="M 194 68 L 244 68" strokeWidth="6" />
            <path d="M 242 68 Q 272 52 316 44" strokeWidth="2.8" />
            <path d="M 242 68 Q 276 64 322 62" strokeWidth="2.6" />
            <path d="M 242 68 Q 276 74 320 79" strokeWidth="2.6" />
            <path d="M 242 68 Q 270 86 314 94" strokeWidth="2.4" />
            <path d="M 272 55 L 288 64 M 278 75 L 296 86" strokeWidth="1.5" />
          </g>
          {/* Green silt islands highlight */}
          <ellipse cx="294" cy="54" rx="8" ry="3.5" className="fill-[#15803D]/60 dark:fill-[#34A876]/60" />
          <ellipse cx="296" cy="71" rx="9" ry="3.5" className="fill-[#15803D]/60 dark:fill-[#34A876]/60" />
          <text x="331" y="96" textAnchor="middle" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#0369A1] dark:fill-[#7DD3FC]">
            {isHi ? 'सागर' : 'SEA'}
          </text>
          <text x="269" y="121" textAnchor="middle" fontSize="7.5" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#1A1815] dark:fill-[#F3EFE6]">
            {isHi ? 'धीमी नदी · गाद द्वीप व वितरिकाएँ' : 'Slow river · Silt islands'}
          </text>
          <text x="269" y="134" textAnchor="middle" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#B45309] dark:fill-[#FBBF24]">
            {isHi ? 'गंगा · गोदावरी · कृष्णा' : 'Ganga · Godavari · Krishna'}
          </text>
        </svg>
      );

    // ------------------------------------------------------------------------
    // 6. OXBOW MEANDER + BRAIDED CHANNEL
    // ------------------------------------------------------------------------
    case 'oxbow-meander':
      return (
        <svg
          viewBox="0 0 360 150"
          role="img"
          aria-label={isHi ? DIAGRAM_META[diagramId].title_hi : DIAGRAM_META[diagramId].title_en}
          className="h-auto w-full select-none"
        >
          {/* Step 1: Meander */}
          <rect x="8" y="6" width="102" height="92" rx="7" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <text x="59" y="19" textAnchor="middle" fontSize="7.5" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#1A1815] dark:fill-[#F3EFE6]">
            {isHi ? '1. विसर्प (Meander)' : '1. Meander Loop'}
          </text>
          <path d="M 16 66 C 34 66, 30 28, 59 28 C 88 28, 84 66, 102 66" fill="none" strokeWidth="7" strokeLinecap="round" className="stroke-[#0284C7] dark:stroke-[#38BDF8]" />
          <text x="59" y="88" textAnchor="middle" fontSize="7" fontWeight="600" style={{ fontFamily: labelFont }} className="fill-[#5C564C] dark:fill-[#A39B8E]">
            {isHi ? 'S-मोड़ बढ़ता है' : 'S-bend widens'}
          </text>

          {/* Arrow 1 -> 2 */}
          <path d="M 114 52 L 124 52 M 120 48 L 125 52 L 120 56" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="stroke-[#B45309] dark:stroke-[#FBBF24]" />

          {/* Step 2: Neck Cut-off */}
          <rect x="129" y="6" width="102" height="92" rx="7" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <text x="180" y="19" textAnchor="middle" fontSize="7.5" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#9A3412] dark:fill-[#FBBF24]">
            {isHi ? '2. संकरा गला कटाव' : '2. Neck Cut-off'}
          </text>
          <path d="M 137 66 C 170 66, 146 28, 180 28 C 214 28, 190 66, 223 66" fill="none" strokeWidth="7" strokeLinecap="round" className="stroke-[#0284C7] dark:stroke-[#38BDF8]" />
          {/* Flood shortcut line */}
          <line x1="162" y1="65" x2="198" y2="65" strokeWidth="2.4" strokeDasharray="3 2" className="stroke-[#DC2626] dark:stroke-[#F87171]" />
          <text x="180" y="88" textAnchor="middle" fontSize="7" fontWeight="600" style={{ fontFamily: labelFont }} className="fill-[#5C564C] dark:fill-[#A39B8E]">
            {isHi ? 'बाढ़ सीधा रास्ता काटती है' : 'Flood cuts straight'}
          </text>

          {/* Arrow 2 -> 3 */}
          <path d="M 235 52 L 245 52 M 241 48 L 246 52 L 241 56" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="stroke-[#B45309] dark:stroke-[#FBBF24]" />

          {/* Step 3: Oxbow Lake */}
          <rect x="250" y="6" width="102" height="92" rx="7" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <text x="301" y="19" textAnchor="middle" fontSize="7.5" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#14532D] dark:fill-[#6EE7B7]">
            {isHi ? '3. गोखुर झील' : '3. Oxbow Lake'}
          </text>
          {/* Cutoff crescent */}
          <path d="M 282 52 C 276 28, 326 28, 320 52" fill="none" strokeWidth="6.5" strokeLinecap="round" className="stroke-[#0EA5E9]/70 dark:stroke-[#38BDF8]/75" />
          {/* New straight river */}
          <line x1="258" y1="68" x2="344" y2="68" strokeWidth="6.5" strokeLinecap="round" className="stroke-[#0284C7] dark:stroke-[#38BDF8]" />
          <text x="301" y="88" textAnchor="middle" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#14532D] dark:fill-[#6EE7B7]">
            {isHi ? 'कांवर झील (बिहार)' : 'Kanwar Lake (Bihar)'}
          </text>

          {/* Bottom Strip: Braided Channel (Majuli) */}
          <rect x="8" y="105" width="344" height="39" rx="7" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <text x="18" y="121" fontSize="7.5" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#1A1815] dark:fill-[#F3EFE6]">
            {isHi ? 'गुंफित जलमार्ग:' : 'Braided Channels:'}
          </text>
          <text x="18" y="135" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#B45309] dark:fill-[#FBBF24]">
            {isHi ? 'माजुली (ब्रह्मपुत्र)' : 'Majuli (Brahmaputra)'}
          </text>
          {/* Interwoven braided streams + sandbars */}
          <g className="stroke-[#0284C7] dark:stroke-[#38BDF8]" fill="none" strokeWidth="2.4" strokeLinecap="round">
            <path d="M 122 124 Q 158 110 202 124 Q 246 138 294 124 Q 320 116 344 124" />
            <path d="M 122 124 Q 162 138 208 124 Q 252 110 300 124 Q 324 132 344 124" />
          </g>
          <ellipse cx="164" cy="124" rx="18" ry="5" className="fill-[#C5A86E] dark:fill-[#574931]" />
          <ellipse cx="250" cy="124" rx="22" ry="5.5" className="fill-[#15803D]/70 dark:fill-[#34A876]/70" />
          <text x="250" y="126.5" textAnchor="middle" fontSize="6.5" fontWeight="800" style={{ fontFamily: monoFont }} className="fill-[#FBF8F1] dark:fill-[#141311]">
            MAJULI
          </text>
        </svg>
      );

    // ------------------------------------------------------------------------
    // 7. BHABAR -> TERAI -> BHANGAR / KHADAR
    // ------------------------------------------------------------------------
    case 'bhabar-terai':
      return (
        <svg
          viewBox="0 0 360 150"
          role="img"
          aria-label={isHi ? DIAGRAM_META[diagramId].title_hi : DIAGRAM_META[diagramId].title_en}
          className="h-auto w-full select-none"
        >
          <rect x="8" y="8" width="344" height="134" rx="8" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />

          {/* Zone vertical dividers */}
          <line x1="82" y1="16" x2="82" y2="134" strokeWidth="1" strokeDasharray="3 3" className="stroke-[#DED5C3] dark:stroke-[#2E2A24]" />
          <line x1="168" y1="16" x2="168" y2="134" strokeWidth="1" strokeDasharray="3 3" className="stroke-[#DED5C3] dark:stroke-[#2E2A24]" />
          <line x1="252" y1="16" x2="252" y2="134" strokeWidth="1" strokeDasharray="3 3" className="stroke-[#DED5C3] dark:stroke-[#2E2A24]" />

          {/* Ground terrain profile */}
          <path d="M 14 128 L 14 34 L 46 42 L 82 78 L 168 92 L 252 98 L 298 98 L 310 108 L 346 108 L 346 128 Z" className="fill-[#D6C3A5] stroke-[#8C7355] dark:fill-[#3C3329] dark:stroke-[#786854]" strokeWidth="1.2" />

          {/* Bhabar Pebbles/Boulders */}
          <g className="fill-[#A89477] stroke-[#78654C] dark:fill-[#5E5243] dark:stroke-[#8C7A65]" strokeWidth="0.9">
            <circle cx="96" cy="87" r="5" />
            <circle cx="110" cy="91" r="6" />
            <circle cx="126" cy="90" r="5.5" />
            <circle cx="141" cy="94" r="5" />
            <circle cx="155" cy="94" r="4.5" />
            <circle cx="104" cy="100" r="4.5" />
            <circle cx="120" cy="102" r="5" />
            <circle cx="136" cy="103" r="4.5" />
          </g>

          {/* Terai Marsh + Lush Reeds */}
          <rect x="172" y="95" width="76" height="6" rx="2" className="fill-[#0284C7]/55 dark:fill-[#38BDF8]/50" />
          <g className="stroke-[#15803D] dark:stroke-[#4ADE80]" strokeWidth="1.6" strokeLinecap="round">
            <line x1="184" y1="95" x2="181" y2="82" />
            <line x1="187" y1="95" x2="189" y2="80" />
            <line x1="208" y1="96" x2="205" y2="82" />
            <line x1="211" y1="96" x2="214" y2="81" />
            <line x1="232" y1="97" x2="229" y2="84" />
            <line x1="236" y1="97" x2="239" y2="83" />
          </g>

          {/* River flow: visible on Shivalik -> dashed UNDERGROUND in Bhabar -> re-emerges in Terai -> Khadar channel */}
          <path d="M 38 40 L 82 78" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-[#0284C7] dark:stroke-[#38BDF8]" />
          <path d="M 82 78 Q 124 114 170 96" fill="none" strokeWidth="2.4" strokeDasharray="4 3" className="stroke-[#0284C7] dark:stroke-[#38BDF8]" />
          <path d="M 170 96 L 252 98" fill="none" strokeWidth="2.6" className="stroke-[#0284C7] dark:stroke-[#38BDF8]" />
          {/* Khadar River Channel */}
          <path d="M 314 108 Q 328 118 342 108 Z" className="fill-[#0284C7] dark:fill-[#38BDF8]" />

          {/* Top Headers */}
          <text x="46" y="24" textAnchor="middle" fontSize="8" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#1A1815] dark:fill-[#F3EFE6]">
            {isHi ? 'शिवालिक' : 'Shivalik'}
          </text>
          <text x="125" y="24" textAnchor="middle" fontSize="8.5" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#9A3412] dark:fill-[#FBBF24]">
            {isHi ? 'भाबर (Bhabar)' : 'Bhabar'}
          </text>
          <text x="125" y="36" textAnchor="middle" fontSize="7" fontWeight="600" style={{ fontFamily: labelFont }} className="fill-[#5C564C] dark:fill-[#C5BEB2]">
            {isHi ? 'बड़े कंकड़-पत्थर' : 'Porous pebbles'}
          </text>
          <text x="125" y="47" textAnchor="middle" fontSize="7" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#0369A1] dark:fill-[#7DD3FC]">
            {isHi ? 'नदी लुप्त होती है' : 'River vanishes ↓'}
          </text>

          <text x="210" y="24" textAnchor="middle" fontSize="8.5" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#14532D] dark:fill-[#6EE7B7]">
            {isHi ? 'तराई (Terai)' : 'Terai'}
          </text>
          <text x="210" y="36" textAnchor="middle" fontSize="7" fontWeight="600" style={{ fontFamily: labelFont }} className="fill-[#5C564C] dark:fill-[#C5BEB2]">
            {isHi ? 'नदी पुनः प्रकट' : 'River re-emerges ↑'}
          </text>
          <text x="210" y="47" textAnchor="middle" fontSize="7" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#14532D] dark:fill-[#6EE7B7]">
            {isHi ? 'दलदली व घने वन' : 'Marshy · Dudhwa'}
          </text>

          <text x="300" y="24" textAnchor="middle" fontSize="8" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#1A1815] dark:fill-[#F3EFE6]">
            {isHi ? 'बांगर / खादर' : 'Bhangar / Khadar'}
          </text>
          <text x="278" y="88" textAnchor="middle" fontSize="7" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#78350F] dark:fill-[#FDE68A]">
            {isHi ? 'बांगर (पुरानी)' : 'Bhangar (Old)'}
          </text>
          <text x="328" y="96" textAnchor="middle" fontSize="7" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#0369A1] dark:fill-[#7DD3FC]">
            {isHi ? 'खादर (नई)' : 'Khadar'}
          </text>

          <text x="180" y="138" textAnchor="middle" fontSize="7.2" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#5C564C] dark:fill-[#A39B8E]">
            {isHi ? 'उत्तर → दक्षिण क्रम: शिवालिक → भाबर → तराई → बांगर → खादर' : 'North → South Sequence: Shivalik → Bhabar → Terai → Bhangar → Khadar'}
          </text>
        </svg>
      );

    // ------------------------------------------------------------------------
    // 8. OROGRAPHIC RAINFALL & RAIN SHADOW
    // ------------------------------------------------------------------------
    case 'orographic-rainshadow':
      return (
        <svg
          viewBox="0 0 360 150"
          role="img"
          aria-label={isHi ? DIAGRAM_META[diagramId].title_hi : DIAGRAM_META[diagramId].title_en}
          className="h-auto w-full select-none"
        >
          <defs>
            <marker id={`${uid}-wet`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" className="fill-[#0369A1] dark:fill-[#38BDF8]" />
            </marker>
            <marker id={`${uid}-dry`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" className="fill-[#D97706] dark:fill-[#FBBF24]" />
            </marker>
          </defs>

          <rect x="8" y="8" width="344" height="134" rx="8" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />

          {/* Arabian Sea left strip */}
          <rect x="14" y="110" width="76" height="16" rx="2" className="fill-[#0284C7]/75 dark:fill-[#0284C7]/80" />
          <text x="52" y="121" textAnchor="middle" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#FBF8F1]">
            {isHi ? 'अरब सागर' : 'SEA / MOIST'}
          </text>

          {/* Mountain Barrier (Western Ghats -> Deccan Plateau) */}
          <path d="M 90 126 L 90 110 L 176 42 L 246 92 L 346 96 L 346 126 Z" className="fill-[#CBB697] stroke-[#8C7355] dark:fill-[#3C3329] dark:stroke-[#786854]" strokeWidth="1.2" />
          {/* Lush green strip on Windward slope */}
          <path d="M 90 110 L 176 42 L 176 52 L 98 114 Z" className="fill-[#15803D]/65 dark:fill-[#34A876]/60" />

          {/* Rain Clouds on Windward Side */}
          <g className="fill-[#64748B] dark:fill-[#94A3B8]">
            <circle cx="116" cy="40" r="11" />
            <circle cx="132" cy="34" r="13" />
            <circle cx="149" cy="40" r="11" />
            <rect x="114" y="40" width="36" height="11" />
          </g>
          {/* Rain streaks */}
          <g className="stroke-[#0284C7] dark:stroke-[#38BDF8]" strokeWidth="1.5" strokeLinecap="round">
            <line x1="114" y1="56" x2="108" y2="74" />
            <line x1="126" y1="56" x2="120" y2="76" />
            <line x1="138" y1="56" x2="132" y2="72" />
            <line x1="149" y1="56" x2="144" y2="66" />
          </g>

          {/* Moist rising wind arrow */}
          <path d="M 28 98 Q 74 96 110 66" fill="none" strokeWidth="2.2" markerEnd={`url(#${uid}-wet)`} className="stroke-[#0369A1] dark:stroke-[#38BDF8]" />

          {/* Dry sinking wind arrow on Leeward side */}
          <path d="M 196 44 Q 246 46 286 78" fill="none" strokeWidth="2.2" strokeDasharray="4 3" markerEnd={`url(#${uid}-dry)`} className="stroke-[#D97706] dark:stroke-[#FBBF24]" />

          {/* Dry Sun Icon on Leeward side */}
          <circle cx="320" cy="34" r="9" className="fill-[#F59E0B] dark:fill-[#FBBF24]" />
          <g className="stroke-[#F59E0B] dark:stroke-[#FBBF24]" strokeWidth="1.4" strokeLinecap="round">
            <line x1="320" y1="19" x2="320" y2="22" />
            <line x1="320" y1="46" x2="320" y2="49" />
            <line x1="305" y1="34" x2="308" y2="34" />
            <line x1="332" y1="34" x2="335" y2="34" />
          </g>

          {/* Labels */}
          <text x="58" y="23" textAnchor="middle" fontSize="8" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#0369A1] dark:fill-[#7DD3FC]">
            {isHi ? 'पवन-अभिमुख ढाल' : 'WINDWARD SIDE'}
          </text>
          <text x="58" y="34" textAnchor="middle" fontSize="7" fontWeight="600" style={{ fontFamily: labelFont }} className="fill-[#14532D] dark:fill-[#6EE7B7]">
            {isHi ? 'भारी वर्षा (>250 cm)' : 'Heavy Rain (>250 cm)'}
          </text>

          <text x="252" y="23" textAnchor="middle" fontSize="8" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#B45309] dark:fill-[#FBBF24]">
            {isHi ? 'वृष्टि छाया (LEEWARD)' : 'LEEWARD RAIN SHADOW'}
          </text>
          <text x="252" y="34" textAnchor="middle" fontSize="7" fontWeight="600" style={{ fontFamily: labelFont }} className="fill-[#5C564C] dark:fill-[#C5BEB2]">
            {isHi ? 'शुष्क हवा नीचे उतरती है' : 'Dry air sinks & warms'}
          </text>

          <text x="176" y="116" textAnchor="middle" fontSize="7.5" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#1A1815] dark:fill-[#F3EFE6]">
            {isHi ? 'पश्चिमी घाट' : 'Western Ghats'}
          </text>
          <text x="296" y="116" textAnchor="middle" fontSize="7.5" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#9A3412] dark:fill-[#FDE68A]">
            {isHi ? 'दक्कन / पुणे (शुष्क)' : 'Deccan / Pune (Dry)'}
          </text>

          <text x="180" y="138" textAnchor="middle" fontSize="7.2" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#5C564C] dark:fill-[#A39B8E]">
            {isHi ? 'कोंकण-मालाबार: भारी वर्षा · मराठवाड़ा-शिलॉन्ग: वृष्टि छाया' : 'Konkan / Malabar = Wet · Pune / Vidarbha / Shillong = Rain Shadow'}
          </text>
        </svg>
      );

    // ------------------------------------------------------------------------
    // 9. CORAL ATOLL & COASTAL LAGOON
    // ------------------------------------------------------------------------
    case 'coral-atoll-lagoon':
      return (
        <svg
          viewBox="0 0 360 150"
          role="img"
          aria-label={isHi ? DIAGRAM_META[diagramId].title_hi : DIAGRAM_META[diagramId].title_en}
          className="h-auto w-full select-none"
        >
          {/* Left Panel: Coral Atoll */}
          <rect x="8" y="8" width="166" height="134" rx="8" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <text x="91" y="22" textAnchor="middle" fontSize="8" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#0F766E] dark:fill-[#5EEAD4]">
            {isHi ? 'प्रवाल एटॉल + लैगून' : 'CORAL ATOLL + LAGOON'}
          </text>
          {/* Ocean water box */}
          <rect x="16" y="48" width="150" height="62" rx="4" className="fill-[#0284C7]/25 dark:fill-[#0C4A6E]/60" />
          {/* Sinking volcanic seamount underwater */}
          <path d="M 32 110 L 58 68 L 91 74 L 124 68 L 150 110 Z" className="fill-[#78716C]/70 stroke-[#57534E] dark:fill-[#44403C] dark:stroke-[#78716C]" strokeWidth="1" />
          {/* Dashed former peak */}
          <path d="M 58 68 L 91 34 L 124 68" fill="none" strokeWidth="1.2" strokeDasharray="3 2" className="stroke-[#78716C] dark:stroke-[#A8A29E]" />
          <text x="91" y="96" textAnchor="middle" fontSize="6.8" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#FBF8F1] dark:fill-[#E5DFD3]">
            {isHi ? 'डूबता ज्वालामुखी ↓' : 'Sinking Volcano ↓'}
          </text>
          {/* Coral reef walls rising to sea level */}
          <path d="M 46 68 Q 52 42 62 46 L 64 68 Z" className="fill-[#E11D48]/80 dark:fill-[#FB7185]" />
          <path d="M 118 68 L 120 46 Q 130 42 136 68 Z" className="fill-[#E11D48]/80 dark:fill-[#FB7185]" />
          {/* Calm turquoise lagoon */}
          <rect x="63" y="48" width="56" height="20" className="fill-[#14B8A6]/45 dark:fill-[#2DD4BF]/40" />
          <text x="91" y="61" textAnchor="middle" fontSize="7" fontWeight="800" style={{ fontFamily: monoFont }} className="fill-[#0F766E] dark:fill-[#99F6E4]">
            {isHi ? 'लैगून' : 'LAGOON'}
          </text>
          <text x="91" y="123" textAnchor="middle" fontSize="7.2" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#1A1815] dark:fill-[#F3EFE6]">
            {isHi ? 'प्रवाल वलय (Coral Ring)' : 'Coral ring encloses lagoon'}
          </text>
          <text x="91" y="135" textAnchor="middle" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#B45309] dark:fill-[#FBBF24]">
            {isHi ? 'लक्षद्वीप (प्रवाल द्वीप)' : 'Lakshadweep Atolls'}
          </text>

          {/* Right Panel: Coastal Sandbar Lagoon */}
          <rect x="186" y="8" width="166" height="134" rx="8" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <text x="269" y="22" textAnchor="middle" fontSize="8" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#0369A1] dark:fill-[#7DD3FC]">
            {isHi ? 'तटीय लैगून / कयाल' : 'COASTAL LAGOON / KAYAL'}
          </text>
          {/* Water */}
          <rect x="194" y="48" width="150" height="62" rx="4" className="fill-[#0284C7]/25 dark:fill-[#0C4A6E]/60" />
          {/* Mainland Left */}
          <path d="M 194 110 L 194 42 L 226 42 L 236 84 L 344 96 L 344 110 Z" className="fill-[#D6C3A5] stroke-[#8C7355] dark:fill-[#3C3329] dark:stroke-[#786854]" strokeWidth="1" />
          {/* Coastal Sandbar / Spit */}
          <path d="M 282 90 Q 294 42 304 92 Z" className="fill-[#EAB308]/80 stroke-[#B45309] dark:fill-[#CA8A04] dark:stroke-[#FDE047]" strokeWidth="1" />
          {/* Brackish Lagoon fill */}
          <path d="M 227 52 L 290 52 L 285 88 L 236 84 Z" className="fill-[#14B8A6]/45 dark:fill-[#2DD4BF]/40" />
          <text x="259" y="72" textAnchor="middle" fontSize="7" fontWeight="800" style={{ fontFamily: monoFont }} className="fill-[#0F766E] dark:fill-[#99F6E4]">
            {isHi ? 'खारा लैगून' : 'LAGOON'}
          </text>
          <text x="293" y="40" textAnchor="middle" fontSize="7" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#9A3412] dark:fill-[#FDE68A]">
            {isHi ? 'बालू रोधिका' : 'Sandbar'}
          </text>
          <text x="325" y="72" textAnchor="middle" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#0369A1] dark:fill-[#7DD3FC]">
            {isHi ? 'सागर' : 'SEA'}
          </text>
          <text x="269" y="123" textAnchor="middle" fontSize="7.2" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#1A1815] dark:fill-[#F3EFE6]">
            {isHi ? 'बालू-रोधिका से घिरा उथला जल' : 'Sandbar traps brackish bay'}
          </text>
          <text x="269" y="135" textAnchor="middle" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#B45309] dark:fill-[#FBBF24]">
            {isHi ? 'चिल्का · पुलिकट · वेम्बनाड' : 'Chilika · Pulicat · Vembanad'}
          </text>
        </svg>
      );

    // ------------------------------------------------------------------------
    // 10. CONSEQUENT VS SUPERIMPOSED RIVER
    // ------------------------------------------------------------------------
    case 'consequent-superimposed':
      return (
        <svg
          viewBox="0 0 360 150"
          role="img"
          aria-label={isHi ? DIAGRAM_META[diagramId].title_hi : DIAGRAM_META[diagramId].title_en}
          className="h-auto w-full select-none"
        >
          <defs>
            <marker id={`${uid}-cs`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" className="fill-[#0369A1] dark:fill-[#38BDF8]" />
            </marker>
          </defs>

          {/* Left: CONSEQUENT */}
          <rect x="8" y="8" width="166" height="134" rx="8" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <text x="91" y="23" textAnchor="middle" fontSize="8" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#14532D] dark:fill-[#6EE7B7]">
            {isHi ? 'अनुवर्ती नदी (CONSEQUENT)' : 'CONSEQUENT RIVER'}
          </text>
          {/* Sloping natural rock block */}
          <path d="M 18 112 L 18 46 L 164 88 L 164 112 Z" className="fill-[#D6C3A5] stroke-[#8C7355] dark:fill-[#3C3329] dark:stroke-[#786854]" strokeWidth="1.2" />
          <line x1="18" y1="68" x2="164" y2="108" strokeWidth="1" strokeDasharray="3 2" className="stroke-[#A68F70] dark:stroke-[#5C5042]" />
          {/* River flowing smoothly down slope */}
          <path d="M 24 44 L 154 81" fill="none" strokeWidth="3.2" markerEnd={`url(#${uid}-cs)`} className="stroke-[#0284C7] dark:stroke-[#38BDF8]" />
          <text x="91" y="124" textAnchor="middle" fontSize="7.3" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#1A1815] dark:fill-[#F3EFE6]">
            {isHi ? 'प्राकृतिक ढाल के साथ बहती है' : 'Follows natural land slope'}
          </text>
          <text x="91" y="135" textAnchor="middle" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#B45309] dark:fill-[#FBBF24]">
            {isHi ? 'गोदावरी · कृष्णा · कावेरी' : 'Godavari · Krishna · Kaveri'}
          </text>

          {/* Right: SUPERIMPOSED */}
          <rect x="186" y="8" width="166" height="134" rx="8" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <text x="269" y="23" textAnchor="middle" fontSize="8" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#9A3412] dark:fill-[#FBBF24]">
            {isHi ? 'अध्यारोपित (SUPERIMPOSED)' : 'SUPERIMPOSED RIVER'}
          </text>
          {/* Eroded soft top layer (dashed ghost) */}
          <rect x="196" y="34" width="146" height="28" rx="2" fill="none" strokeWidth="1.2" strokeDasharray="4 3" className="stroke-[#B45309]/70 dark:stroke-[#FBBF24]/70" />
          <text x="232" y="49" textAnchor="middle" fontSize="6.8" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#9A3412] dark:fill-[#FDE68A]">
            {isHi ? 'कटी मुलायम परत' : 'Eroded soft top'}
          </text>
          {/* Buried hard folded rock underneath */}
          <path d="M 196 112 L 196 66 L 254 66 L 269 94 L 284 66 L 342 66 L 342 112 Z" className="fill-[#94A3B8]/55 stroke-[#475569] dark:fill-[#334155] dark:stroke-[#94A3B8]" strokeWidth="1.2" />
          {/* Tilted hard rock hatching */}
          <g className="stroke-[#64748B]/55 dark:stroke-[#64748B]" strokeWidth="1">
            <line x1="208" y1="112" x2="226" y2="66" />
            <line x1="226" y1="112" x2="244" y2="66" />
            <line x1="294" y1="112" x2="312" y2="66" />
            <line x1="312" y1="112" x2="330" y2="66" />
          </g>
          {/* River cutting straight down into buried hard rock */}
          <line x1="269" y1="38" x2="269" y2="82" strokeWidth="2.4" markerEnd={`url(#${uid}-cs)`} className="stroke-[#0284C7] dark:stroke-[#38BDF8]" />
          <path d="M 261 84 L 269 95 L 277 84 Z" className="fill-[#0284C7] dark:fill-[#38BDF8]" />
          <text x="269" y="124" textAnchor="middle" fontSize="7.3" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#1A1815] dark:fill-[#F3EFE6]">
            {isHi ? 'दबी कठोर चट्टान को काटती है' : 'Cuts into buried hard rock'}
          </text>
          <text x="269" y="135" textAnchor="middle" fontSize="7" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#B45309] dark:fill-[#FBBF24]">
            {isHi ? 'चंबल · दामोदर · स्वर्णरेखा' : 'Chambal · Damodar · Banas'}
          </text>
        </svg>
      );

    // ------------------------------------------------------------------------
    // 11. MOUNTAIN PASS (LA / GHAT)
    // ------------------------------------------------------------------------
    case 'mountain-pass':
      return (
        <svg
          viewBox="0 0 360 150"
          role="img"
          aria-label={isHi ? DIAGRAM_META[diagramId].title_hi : DIAGRAM_META[diagramId].title_en}
          className="h-auto w-full select-none"
        >
          <defs>
            <marker id={`${uid}-pass`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" className="fill-[#B45309] dark:fill-[#FBBF24]" />
            </marker>
          </defs>

          <rect x="8" y="8" width="344" height="118" rx="8" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />

          {/* Distant Valley Sky & Backdrop */}
          <path d="M 140 86 Q 180 62 220 86 Z" className="fill-[#BAE6FD]/40 dark:fill-[#0C4A6E]/35" />

          {/* Two Tall Peaks with a low U-Notch Saddle between */}
          <path d="M 16 122 L 88 26 L 146 76 Q 180 94 214 76 L 272 26 L 344 122 Z" className="fill-[#CBB697] stroke-[#8C7355] dark:fill-[#3C3329] dark:stroke-[#786854]" strokeWidth="1.3" />
          {/* Snow caps on both peaks */}
          <path d="M 70 50 L 88 26 L 106 42 L 92 48 L 80 44 Z" className="fill-[#FBF8F1] dark:fill-[#E5DFD3]" />
          <path d="M 254 42 L 272 26 L 290 50 L 276 44 L 264 48 Z" className="fill-[#FBF8F1] dark:fill-[#E5DFD3]" />

          {/* Winding Trade / River Route through Saddle Notch */}
          <path d="M 122 122 Q 168 108 180 86 Q 190 68 206 54" fill="none" strokeWidth="3" strokeDasharray="5 3" markerEnd={`url(#${uid}-pass)`} className="stroke-[#B45309] dark:stroke-[#FBBF24]" />

          {/* Pass / La Callout */}
          <rect x="132" y="18" width="96" height="24" rx="5" className="fill-[#14532D] dark:fill-[#34A876]" />
          <text x="180" y="33" textAnchor="middle" fontSize="8" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#FBF8F1] dark:fill-[#141311]">
            {isHi ? 'दर्रा / ला (PASS)' : 'PASS / LA / GHAT'}
          </text>
          <line x1="180" y1="42" x2="180" y2="78" strokeWidth="1.3" strokeDasharray="2 2" className="stroke-[#14532D] dark:stroke-[#6EE7B7]" />

          {/* Peak labels */}
          <text x="88" y="108" textAnchor="middle" fontSize="7.5" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#4A4238] dark:fill-[#D5CEC2]">
            {isHi ? 'ऊँचा शिखर' : 'High Peak'}
          </text>
          <text x="272" y="108" textAnchor="middle" fontSize="7.5" fontWeight="700" style={{ fontFamily: labelFont }} className="fill-[#4A4238] dark:fill-[#D5CEC2]">
            {isHi ? 'ऊँचा शिखर' : 'High Peak'}
          </text>
          <text x="180" y="116" textAnchor="middle" fontSize="7" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#9A3412] dark:fill-[#FBBF24]">
            {isHi ? 'व्यापार व नदी मार्ग' : 'Trade & River Route'}
          </text>

          <text x="180" y="142" textAnchor="middle" fontSize="7.8" fontWeight="700" style={{ fontFamily: monoFont }} className="fill-[#14532D] dark:fill-[#6EE7B7]">
            {isHi ? 'जोजी ला · शिपकी ला (सतलज) · नाथू ला · पालघाट' : 'Zoji La · Shipki La (Sutlej) · Nathu La · Palghat'}
          </text>
        </svg>
      );

    // ------------------------------------------------------------------------
    // 12. LAKE TYPES (TECTONIC, CRATER, GLACIAL TARN)
    // ------------------------------------------------------------------------
    case 'lake-types':
      return (
        <svg
          viewBox="0 0 360 150"
          role="img"
          aria-label={isHi ? DIAGRAM_META[diagramId].title_hi : DIAGRAM_META[diagramId].title_en}
          className="h-auto w-full select-none"
        >
          <defs>
            <marker id={`${uid}-met`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" className="fill-[#DC2626] dark:fill-[#F87171]" />
            </marker>
          </defs>

          {/* Panel 1: Tectonic Lake */}
          <rect x="8" y="8" width="110" height="134" rx="7" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <text x="63" y="23" textAnchor="middle" fontSize="8" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#0369A1] dark:fill-[#7DD3FC]">
            {isHi ? '1. विवर्तनिक झील' : '1. Tectonic'}
          </text>
          <path d="M 14 106 L 14 66 L 38 66 L 46 88 L 80 88 L 88 66 L 112 66 L 112 106 Z" className="fill-[#D6C3A5] stroke-[#8C7355] dark:fill-[#3C3329] dark:stroke-[#786854]" strokeWidth="1" />
          <path d="M 40 72 L 86 72 L 80 88 L 46 88 Z" className="fill-[#0284C7] dark:fill-[#38BDF8]" />
          <line x1="36" y1="56" x2="48" y2="104" strokeWidth="1.4" strokeDasharray="3 2" className="stroke-[#DC2626] dark:stroke-[#F87171]" />
          <line x1="90" y1="56" x2="78" y2="104" strokeWidth="1.4" strokeDasharray="3 2" className="stroke-[#DC2626] dark:stroke-[#F87171]" />
          <text x="63" y="121" textAnchor="middle" fontSize="7" fontWeight="600" style={{ fontFamily: labelFont }} className="fill-[#5C564C] dark:fill-[#C5BEB2]">
            {isHi ? 'भ्रंश धँसाव में जल' : 'Fault depression'}
          </text>
          <text x="63" y="134" textAnchor="middle" fontSize="7.2" fontWeight="800" style={{ fontFamily: monoFont }} className="fill-[#14532D] dark:fill-[#6EE7B7]">
            {isHi ? 'वुलर (J&K)' : 'Wular (J&K)'}
          </text>

          {/* Panel 2: Crater / Meteor Lake */}
          <rect x="125" y="8" width="110" height="134" rx="7" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <text x="180" y="23" textAnchor="middle" fontSize="8" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#9A3412] dark:fill-[#FBBF24]">
            {isHi ? '2. उल्कापिंड क्रेटर' : '2. Meteor Crater'}
          </text>
          {/* Basalt rim bowl */}
          <path d="M 131 106 L 131 76 L 152 64 L 160 88 Q 180 96 200 88 L 208 64 L 229 76 L 229 106 Z" className="fill-[#94A3B8]/60 stroke-[#475569] dark:fill-[#334155] dark:stroke-[#94A3B8]" strokeWidth="1" />
          <path d="M 156 76 L 204 76 L 200 88 Q 180 96 160 88 Z" className="fill-[#0EA5E9] dark:fill-[#38BDF8]" />
          {/* Incoming meteor arrow */}
          <line x1="164" y1="34" x2="178" y2="66" strokeWidth="2" markerEnd={`url(#${uid}-met)`} className="stroke-[#DC2626] dark:stroke-[#F87171]" />
          <circle cx="163" cy="34" r="3" className="fill-[#DC2626] dark:fill-[#F87171]" />
          <text x="180" y="121" textAnchor="middle" fontSize="7" fontWeight="600" style={{ fontFamily: labelFont }} className="fill-[#5C564C] dark:fill-[#C5BEB2]">
            {isHi ? 'टकराव से बना गड्ढा' : 'Impact bowl rim'}
          </text>
          <text x="180" y="134" textAnchor="middle" fontSize="7.2" fontWeight="800" style={{ fontFamily: monoFont }} className="fill-[#14532D] dark:fill-[#6EE7B7]">
            {isHi ? 'लोनार (MH)' : 'Lonar (MH)'}
          </text>

          {/* Panel 3: Glacial Tarn */}
          <rect x="242" y="8" width="110" height="134" rx="7" className="fill-[#F6F1E7] stroke-[#DED5C3] dark:fill-[#141311] dark:stroke-[#2E2A24]" strokeWidth="1" />
          <text x="297" y="23" textAnchor="middle" fontSize="8" fontWeight="800" style={{ fontFamily: labelFont }} className="fill-[#0F766E] dark:fill-[#5EEAD4]">
            {isHi ? '3. हिमनदीय झील' : '3. Glacial Tarn'}
          </text>
          {/* Cirque mountain wall + scooped hollow */}
          <path d="M 248 106 L 248 38 L 268 38 L 278 82 Q 297 94 320 82 L 328 74 L 346 84 L 346 106 Z" className="fill-[#CBB697] stroke-[#8C7355] dark:fill-[#3C3329] dark:stroke-[#786854]" strokeWidth="1" />
          {/* Snow glacier cap */}
          <path d="M 248 38 L 268 38 L 274 62 L 258 58 Z" className="fill-[#E0F2FE] stroke-[#38BDF8] dark:fill-[#BAE6FD]/80 dark:stroke-[#38BDF8]" strokeWidth="0.9" />
          {/* Turquoise glacial tarn */}
          <path d="M 276 76 L 324 76 L 320 82 Q 297 94 278 82 Z" className="fill-[#14B8A6] dark:fill-[#2DD4BF]" />
          <text x="297" y="121" textAnchor="middle" fontSize="7" fontWeight="600" style={{ fontFamily: labelFont }} className="fill-[#5C564C] dark:fill-[#C5BEB2]">
            {isHi ? 'हिमनद द्वारा खोदी द्रोणी' : 'Ice-scooped cirque'}
          </text>
          <text x="297" y="134" textAnchor="middle" fontSize="7.2" fontWeight="800" style={{ fontFamily: monoFont }} className="fill-[#14532D] dark:fill-[#6EE7B7]">
            {isHi ? 'गुरुडोंगमार (सिक्किम)' : 'Gurudongmar'}
          </text>
        </svg>
      );
  }
}

export function MapConceptDiagram({
  diagramId,
  lang,
  className = '',
}: MapConceptDiagramProps) {
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';
  const inlineUid = useId().replace(/:/g, '');
  const modalUid = useId().replace(/:/g, '');
  const [zoomed, setZoomed] = useState(false);

  const meta = DIAGRAM_META[diagramId];

  useEffect(() => {
    if (!zoomed) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        setZoomed(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [zoomed]);

  return (
    <>
      <div
        className={`group overflow-hidden rounded-xl border border-[#DED5C3] bg-[#FBF8F1] transition hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#191714] dark:hover:border-[#34A876]/50 ${className}`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#DED5C3]/75 bg-[#F6F1E7]/90 px-2.5 py-1.5 dark:border-[#2E2A24] dark:bg-[#141311]">
          <span
            className={`truncate font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#14532D] dark:text-[#6EE7B7] ${langFont}`}
          >
            {isHi ? meta.title_hi : meta.title_en}
          </span>
          <button
            type="button"
            onClick={() => setZoomed(true)}
            aria-label={isHi ? 'आरेख बड़ा देखें' : 'Zoom visual diagram'}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#DED5C3] bg-[#FBF8F1] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#5C564C] transition hover:border-[#14532D]/50 hover:text-[#14532D] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:border-[#34A876]/50 dark:hover:text-[#6EE7B7]"
          >
            <Maximize2 className="h-2.5 w-2.5" />
            <span>{isHi ? 'ज़ूम' : 'Zoom'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setZoomed(true)}
          title={isHi ? 'बड़ा देखने के लिए क्लिक करें' : 'Click to inspect full-size diagram'}
          className="block w-full cursor-zoom-in p-2 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
        >
          <DiagramSvg diagramId={diagramId} lang={lang} uid={inlineUid} />
        </button>
      </div>

      {zoomed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isHi ? meta.title_hi : meta.title_en}
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6"
        >
          {/* Scrim */}
          <div
            aria-hidden="true"
            onClick={() => setZoomed(false)}
            className="fixed inset-0 bg-[#1A1815]/70 backdrop-blur-xs"
          />

          {/* Zoomed Editorial Lightbox Card */}
          <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] shadow-[0_24px_70px_rgba(0,0,0,0.45)] dark:border-[#2E2A24] dark:bg-[#1D1B18]">
            <div className="flex items-start justify-between gap-3 border-b border-[#DED5C3] bg-[#F6F1E7] px-4 py-3 dark:border-[#2E2A24] dark:bg-[#141311]">
              <div className="min-w-0">
                <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#14532D] dark:text-[#6EE7B7]">
                  {isHi ? '5-सेकंड दृश्य अवधारणा' : '5-Second Visual Concept'}
                </div>
                <h3
                  className={`mt-0.5 text-sm font-bold text-[#1A1815] dark:text-[#F3EFE6] sm:text-base ${langFont}`}
                >
                  {isHi ? meta.title_hi : meta.title_en}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setZoomed(false)}
                aria-label={isHi ? 'बंद करें' : 'Close zoomed diagram'}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#DED5C3] bg-[#FBF8F1] text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-3 sm:p-5">
              <DiagramSvg diagramId={diagramId} lang={lang} uid={modalUid} />
            </div>

            <div className="border-t border-[#DED5C3] bg-[#F6F1E7]/85 px-4 py-3 dark:border-[#2E2A24] dark:bg-[#141311]">
              <p
                className={`text-xs leading-relaxed text-[#5C564C] dark:text-[#D5CEC2] ${langFont}`}
              >
                {isHi ? meta.caption_hi : meta.caption_en}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
