import type { Metadata } from 'next';
import MappingHubClient from '@/components/mapping/MappingHubClient';

export const metadata: Metadata = {
  title:
    'Interactive UPSC India & World Mapping Hub (PYQ Hotspots & Pin Quiz) | SahiTick',
  description:
    'Revise UPSC Prelims India Rivers, Himalayan Passes, World Straits, Seas & Places in News on an interactive map linked directly to PYQs, Mocks, and Active Recall Pin-Drop quizzes.',
};

export default function MappingPage() {
  return <MappingHubClient />;
}
