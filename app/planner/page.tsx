import type { Metadata } from 'next';
import PlannerClient from '@/components/planner/PlannerClient';

export const metadata: Metadata = {
  title: 'UPSC Prelims Command Center & 242-Topic Dynamic Planner | SahiTick',
  description:
    'Non-mechanical daily UPSC Prelims OS anchored to 242 atomic micro-themes with PYQ-Verified Truth Engine, -0.66 Mistake Recall, Atlas Anchors, and Zero-Guilt Smart Rebalance.',
};

export default function PlannerPage() {
  return <PlannerClient />;
}
