import type { Metadata } from 'next';
import ExploreHubClient from '@/components/explore/ExploreHubClient';

export const metadata: Metadata = {
  title:
    'UPSC Prelims Subject & Micro-Theme PYQ & Mock Hub | SahiTick (sahitick.in)',
  description:
    'Explore all 7 UPSC Prelims GS-1 subjects with Year-Wise PYQ Heatmaps (2020–2025), Official PYQ drills, and trap-calibrated Practice Mocks with instant 8-Factor Negative-Marking Audit.',
};

export default function ExplorePage() {
  return <ExploreHubClient />;
}
