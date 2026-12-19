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

    // 1. Deep slate-indigo background
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#060913');
    bgGrad.addColorStop(0.55, '#0b1228');
    bgGrad.addColorStop(1, '#090e1d');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Ambient radial glow top-right
    const glowGrad = ctx.createRadialGradient(940, 100, 10, 940, 100, 420);
    glowGrad.addColorStop(0, 'rgba(99, 102, 241, 0.24)');
    glowGrad.addColorStop(1, 'rgba(99, 102, 241, 0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle emerald glow bottom-left
    const glowGrad2 = ctx.createRadialGradient(220, 560, 10, 220, 560, 340);
    glowGrad2.addColorStop(0, 'rgba(16, 185, 129, 0.14)');
    glowGrad2.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = glowGrad2;
    ctx.fillRect(0, 0, W, H);

    // Outer frame border
    drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 28);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 2. Top Header Row
    drawRoundedRect(ctx, 64, 62, 344, 34, 17);
    ctx.fillStyle = 'rgba(79, 70, 229, 0.2)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(129, 140, 248, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#c7d2fe';
    ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('UPSC PRELIMS REALITY CHECK • AUDIT', 82, 84);

    // Platform Brand Top-Right
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('PrelimsAudit', W - 64, 84);
    ctx.fillStyle = '#818cf8';
    ctx.font = '500 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('8-FACTOR BEHAVIORAL ENGINE', W - 64, 104);
    ctx.textAlign = 'left';

    // Quiz Title
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 26px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(truncateText(ctx, quizTitle, 780), 64, 144);

    const formattedDate = submittedAt
      ? new Date(submittedAt).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : 'CSE 2026 Audit';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 14px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `${rawCorrect} Correct  •  ${rawWrong} Wrong  •  ${skippedCount} Skipped  •  ${formattedDate}`,
      64,
      172
    );

    // 3. Hero Score Comparison Panel
    drawRoundedRect(ctx, 64, 200, W - 128, 176, 22);
    const heroGrad = ctx.createLinearGradient(64, 200, W - 64, 376);
    heroGrad.addColorStop(0, 'rgba(15, 23, 42, 0.92)');
    heroGrad.addColorStop(1, 'rgba(30, 27, 75, 0.72)');
    ctx.fillStyle = heroGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.38)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Actual Net Score
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('ACTUAL NET SCORE', 100, 242);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 58px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(netScore.toFixed(2), 100, 310);

    ctx.fillStyle = '#64748b';
    ctx.font = '500 15px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`out of ${maxScore.toFixed(0)} marks`, 100, 344);

    // Arrow divider
    ctx.fillStyle = '#6366f1';
    ctx.font = '700 32px system-ui, sans-serif';
    ctx.fillText('→', 362, 300);

    // Potential Score
    ctx.fillStyle = '#6ee7b7';
    ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('POTENTIAL SCORE', 428, 242);

    ctx.fillStyle = '#34d399';
    ctx.font = '800 58px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(potentialScore.toFixed(2), 428, 310);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = '500 15px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('with zero ego traps & keyword slips', 428, 344);

    // Right Callout Pill inside Hero
    drawRoundedRect(ctx, 768, 232, 336, 112, 18);
    ctx.fillStyle =
      recoverable > 0
        ? 'rgba(244, 63, 94, 0.14)'
        : 'rgba(16, 185, 129, 0.14)';
    ctx.fill();
    ctx.strokeStyle =
      recoverable > 0
        ? 'rgba(251, 113, 133, 0.45)'
        : 'rgba(52, 211, 153, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = recoverable > 0 ? '#fda4af' : '#6ee7b7';
    ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      recoverable > 0 ? 'MARKS LEFT ON THE TABLE' : 'EXECUTION DISCIPLINE',
      796,
      268
    );

    ctx.fillStyle = recoverable > 0 ? '#fb7185' : '#34d399';
    ctx.font = '800 38px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      recoverable > 0 ? `+${recoverable.toFixed(2)} M` : 'CLEAN RUN',
      796,
      316
    );

    // 4. Bottom 3 Diagnostic Metric Cards
    const cardY = 404;
    const cardH = 166;
    const cardGap = 24;
    const cardW = (W - 128 - cardGap * 2) / 3;

    // Card 1: 50-50 Strike Rate & ROI
    const c1X = 64;
    drawRoundedRect(ctx, c1X, cardY, cardW, cardH, 18);
    ctx.fillStyle = 'rgba(11, 17, 32, 0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.32)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('50-50 BATTLEGROUND', c1X + 24, cardY + 34);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 38px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      summary.fifty_fifty_roi.attempted > 0
        ? `${summary.fifty_fifty_roi.fifty_fifty_strike_rate.toFixed(0)}%`
        : 'N/A',
      c1X + 24,
      cardY + 86
    );

    const roiSign = summary.fifty_fifty_roi.fifty_fifty_net_roi >= 0 ? '+' : '';
    ctx.fillStyle =
      summary.fifty_fifty_roi.fifty_fifty_net_roi >= 0 ? '#34d399' : '#fb7185';
    ctx.font = '700 15px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `Net ROI: ${roiSign}${summary.fifty_fifty_roi.fifty_fifty_net_roi.toFixed(2)} M (${summary.fifty_fifty_roi.correct}W / ${summary.fifty_fifty_roi.wrong}L)`,
      c1X + 24,
      cardY + 118
    );

    ctx.fillStyle = '#94a3b8';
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
    drawRoundedRect(ctx, c2X, cardY, cardW, cardH, 18);
    ctx.fillStyle = 'rgba(11, 17, 32, 0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.fillStyle = '#fda4af';
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('#1 MISTAKE PATTERN', c2X + 24, cardY + 34);

    ctx.fillStyle = '#ffffff';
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

    ctx.fillStyle = '#fb7185';
    ctx.font = '700 15px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      dominantMeta
        ? `${dominantCount} Question${dominantCount === 1 ? '' : 's'} Triggered`
        : '100% Clean Execution',
      c2X + 24,
      cardY + 112
    );

    ctx.fillStyle = '#94a3b8';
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
    drawRoundedRect(ctx, c3X, cardY, cardW, cardH, 18);
    ctx.fillStyle = 'rgba(11, 17, 32, 0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.35)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.fillStyle = '#a5b4fc';
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('SELECTION DISCIPLINE', c3X + 24, cardY + 34);

    const rows = [
      {
        label: 'Smart Bouncer Skips',
        val: `${summary.selection_discipline.smart_bouncer_skips}`,
        color: '#818cf8',
      },
      {
        label: 'Ego Bouncer Traps',
        val: `${summary.selection_discipline.ego_bouncer_traps}`,
        color: '#fb7185',
      },
      {
        label: 'Missed Must-Dos',
        val: `${summary.selection_discipline.must_do_missed}`,
        color: '#fbbf24',
      },
    ];

    rows.forEach((row, idx) => {
      const ry = cardY + 72 + idx * 34;
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 14px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillText(row.label, c3X + 24, ry);

      ctx.textAlign = 'right';
      ctx.fillStyle = row.color;
      ctx.font = '700 18px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(row.val, c3X + cardW - 24, ry);
      ctx.textAlign = 'left';
    });

    // 5. Subtle Watermark Footer
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(64, 598);
    ctx.lineTo(W - 64, 598);
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.font = '500 13px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(
      'Audit your 50-50 ROI, Bouncer Traps & 8-Factor Mistakes — Free UPSC Diagnostic',
      64,
      628
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 14px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('PrelimsAudit.in', W - 64, 628);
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
    link.download = `prelimsaudit-reality-check-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2500);
  }

  async function handleCopyShareText() {
    const roiSign = summary.fifty_fifty_roi.fifty_fifty_net_roi >= 0 ? '+' : '';
    const text = [
      `📊 My UPSC Prelims Reality Check (${quizTitle})`,
      `• Actual Net Score: ${netScore.toFixed(2)} / ${maxScore.toFixed(0)}`,
      `• Potential Score: ${potentialScore.toFixed(2)} (+${recoverable.toFixed(2)} marks left on the table)`,
      `• 50-50 Strike Rate: ${summary.fifty_fifty_roi.fifty_fifty_strike_rate.toFixed(0)}% (Net ROI: ${roiSign}${summary.fifty_fifty_roi.fifty_fifty_net_roi.toFixed(2)} M)`,
      `• #1 Mistake Pattern: ${dominantMeta ? `${dominantMeta.label} (${dominantCount} Qs)` : 'Clean Execution'}`,
      `Audited via PrelimsAudit.in`,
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
      className="rounded-2xl border border-slate-800 bg-[#0b1120] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-indigo-400">
            <Share2 className="h-3.5 w-3.5" />
            Shareable Prelims Reality Check Card
          </div>
          <h2 className="mt-1 text-base font-semibold text-white">
            Download Your Telegram-Ready Score Card (PNG)
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Rendered locally via HTML5 Canvas with your Actual vs Potential gap,
            50-50 Strike Rate, and #1 Mistake Pattern.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyShareText}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied Summary
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-slate-400" />
                Copy Telegram Text
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-950/50 transition hover:bg-indigo-500"
          >
            {downloaded ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-300" />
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
      <div className="mt-5 overflow-hidden rounded-xl border border-slate-800/90 bg-[#060913] p-2">
        <canvas
          ref={canvasRef}
          aria-label="Prelims Reality Check shareable score card preview"
          className="block h-auto w-full rounded-lg"
        />
      </div>
    </section>
  );
}
