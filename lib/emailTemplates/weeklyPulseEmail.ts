import type { WeeklyAnalysis } from '@/types/diagnostic';

export interface WeeklyPulseEmailParams {
  name: string | null;
  analysis: WeeklyAnalysis;
  /** Absolute URL of the generated Fix-My-Leaks quiz (`/quiz/[id]?mode=practice`). */
  quizUrl: string;
  reportsUrl?: string;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export const WEEKLY_PULSE_CTA_LABEL = 'Start My 15-Question Fix-My-Leaks Quiz';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function signed(n: number, digits = 2): string {
  const v = Number(n.toFixed(digits));
  return v > 0 ? `+${v}` : `${v}`;
}

export function renderWeeklyPulseEmail(
  params: WeeklyPulseEmailParams
): RenderedEmail {
  const { analysis, quizUrl } = params;
  const first = params.name?.trim().split(/\s+/)[0] || 'Aspirant';
  const { current, deltas } = analysis;
  const up = deltas.net_score >= 0;
  const deltaColor = up ? '#059669' : '#e11d48';

  const subject = analysis.win
    ? `Your Prelims score is up ${signed(deltas.net_score)} — here's why`
    : analysis.root_cause
      ? `Your #1 leak this week: ${analysis.root_cause.title}`
      : 'Your weekly Prelims pulse';

  const stat = (label: string, value: string, color = '#0f172a') => `
    <td class="stat" width="50%" style="padding:6px;">
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;">
        <div style="font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:.04em;">${escapeHtml(label)}</div>
        <div style="font-size:20px;font-weight:700;color:${color};margin-top:2px;">${escapeHtml(value)}</div>
      </div>
    </td>`;

  const diagnosisBlock = analysis.root_cause
    ? `
    <div style="border-left:4px solid #e11d48;background:#fff1f2;border-radius:8px;padding:14px 16px;">
      <div style="font-size:11px;color:#be123c;font-weight:700;text-transform:uppercase;letter-spacing:.05em;">#1 Root-Cause Diagnosis</div>
      <div style="font-size:18px;font-weight:700;color:#0f172a;margin:4px 0;">${escapeHtml(analysis.root_cause.title)}</div>
      <div style="font-size:15px;color:#334155;line-height:1.5;">${escapeHtml(analysis.root_cause.message)}</div>
      <div style="font-size:13px;color:#64748b;margin-top:8px;">${escapeHtml(analysis.root_cause.evidence)}</div>
    </div>`
    : analysis.win
      ? `
    <div style="border-left:4px solid #059669;background:#ecfdf5;border-radius:8px;padding:14px 16px;">
      <div style="font-size:11px;color:#047857;font-weight:700;text-transform:uppercase;letter-spacing:.05em;">Your Biggest Win</div>
      <div style="font-size:18px;font-weight:700;color:#0f172a;margin:4px 0;">${escapeHtml(analysis.win.title)}</div>
      <div style="font-size:15px;color:#334155;line-height:1.5;">${escapeHtml(analysis.win.message)}</div>
    </div>`
      : '';

  const clusters = analysis.top_leaking_clusters.length
    ? analysis.top_leaking_clusters
        .map(
          (c, i) => `
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;font-size:14px;color:#0f172a;">
          <strong>${i + 1}. ${escapeHtml(c.concept_cluster)}</strong><br/>
          <span style="font-size:12px;color:#64748b;">${escapeHtml(c.subject)} · ${c.wrong} wrong of ${c.attempted} (${c.accuracy_pct}% accuracy)</span>
        </td>
      </tr>`
        )
        .join('')
    : `<tr><td style="padding:8px 0;font-size:14px;color:#64748b;">No leaking clusters this week. Nice work!</td></tr>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${escapeHtml(subject)}</title>
<style>
  @media only screen and (max-width:480px) {
    .container { width:100% !important; }
    .stat { display:block !important; width:100% !important; }
    .cta a { display:block !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;">
<tr><td align="center" style="padding:24px 12px;">
  <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden;">
    <tr><td style="background:#090A0D;padding:22px 24px;border-bottom:2px solid #10B981;">
      <div style="font-size:11px;color:#34D399;letter-spacing:.08em;text-transform:uppercase;font-weight:700;">SahiTick · sahitick.in · Weekly Pulse</div>
      <div style="font-size:22px;font-weight:700;color:#F5F5F7;margin-top:6px;">Hi ${escapeHtml(first)}, here's your week</div>
      <div style="font-size:12px;color:#9CA3AF;margin-top:3px;">${escapeHtml(analysis.week_start)} → ${escapeHtml(analysis.week_end)}</div>
    </td></tr>

    <tr><td style="padding:24px;">
      <div style="text-align:center;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:18px;">
        <div style="font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:.05em;">Net Score This Week</div>
        <div style="font-size:40px;font-weight:800;color:#0f172a;line-height:1.1;">${escapeHtml(String(current.net_score))}</div>
        <div style="font-size:16px;font-weight:700;color:${deltaColor};">${up ? '▲' : '▼'} ${escapeHtml(signed(deltas.net_score))} vs last week${analysis.has_previous_data ? '' : ' (no prior data)'}</div>
      </div>

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px;">
        <tr>
          ${stat('50-50 strike rate', `${current.fifty_fifty_strike_rate}% (${signed(deltas.fifty_fifty_strike_rate, 1)})`)}
          ${stat('Bouncer traps', `${current.bouncer_trap_count} (${signed(deltas.bouncer_trap_count, 0)})`, deltas.bouncer_trap_count > 0 ? '#e11d48' : '#0f172a')}
        </tr>
        <tr>
          ${stat('Avg reading time', `${current.avg_reading_time_sec}s (${signed(deltas.avg_reading_time_sec, 1)}s)`)}
          ${stat('Accuracy', `${current.accuracy_pct}% (${signed(deltas.accuracy_pct, 1)})`)}
        </tr>
      </table>

      <div style="margin-top:20px;">${diagnosisBlock}</div>

      <div style="margin-top:22px;">
        <div style="font-size:13px;font-weight:700;color:#0f172a;text-transform:uppercase;letter-spacing:.04em;">Top 3 Weak Concept Clusters</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${clusters}</table>
      </div>

      <div class="cta" style="text-align:center;margin:28px 0 8px;">
        <a href="${escapeHtml(quizUrl)}" style="display:inline-block;background:#059669;color:#ffffff;font-size:16px;font-weight:700;text-decoration:none;padding:16px 28px;border-radius:10px;">${WEEKLY_PULSE_CTA_LABEL}</a>
        <div style="font-size:12px;color:#64748b;margin-top:10px;">60% fresh questions from your weakest clusters · 40% habit-correction drills</div>
      </div>
    </td></tr>

    <tr><td style="background:#f8fafc;padding:16px 24px;font-size:12px;color:#64748b;text-align:center;">
      ${params.reportsUrl ? `<a href="${escapeHtml(params.reportsUrl)}" style="color:#059669;font-weight:600;">View full report history</a> · ` : ''}You receive this because weekly emails are enabled on your SahiTick (sahitick.in) account.
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    `Hi ${first}, here's your week (${analysis.week_start} → ${analysis.week_end})`,
    `Net score: ${current.net_score} (${signed(deltas.net_score)} vs last week)`,
    `50-50 strike rate: ${current.fifty_fifty_strike_rate}% (${signed(deltas.fifty_fifty_strike_rate, 1)})`,
    `Bouncer traps: ${current.bouncer_trap_count} (${signed(deltas.bouncer_trap_count, 0)})`,
    `Avg reading time: ${current.avg_reading_time_sec}s (${signed(deltas.avg_reading_time_sec, 1)}s)`,
    '',
    analysis.root_cause
      ? `#1 Root cause: ${analysis.root_cause.title} - ${analysis.root_cause.message}`
      : analysis.win
        ? `Biggest win: ${analysis.win.title} - ${analysis.win.message}`
        : '',
    '',
    'Top weak clusters:',
    ...analysis.top_leaking_clusters.map((c, i) => `${i + 1}. ${c.concept_cluster} (${c.wrong} wrong)`),
    '',
    `${WEEKLY_PULSE_CTA_LABEL}: ${quizUrl}`,
  ].join('\n');

  return { subject, html, text };
}
