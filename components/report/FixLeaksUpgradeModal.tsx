'use client';

import React from 'react';
import UpgradeModal from '@/components/billing/UpgradeModal';
import type { Profile } from '@/types/diagnostic';

interface FixLeaksUpgradeModalProps {
  open: boolean;
  onClose: () => void;
  recoverableMarks: number;
  wrongCount: number;
  onUpgradeSuccess?: (updatedProfile: Profile) => void;
  onPreviewProLocally?: () => void;
}

/**
 * Thin wrapper around `components/billing/UpgradeModal.tsx` tailored for the
 * "Launch 15-Q Fix My Leaks Quiz" CTA on the Post-Mortem Report Dashboard.
 */
export default function FixLeaksUpgradeModal({
  open,
  onClose,
  recoverableMarks,
  wrongCount,
  onUpgradeSuccess,
  onPreviewProLocally,
}: FixLeaksUpgradeModalProps) {
  const personalizedHook =
    recoverableMarks > 0
      ? `You left +${recoverableMarks.toFixed(1)} marks on the table across ${wrongCount} leaked question${wrongCount === 1 ? '' : 's'} in your diagnostic test. Fix those exact leaks before Prelims.`
      : `Turn your ${wrongCount} leaked question${wrongCount === 1 ? '' : 's'} into an adaptive 15-question corrective drill before Prelims.`;

  return (
    <UpgradeModal
      open={open}
      onClose={onClose}
      triggerFeature="FIX_MY_LEAKS"
      recoverableMarks={recoverableMarks}
      personalizedHook={personalizedHook}
      defaultTier="COMPLETE_PRO"
      onUpgradeSuccess={(profile) => {
        if (onUpgradeSuccess) {
          onUpgradeSuccess(profile);
        } else if (onPreviewProLocally) {
          onPreviewProLocally();
        }
      }}
    />
  );
}
