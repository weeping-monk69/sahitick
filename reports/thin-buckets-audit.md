# SahiTick GS-1 Thin-Buckets Audit Report

- **Generated at:** 2026-12-27T09:01:42.623Z
- **Canonical Taxonomy Source:** `data/seeds/gs1-full-taxonomy.json` (242 atomic micro-themes)

## Executive Summary

| Metric | Value |
| --- | ---: |
| Canonical Atomic Micro-Themes | 242 (High: 142, Medium: 93, Low: 7) |
| Micro-Themes with >= 1 Question | 227 / 242 (93.8%) |
| Total GS-1 Questions in Supabase | 1383 |
| Mapped to Canonical Micro-Themes | 1383 |
| Unmapped GS-1 Questions (`micro_theme_id IS NULL`) | 0 |
| Orphaned Non-Canonical `micro_theme_id` Questions | 0 |
| **CRITICAL_GAP** (`high` priority with `< 3` Qs) | **29** |
| **EMPTY_MEDIUM** (`medium` priority with `0` Qs) | **11** |
| Canonical Slugs Missing from DB `micro_themes` | 0 |

## Subject-Wise Coverage Breakdown

| Subject | Topics | High-Tier | Covered | GS-1 Qs | CRITICAL_GAP | EMPTY_MEDIUM |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Indian Polity | 40 | 24 | 40/40 (100%) | 262 | 2 | 0 |
| Indian Economy | 44 | 23 | 38/44 (86%) | 235 | 4 | 5 |
| Environment & Ecology | 39 | 25 | 36/39 (92%) | 245 | 6 | 2 |
| Geography | 35 | 17 | 35/35 (100%) | 237 | 1 | 0 |
| History & Art/Culture | 39 | 24 | 36/39 (92%) | 216 | 6 | 3 |
| Science & Technology | 26 | 14 | 24/26 (92%) | 110 | 3 | 1 |
| International Relations & Current Affairs | 19 | 15 | 18/19 (95%) | 78 | 7 | 0 |

## CRITICAL_GAP — High-Priority Micro-Themes with < 3 Questions (29)

| # | Subject | Theme | Micro-Theme | Canonical Slug | Total Qs | PYQs | Mocks | Needed (>=3) |
| ---: | --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| 1 | Indian Economy | External Sector, BoP & Capital Markets | World Trade Organization (WTO) | `wto` | 0 | 0 | 0 | +3 |
| 2 | Environment & Ecology | Climate Change & International Conventions | Basel Convention | `basel-convention` | 0 | 0 | 0 | +3 |
| 3 | International Relations & Current Affairs | International Organizations & Groupings | Quad | `quad` | 0 | 0 | 0 | +3 |
| 4 | Indian Economy | Fiscal Policy, Budget & Macroeconomics | Gross Domestic Product (GDP) | `gdp-national-income` | 1 | 1 | 0 | +2 |
| 5 | Indian Economy | External Sector, BoP & Capital Markets | World Bank Group | `world-bank` | 1 | 1 | 0 | +2 |
| 6 | Environment & Ecology | Climate Change & International Conventions | CITES | `cites` | 1 | 1 | 0 | +2 |
| 7 | Environment & Ecology | Biodiversity & Protected Areas | Forest Rights Act (2006) | `forest-rights-act` | 1 | 0 | 1 | +2 |
| 8 | Geography | World Physical Geography & Climatology | Tropical Cyclones | `tropical-cyclones` | 1 | 1 | 0 | +2 |
| 9 | History & Art/Culture | Art, Architecture & Cultural Heritage | Buddhist Stupas | `buddhist-stupas` | 1 | 1 | 0 | +2 |
| 10 | History & Art/Culture | Art, Architecture & Cultural Heritage | Indian Sculpture Schools | `indian-sculpture` | 1 | 1 | 0 | +2 |
| 11 | History & Art/Culture | Medieval India & Bhakti/Sufi Traditions | Foreign Travellers | `foreign-travellers` | 1 | 1 | 0 | +2 |
| 12 | Science & Technology | Biotechnology & Health Sciences | GM Crops | `gm-crops` | 1 | 1 | 0 | +2 |
| 13 | Science & Technology | Biotechnology & Health Sciences | Antimicrobial Resistance (AMR) | `antimicrobial-resistance` | 1 | 1 | 0 | +2 |
| 14 | International Relations & Current Affairs | Reports, Places in News & Current Events | Global Reports | `global-reports-indices` | 1 | 1 | 0 | +2 |
| 15 | International Relations & Current Affairs | International Organizations & Groupings | BRICS | `brics` | 1 | 1 | 0 | +2 |
| 16 | International Relations & Current Affairs | International Organizations & Groupings | ASEAN | `asean` | 1 | 1 | 0 | +2 |
| 17 | International Relations & Current Affairs | International Organizations & Groupings | BIMSTEC | `bimstec` | 1 | 1 | 0 | +2 |
| 18 | Indian Polity | Constitutional/Statutory Bodies & Local Governance | Election Commission | `election-commission` | 2 | 1 | 1 | +1 |
| 19 | Indian Polity | Judiciary, Federalism & Constitutional Bodies | Finance Commission | `finance-commission` | 2 | 1 | 1 | +1 |
| 20 | Indian Economy | External Sector, BoP & Capital Markets | Foreign Exchange Reserves | `forex-reserves` | 2 | 0 | 2 | +1 |
| 21 | Environment & Ecology | Biodiversity & Protected Areas | Wildlife Sanctuaries | `wildlife-sanctuaries` | 2 | 1 | 1 | +1 |
| 22 | Environment & Ecology | Pollution, Environmental Laws & Clean Energy | E-Waste Management | `e-waste-rules` | 2 | 1 | 1 | +1 |
| 23 | Environment & Ecology | Climate Change & International Conventions | Stockholm Convention | `stockholm-convention` | 2 | 0 | 2 | +1 |
| 24 | History & Art/Culture | Ancient India (IVC, Vedic, Mauryan & Gupta) | Post-Mauryan Dynasties | `post-mauryan-dynasties` | 2 | 2 | 0 | +1 |
| 25 | History & Art/Culture | Medieval India & Bhakti/Sufi Traditions | Historical Terms Glossary | `historical-terms` | 2 | 2 | 0 | +1 |
| 26 | History & Art/Culture | Art, Architecture & Cultural Heritage | Indian Philosophical Schools | `indian-philosophy` | 2 | 0 | 2 | +1 |
| 27 | Science & Technology | Biotechnology & Health Sciences | Immunology (CAR-T) | `immunology-cart` | 2 | 1 | 1 | +1 |
| 28 | International Relations & Current Affairs | International Organizations & Groupings | UNCLOS Maritime Law | `unclos-maritime-law` | 2 | 2 | 0 | +1 |
| 29 | International Relations & Current Affairs | International Organizations & Groupings | Shanghai Cooperation Organisation (SCO) | `sco` | 2 | 2 | 0 | +1 |

## EMPTY_MEDIUM — Medium-Priority Micro-Themes with 0 Questions (11)

| # | Subject | Theme | Micro-Theme | Canonical Slug |
| ---: | --- | --- | --- | --- |
| 1 | Indian Economy | Monetary Policy, RBI & Banking | Digital Payments (UPI) | `digital-payments` |
| 2 | Indian Economy | Fiscal Policy, Budget & Macroeconomics | Macroeconomic Growth Indicators | `economic-growth-indicators` |
| 3 | Indian Economy | Agriculture, Infrastructure & Inclusive Growth | Agricultural Marketing (e-NAM) | `agricultural-marketing` |
| 4 | Indian Economy | Agriculture, Infrastructure & Inclusive Growth | Poverty Measurement | `poverty-measurement` |
| 5 | Indian Economy | Agriculture, Infrastructure & Inclusive Growth | Employment Indicators (PLFS) | `employment-indicators` |
| 6 | Environment & Ecology | Pollution, Environmental Laws & Clean Energy | Soil Contamination | `soil-pollution` |
| 7 | Environment & Ecology | Pollution, Environmental Laws & Clean Energy | Environmental Impact Assessment (EIA) | `eia-process` |
| 8 | History & Art/Culture | Modern India — Freedom Struggle & Acts | Viceroys Policy Track | `governors-general-viceroys` |
| 9 | History & Art/Culture | Art, Architecture & Cultural Heritage | Indian Paintings | `indian-paintings` |
| 10 | History & Art/Culture | Art, Architecture & Cultural Heritage | Indian Classical Music | `indian-classical-music` |
| 11 | Science & Technology | Space, Defence & Nuclear Technology | Astrophysics | `astrophysics` |

