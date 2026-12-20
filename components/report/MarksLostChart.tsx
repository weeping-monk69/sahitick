'use client';

import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, BarChart3, CheckCircle2, PieChart as PieIcon } from 'lucide-react';
import {
  MISTAKE_CATEGORY_META,
  MISTAKE_PRIORITY_ORDER,
} from '@/lib/diagnosticEngine';
import type {
  DiagnosticSummary,
  MistakeCategory,
  PaperType,
} from '@/types/diagnostic';

interface MarksLostChartProps {
  summary: DiagnosticSummary;
  paperType?: PaperType;
  onSelectMistakeFilter?: (category: MistakeCategory) => void;
}

const AUDIT_COLORS = {
  silly: '#f43f5e', // rose-500
  ego: '#f59e0b', // amber-500
  knowledge: '#94a3b8', // slate-400 precision instrument tone
} as const;

export default function MarksLostChart({
  summary,
  paperType = 'GS_1',
  onSelectMistakeFilter,
}: MarksLostChartProps) {
  const [chartType, setChartType] = useState<'donut' | 'bar'>('donut');
  const audit = summary.marks_lost_audit;
  const isCsat = paperType === 'CSAT';
  const posMarkLabel = isCsat ? '+2.5' : '+2.0';
  const negMarkLabel = isCsat ? '-0.83' : '-0.66';

  const chartData = [
    {
      key: 'silly',
      name: 'Silly / Rushed Mistakes',
      marksLost: audit.silly_rushed_marks,
      count: audit.silly_rushed_count,
      color: AUDIT_COLORS.silly,
      hint: 'Second-guessing, keyword blindness, pair errors, fatigue',
    },
    {
      key: 'ego',
      name: 'Ego Bouncer Traps',
      marksLost: audit.ego_bouncer_marks,
      count: audit.ego_bouncer_count,
      color: AUDIT_COLORS.ego,
      hint: `Bouncers attempted with 0 eliminations (${negMarkLabel} bleed)`,
    },
    {
      key: 'knowledge',
      name: 'Knowledge & 50-50 Gaps',
      marksLost: audit.knowledge_gaps_marks,
      count: audit.knowledge_gaps_count,
      color: AUDIT_COLORS.knowledge,
      hint: 'Conceptual gaps, 50-50 misfires & blind guesses',
    },
  ];

  const nonZeroSlices = chartData.filter((d) => d.marksLost > 0);
  const totalNegativeLost = audit.total_negative_marks_lost;

  const activeMistakes = MISTAKE_PRIORITY_ORDER.map((category) => ({
    category,
    count: summary.mistake_breakdown[category] ?? 0,
    meta: MISTAKE_CATEGORY_META[category],
  })).filter((item) => item.count > 0);

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left: Recharts Marks Lost Audit */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#101217] p-5 ring-1 ring-inset ring-white/[0.04] lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-rose-400">
              Marks Lost Audit ({posMarkLabel} / {negMarkLabel} Negative Bleed)
            </div>
            <h2 className="mt-0.5 text-base font-semibold tracking-[-0.015em] text-[#F5F5F7]">
              Where Your Negative Marks Went
            </h2>
          </div>

          <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#090A0D] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setChartType('donut')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                chartType === 'donut'
                  ? 'bg-emerald-600 text-white'
                  : 'text-[#9CA3AF] hover:text-[#F5F5F7]'
              }`}
            >
              <PieIcon className="h-3.5 w-3.5" />
              Donut
            </button>
            <button
              type="button"
              onClick={() => setChartType('bar')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                chartType === 'bar'
                  ? 'bg-emerald-600 text-white'
                  : 'text-[#9CA3AF] hover:text-[#F5F5F7]'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Bar
            </button>
          </div>
        </div>

        {totalNegativeLost === 0 ? (
          <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/5 py-12 text-center">
            <CheckCircle2 className="h-8 w-8 text-emerald-400" />
            <p className="mt-2 text-sm font-semibold text-emerald-200">
              Zero Negative Marks Leaked!
            </p>
            <p className="mt-1 max-w-xs text-xs text-slate-400">
              You didn&apos;t lose a single mark to wrong answers in this
              attempt.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
            <div className="relative h-56 w-full sm:col-span-6">
              <ResponsiveContainer width="100%" height="100%">
                {chartType === 'donut' ? (
                  <PieChart>
                    <Pie
                      data={nonZeroSlices}
                      dataKey="marksLost"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={86}
                      paddingAngle={3}
                      stroke="#0b1120"
                      strokeWidth={2}
                    >
                      {nonZeroSlices.map((entry) => (
                        <Cell key={entry.key} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                        color: '#f8fafc',
                      }}
                      formatter={(value) => [
                        `-${Number(value ?? 0).toFixed(2)} M`,
                        'Negative Bleed',
                      ]}
                    />
                  </PieChart>
                ) : (
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#1e293b"
                      horizontal={false}
                    />
                    <XAxis
                      type="number"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={{ stroke: '#334155' }}
                      tickLine={false}
                      unit="M"
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={88}
                      tick={{ fill: '#cbd5e1', fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                        color: '#f8fafc',
                      }}
                      formatter={(value) => [
                        `-${Number(value ?? 0).toFixed(2)} M`,
                        'Negative Bleed',
                      ]}
                    />
                    <Bar dataKey="marksLost" radius={[0, 6, 6, 0]} barSize={24}>
                      {chartData.map((entry) => (
                        <Cell key={entry.key} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                )}
              </ResponsiveContainer>

              {chartType === 'donut' && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-xl font-bold text-rose-300 tabular-nums">
                    -{totalNegativeLost.toFixed(2)}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">
                    Total Bleed
                  </span>
                </div>
              )}
            </div>

            {/* Structured Legend Breakdown */}
            <div className="space-y-2.5 sm:col-span-6">
              {chartData.map((item) => {
                const share =
                  totalNegativeLost > 0
                    ? Math.round((item.marksLost / totalNegativeLost) * 100)
                    : 0;
                return (
                  <div
                    key={item.key}
                    className="rounded-xl border border-slate-800/90 bg-slate-950/60 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-xs font-semibold text-slate-100">
                          {item.name}
                        </span>
                      </div>
                      <span className="font-mono text-xs font-bold text-rose-300 tabular-nums">
                        -{item.marksLost.toFixed(2)} M
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                      <span className="truncate pr-2">{item.hint}</span>
                      <span className="shrink-0 font-mono text-slate-300 tabular-nums">
                        {item.count} Qs ({share}%)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Right: 8-Signal Priority Mistake Classifier Breakdown */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#101217] p-5 ring-1 ring-inset ring-white/[0.04] lg:col-span-5">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-amber-400">
              Strict Priority Root-Cause
            </div>
            <h2 className="mt-0.5 flex items-center gap-1.5 text-base font-semibold text-white">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              8-Factor Mistake Classifier
            </h2>
          </div>
          {summary.dominant_mistake_category && (
            <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-rose-300">
              #1 Leak
            </span>
          )}
        </div>

        {activeMistakes.length === 0 ? (
          <p className="mt-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs text-emerald-300">
            Zero mistakes classified in this attempt. Every wrong answer is
            automatically mapped to its sharpest behavioral root cause here.
          </p>
        ) : (
          <div className="mt-4 space-y-2">
            {activeMistakes.map(({ category, count, meta }) => {
              const isDominant = summary.dominant_mistake_category === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => onSelectMistakeFilter?.(category)}
                  className={`group flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-left transition ${
                    isDominant
                      ? 'border-rose-500/40 bg-rose-950/20 hover:border-rose-400/60'
                      : 'border-slate-800/90 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-100 group-hover:text-white">
                        {meta.label}
                      </span>
                      {isDominant && (
                        <span className="rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-300">
                          PRIMARY
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
                      {meta.remedy}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-1 font-mono text-xs font-bold text-rose-300 tabular-nums">
                    {count} Q{count === 1 ? '' : 's'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
