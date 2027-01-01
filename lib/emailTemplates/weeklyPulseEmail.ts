import type { WeeklyAnalysis } from '@/types/diagnostic';

export interface WeeklyPulseEmailParams {
  name: string | null;
  analysis: WeeklyAnalysis;
  /** Absolute URL of the generated Fix-My-Leaks quiz (`/quiz/[id]?mode=practice`). */
  quizUrl: string;
  reportsUrl?: string;
  /** Absolute URL of the Monday Autopsy Planner (`https://sahitick.in/planner`). */
  plannerUrl?: string;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export const WEEKLY_PULSE_CTA_LABEL = 'Start My 15-Question Fix-My-Leaks Quiz';
export const MONDAY_AUTOPSY_CTA_LABEL = 'Open Monday Autopsy Plan →';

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
  const plannerUrl = params.plannerUrl ?? 'https://sahitick.in/planner';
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

  // Section 1: Sunday Mock Autopsy — Top 3 Leaks
  const autopsy = analysis.sunday_autopsy ?? null;
  const autopsyBlock =
    autopsy && autopsy.leaks.length > 0
      ? `
      <div style="margin-top:22px;background:#fef2f2;border:1px solid #fecaca;border-radius:12px;padding:16px;">
        <div style="font-size:11px;font-weight:700;color:#b91c1c;text-transform:uppercase;letter-spacing:.06em;">
          Sunday Mock Autopsy — Top ${autopsy.leaks.length} Leaks (-${escapeHtml(autopsy.top3_negative_marks_lost.toFixed(2))} Bleed)
        </div>
        <div style="font-size:13px;color:#475569;margin-top:4px;">
          From <strong>${escapeHtml(autopsy.attempt_title)}</strong> — auto-injected at the top of your Monday Planner:
        </div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px;">
          ${autopsy.leaks
            .map(
              (leak, idx) => `
          <tr>
            <td style="padding:8px 0;border-bottom:1px solid #fee2e2;font-size:13px;color:#0f172a;">
              <strong>#${idx + 1} ${escapeHtml(leak.micro_theme_name)}</strong>
              <span style="color:#b91c1c;font-weight:700;"> · -${escapeHtml(leak.negative_marks_lost.toFixed(2))} marks</span><br/>
              <span style="font-size:12px;color:#64748b;">${escapeHtml(leak.subject_name)} · ${leak.wrong_count} wrong / ${leak.attempted_count} tried · </span>
              <a href="${escapeHtml(leak.explore_url)}" style="font-size:12px;color:#059669;font-weight:700;text-decoration:none;">Practice PYQs →</a>
            </td>
          </tr>`
            )
            .join('')}
        </table>
      </div>`
      : '';

  // Section 2: Memory Decay Radar (Amber 11–14d & Red 15–21d+)
  const decayRadar = analysis.decay_radar ?? [];
  const decayRadarBlock =
    decayRadar.length > 0
      ? `
      <div style="margin-top:20px;background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:16px;">
        <div style="font-size:11px;font-weight:700;color:#b45309;text-transform:uppercase;letter-spacing:.06em;">
          Memory Decay Radar (Amber 11–14d &amp; Red 15–21d+)
        </div>
        <div style="font-size:13px;color:#475569;margin-top:4px;">
          Refresh these studied topics before UPSC qualifiers slip out of long-term memory:
        </div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;">
          ${decayRadar
            .map((item) => {
              const badgeBg = item.freshness === 'RED' ? '#fee2e2' : '#fef3c7';
              const badgeColor =
                item.freshness === 'RED' ? '#b91c1c' : '#b45309';
              return `
          <tr>
            <td style="padding:7px 0;border-bottom:1px solid #fde68a;font-size:13px;color:#0f172a;">
              <span style="display:inline-block;background:${badgeBg};color:${badgeColor};font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px;margin-right:6px;">${escapeHtml(item.status_label)}</span>
              <strong>${escapeHtml(item.micro_theme_name)}</strong>
              <span style="font-size:12px;color:#64748b;"> (${escapeHtml(item.subject_name)}) · </span>
              <a href="${escapeHtml(item.explore_url)}" style="font-size:12px;color:#059669;font-weight:700;text-decoration:none;">Revise →</a>
            </td>
          </tr>`;
            })
            .join('')}
        </table>
      </div>`
      : '';

  // Section 3: Upcoming 7/11/21 Revision Queue + Monday Autopsy Plan CTA
  const digest = analysis.revision_digest;
  const revisionDigestBlock = `
      <div style="margin-top:20px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px;">
        <div style="font-size:11px;font-weight:700;color:#14532d;text-transform:uppercase;letter-spacing:.06em;">
          Upcoming 7 / 11 / 21-Day Revision Queue
        </div>
        <div style="font-size:14px;color:#0f172a;margin-top:6px;">
          <strong>${digest?.upcoming_7d_count ?? 0}</strong> revision${(digest?.upcoming_7d_count ?? 0) === 1 ? '' : 's'} queued for the coming week
          <span style="color:#64748b;font-size:13px;">
            (${digest?.due_now_count ?? 0} due now · ${digest?.fresh_green_count ?? 0} fresh · ${digest?.fading_amber_count ?? 0} fading · ${digest?.decaying_red_count ?? 0} decaying)
          </span>
        </div>
        ${
          digest && digest.upcoming_items.length > 0
            ? `<div style="margin-top:8px;font-size:12px;color:#475569;line-height:1.6;">
                ${digest.upcoming_items
                  .slice(0, 4)
                  .map(
                    (it) =>
                      `• <strong>${escapeHtml(it.micro_theme_name)}</strong> (${escapeHtml(it.trigger_label)} → ${escapeHtml(it.next_interval_label)})`
                  )
                  .join('<br/>')}
              </div>`
            : ''
        }
        <div class="cta" style="margin-top:14px;">
          <a href="${escapeHtml(plannerUrl)}" style="display:inline-block;background:#14532d;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;padding:12px 20px;border-radius:10px;">${escapeHtml(MONDAY_AUTOPSY_CTA_LABEL)}</a>
        </div>
      </div>`;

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

      ${autopsyBlock}

      ${decayRadarBlock}

      ${revisionDigestBlock}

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

  const textLines: string[] = [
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
  ];

  if (autopsy && autopsy.leaks.length > 0) {
    textLines.push(
      '',
      `Sunday Mock Autopsy — Top ${autopsy.leaks.length} Leaks (${autopsy.attempt_title}, -${autopsy.top3_negative_marks_lost.toFixed(2)} marks):`,
      ...autopsy.leaks.map(
        (l, idx) =>
          `${idx + 1}. ${l.micro_theme_name} (${l.wrong_count} wrong, -${l.negative_marks_lost.toFixed(2)} marks) -> ${l.explore_url}`
      )
    );
  }

  if (decayRadar.length > 0) {
    textLines.push(
      '',
      'Memory Decay Radar (Amber 11-14d & Red 15-21d+):',
      ...decayRadar.map(
        (d) => `- [${d.status_label}] ${d.micro_theme_name} -> ${d.explore_url}`
      )
    );
  }

  textLines.push(
    '',
    `Upcoming 7/11/21 Revision Queue: ${digest?.upcoming_7d_count ?? 0} due in the coming week (${digest?.due_now_count ?? 0} due now).`,
    `${MONDAY_AUTOPSY_CTA_LABEL} ${plannerUrl}`,
    '',
    'Top weak clusters:',
    ...analysis.top_leaking_clusters.map(
      (c, i) => `${i + 1}. ${c.concept_cluster} (${c.wrong} wrong)`
    ),
    '',
    `${WEEKLY_PULSE_CTA_LABEL}: ${quizUrl}`
  );

  return { subject, html, text: textLines.join('\n') };
}
