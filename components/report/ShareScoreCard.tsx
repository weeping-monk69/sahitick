'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Share2 } from 'lucide-react';
import { MISTAKE_CATEGORY_META } from '@/lib/diagnosticEngine';
import type { DiagnosticSummary } from '@/types/diagnostic';

interface ShareScoreCardProps {
  quizTitle: string;
  netScore: number;
  potentialScore: number;
  maxScore: number;
  rawCorrect: number;
  rawWrong: number;
  skippedCount: number;
  summary: DiagnosticSummary;
  submittedAt: string | null;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

function drawPrecisionTickStamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number
) {
  ctx.save();
  // OMR open ring
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 0.15, Math.PI * 1.78, false);
  ctx.strokeStyle = 'rgba(245, 245, 247, 0.32)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Emerald asymmetric precision tick
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.45, cy + r * 0.04);
  ctx.lineTo(cx - r * 0.1, cy + r * 0.4);
  ctx.lineTo(cx + r * 1.05, cy - r * 0.85);
  ctx.strokeStyle = '#10B981';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

export default function ShareScoreCard({
  quizTitle,
  netScore,
  potentialScore,
  maxScore,
  rawCorrect,
  rawWrong,
  skippedCount,
  summary,
  submittedAt,
}: ShareScoreCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const recoverable = Math.max(0, potentialScore - netScore);
  const dominantCategory = summary.dominant_mistake_category;
  const dominantMeta = dominantCategory
    ? MISTAKE_CATEGORY_META[dominantCategory]
    : null;
  const dominantCount = dominantCategory
    ? summary.mistake_breakdown[dominantCategory] ?? 0
    : 0;

  const renderCard = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1200;
    const H = 675;
    const dpr = 2;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    // 1. Deep Obsidian Diagnostic Receipt Canvas (#090A0D)
    ctx.fillStyle = '#090A0D';
    ctx.fillRect(0, 0, W, H);

    // Subtle Emerald Ambient Spotlight Top-Center-Right
    const glowGrad = ctx.createRadialGradient(880, 90, 10, 880, 90, 440);
    glowGrad.addColorStop(0, 'rgba(16, 185, 129, 0.11)');
    glowGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, 0, W, H);

    // Outer Hairline Receipt Frame
    drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 24);
    ctx.fillStyle = 'rgba(16, 18, 23, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Top Emerald Hairline Accent
    const topLine = ctx.createLinearGradient(120, 28, W - 120, 28);
    topLine.addColorStop(0, 'rgba(16, 185, 129, 0)');
    topLine.addColorStop(0.5, 'rgba(16, 185, 129, 0.75)');
    topLine.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.strokeStyle = topLine;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(120, 28.5);
    ctx.lineTo(W - 120, 28.5);
    ctx.stroke();

    // 2. Top Header Row (Diagnostic Receipt Pill + SahiTick Precision Stamp)
    drawRoundedRect(ctx, 64, 62, 332, 32, 16);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.1)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#34D399';
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('SAHITICK · DIAGNOSTIC RECEIPT', 84, 83);

    // Precision Stamp + Brand Top-Right
    drawPrecisionTickStamp(ctx, W - 210, 78, 13);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#F5F5F7';
    ctx.font = '700 22px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('SahiTick', W - 64, 84);
    ctx.fillStyle = '#10B981';
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('sahitick.in · 8-SIGNAL ENGINE', W - 64, 104);
    ctx.textAlign = 'left';

    // Quiz Title
    ctx.fillStyle = '#F5F5F7';
    ctx.font = '700 26px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(truncateText(ctx, quizTitle, 780), 64, 144);

    const formattedDate = submittedAt
      ? new Date(submittedAt).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : 'CSE 2026 Audit';
    ctx.fillStyle = '#9CA3AF';
    ctx.font = '500 14px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `${rawCorrect} Correct  ·  ${rawWrong} Wrong  ·  ${skippedCount} Skipped  ·  ${formattedDate}`,
      64,
      172
    );

    // 3. Hero Score Comparison Panel
    drawRoundedRect(ctx, 64, 198, W - 128, 178, 20);
    ctx.fillStyle = '#101217';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Actual Net Score
    ctx.fillStyle = '#9CA3AF';
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('ACTUAL NET SCORE', 100, 240);

    ctx.fillStyle = '#F5F5F7';
    ctx.font = '700 58px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(netScore.toFixed(2), 100, 308);

    ctx.fillStyle = '#6B7280';
    ctx.font = '500 14px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`out of ${maxScore.toFixed(0)} marks`, 100, 344);

    // Arrow divider
    ctx.fillStyle = '#10B981';
    ctx.font = '600 30px system-ui, sans-serif';
    ctx.fillText('→', 362, 298);

    // Potential Score
    ctx.fillStyle = '#34D399';
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('POTENTIAL SCORE', 428, 240);

    ctx.fillStyle = '#10B981';
    ctx.font = '700 58px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(potentialScore.toFixed(2), 428, 308);

    ctx.fillStyle = '#9CA3AF';
    ctx.font = '500 14px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('with zero ego traps & keyword slips', 428, 344);

    // Right Callout Pill inside Hero
    drawRoundedRect(ctx, 768, 230, 336, 114, 16);
    ctx.fillStyle =
      recoverable > 0
        ? 'rgba(244, 63, 94, 0.08)'
        : 'rgba(16, 185, 129, 0.09)';
    ctx.fill();
    ctx.strokeStyle =
      recoverable > 0
        ? 'rgba(251, 113, 133, 0.35)'
        : 'rgba(16, 185, 129, 0.35)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.fillStyle = recoverable > 0 ? '#FDA4AF' : '#6EE7B7';
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      recoverable > 0 ? 'MARKS LEFT ON THE TABLE' : 'EXECUTION DISCIPLINE',
      796,
      266
    );

    ctx.fillStyle = recoverable > 0 ? '#FB7185' : '#10B981';
    ctx.font = '700 38px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      recoverable > 0 ? `+${recoverable.toFixed(2)} M` : 'CLEAN RUN',
      796,
      316
    );

    // 4. Bottom 3 Diagnostic Metric Cards
    const cardY = 402;
    const cardH = 166;
    const cardGap = 24;
    const cardW = (W - 128 - cardGap * 2) / 3;

    // Card 1: 50-50 Strike Rate & ROI
    const c1X = 64;
    drawRoundedRect(ctx, c1X, cardY, cardW, cardH, 16);
    ctx.fillStyle = '#101217';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#FBBF24';
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('50-50 BATTLEGROUND', c1X + 24, cardY + 34);

    ctx.fillStyle = '#F5F5F7';
    ctx.font = '700 38px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      summary.fifty_fifty_roi.attempted > 0
        ? `${summary.fifty_fifty_roi.fifty_fifty_strike_rate.toFixed(0)}%`
        : 'N/A',
      c1X + 24,
      cardY + 86
    );

    const roiSign = summary.fifty_fifty_roi.fifty_fifty_net_roi >= 0 ? '+' : '';
    ctx.fillStyle =
      summary.fifty_fifty_roi.fifty_fifty_net_roi >= 0 ? '#10B981' : '#FB7185';
    ctx.font = '600 14px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `Net ROI: ${roiSign}${summary.fifty_fifty_roi.fifty_fifty_net_roi.toFixed(2)} M (${summary.fifty_fifty_roi.correct}W / ${summary.fifty_fifty_roi.wrong}L)`,
      c1X + 24,
      cardY + 118
    );

    ctx.fillStyle = '#9CA3AF';
    ctx.font = '500 13px system-ui, -apple-system, Segoe UI, sans-serif';
    const ffVerdictText =
      summary.fifty_fifty_roi.verdict === 'KEEP_TAKING_RISKS'
        ? 'Verdict: Keep taking 50-50 risks'
        : summary.fifty_fifty_roi.verdict === 'TIGHTEN_ELIMINATION'
          ? 'Verdict: Tighten elimination first'
          : 'Verdict: Strike 2 options to track';
    ctx.fillText(ffVerdictText, c1X + 24, cardY + 144);

    // Card 2: #1 Mistake Pattern
    const c2X = c1X + cardW + cardGap;
    drawRoundedRect(ctx, c2X, cardY, cardW, cardH, 16);
    ctx.fillStyle = '#101217';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#FB7185';
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('#1 BEHAVIORAL LEAK', c2X + 24, cardY + 34);

    ctx.fillStyle = '#F5F5F7';
    ctx.font = '700 22px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(
      truncateText(
        ctx,
        dominantMeta ? dominantMeta.label : 'Zero Behavioral Leaks',
        cardW - 48
      ),
      c2X + 24,
      cardY + 80
    );

    ctx.fillStyle = '#FB7185';
    ctx.font = '600 14px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      dominantMeta
        ? `${dominantCount} Question${dominantCount === 1 ? '' : 's'} Triggered`
        : '100% Clean Execution',
      c2X + 24,
      cardY + 112
    );

    ctx.fillStyle = '#9CA3AF';
    ctx.font = '500 13px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(
      truncateText(
        ctx,
        summary.bucket_performance.pyq_memorization_warning
          ? 'Alert: PYQ rote memory vs static gap'
          : `Right→Wrong Switches: ${summary.overthinking_switches.right_to_wrong}`,
        cardW - 48
      ),
      c2X + 24,
      cardY + 144
    );

    // Card 3: Selection Discipline Matrix
    const c3X = c2X + cardW + cardGap;
    drawRoundedRect(ctx, c3X, cardY, cardW, cardH, 16);
    ctx.fillStyle = '#101217';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#34D399';
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('SELECTION DISCIPLINE', c3X + 24, cardY + 34);

    const rows = [
      {
        label: 'Smart Bouncer Skips',
        val: `${summary.selection_discipline.smart_bouncer_skips}`,
        color: '#10B981',
      },
      {
        label: 'Ego Bouncer Traps',
        val: `${summary.selection_discipline.ego_bouncer_traps}`,
        color: '#FB7185',
      },
      {
        label: 'Missed Must-Dos',
        val: `${summary.selection_discipline.must_do_missed}`,
        color: '#FBBF24',
      },
    ];

    rows.forEach((row, idx) => {
      const ry = cardY + 72 + idx * 34;
      ctx.fillStyle = '#D1D5DB';
      ctx.font = '500 14px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillText(row.label, c3X + 24, ry);

      ctx.textAlign = 'right';
      ctx.fillStyle = row.color;
      ctx.font = '700 18px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(row.val, c3X + cardW - 24, ry);
      ctx.textAlign = 'left';
    });

    // 5. Receipt Perforation Hairline Footer
    ctx.save();
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(64, 596);
    ctx.lineTo(W - 64, 596);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#6B7280';
    ctx.font = '500 13px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(
      'Audit 50-50 ROI, Bouncer Traps & 8-Signal Negative-Marking Leaks — UPSC Prelims',
      64,
      628
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = '#10B981';
    ctx.font = '700 14px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('SahiTick · sahitick.in', W - 64, 628);
    ctx.textAlign = 'left';
  }, [
    quizTitle,
    netScore,
    potentialScore,
    maxScore,
    rawCorrect,
    rawWrong,
    skippedCount,
    summary,
    submittedAt,
    recoverable,
    dominantMeta,
    dominantCount,
  ]);

  useEffect(() => {
    renderCard();
  }, [renderCard]);

  function handleDownloadPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `sahitick-diagnostic-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2500);
  }

  async function handleCopyShareText() {
    const roiSign = summary.fifty_fifty_roi.fifty_fifty_net_roi >= 0 ? '+' : '';
    const text = [
      `My UPSC Prelims Diagnostic Receipt (${quizTitle})`,
      `• Actual Net Score: ${netScore.toFixed(2)} / ${maxScore.toFixed(0)}`,
      `• Potential Score: ${potentialScore.toFixed(2)} (+${recoverable.toFixed(2)} marks left on the table)`,
      `• 50-50 Strike Rate: ${summary.fifty_fifty_roi.fifty_fifty_strike_rate.toFixed(0)}% (Net ROI: ${roiSign}${summary.fifty_fifty_roi.fifty_fifty_net_roi.toFixed(2)} M)`,
      `• #1 Behavioral Leak: ${dominantMeta ? `${dominantMeta.label} (${dominantCount} Qs)` : 'Clean Execution'}`,
      `Audited via SahiTick · sahitick.in`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <section
      id="share-score-card"
      className="rounded-2xl border border-white/[0.08] bg-[#101217] p-5 ring-1 ring-inset ring-white/[0.04] sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-emerald-400">
            <Share2 className="h-3.5 w-3.5" />
            SahiTick Diagnostic Receipt
          </div>
          <h2 className="mt-1 text-base font-semibold tracking-[-0.015em] text-[#F5F5F7]">
            Download Your Telegram-Ready Diagnostic Card (PNG)
          </h2>
          <p className="mt-0.5 text-xs text-[#9CA3AF]">
            Rendered locally via HTML5 Canvas with your Actual vs Potential gap,
            50-50 Strike Rate, and #1 Behavioral Leak.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyShareText}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.09] bg-[#14171F] px-3.5 py-2 text-xs font-semibold text-[#F5F5F7] transition hover:border-emerald-500/35"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied Summary
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#9CA3AF]" />
                Copy Text
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition hover:bg-emerald-500 active:scale-[0.98]"
          >
            {downloaded ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-200" />
                PNG Downloaded
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" />
                Download PNG Card
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live Canvas Preview */}
      <div className="mt-5 overflow-hidden rounded-xl border border-white/[0.08] bg-[#090A0D] p-2">
        <canvas
          ref={canvasRef}
          aria-label="SahiTick Diagnostic Receipt shareable score card preview"
          className="block h-auto w-full rounded-lg"
        />
      </div>
    </section>
  );
}
