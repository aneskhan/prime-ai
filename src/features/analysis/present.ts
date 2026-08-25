/**
 * Presentation helpers: turn analysis output into the strings and 0..1 bar
 * fills the UI renders. Kept out of the components so the wording rules live in
 * one place and can be checked without mounting a screen.
 */

import type { Strings } from '../../i18n/strings';
import type { AnalysisResult, BodyRatios, Sex } from './types';
import { scoreComponents } from './score';

export function formatScore(score: number): string {
  return score.toFixed(1);
}

export function formatRatio(value: number): string {
  return value.toFixed(2);
}

export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}

export function formatCm(value: number): string {
  return `${Math.round(value)}`;
}

/** Body-fat is an estimate, so it is always shown as a range. */
export function formatBodyFat(percent: number, band: number): string {
  const low = Math.max(0, percent - band);
  const high = percent + band;
  return `${low.toFixed(0)}–${high.toFixed(0)}%`;
}

export function formatDelta(delta: number): string {
  const sign = delta > 0 ? '+' : delta < 0 ? '−' : '';
  return `${sign}${Math.abs(delta).toFixed(1)}`;
}

export function verdictFor(score: number, t: Strings): string {
  if (score >= 8.5) return t.result.verdicts.excellent;
  if (score >= 7) return t.result.verdicts.good;
  if (score >= 5) return t.result.verdicts.fair;
  return t.result.verdicts.low;
}

export interface MetricView {
  key: keyof Strings['result']['metrics'];
  label: string;
  value: string;
  /** Null when the metric could not be measured. */
  progress: number | null;
  highlighted: boolean;
}

/**
 * The proportions list from the result screen. Bar fill uses the *scored*
 * component rather than the raw ratio, so a full bar always means "at target"
 * regardless of whether higher or lower is better for that metric.
 */
export function metricViews(result: AnalysisResult, t: Strings): MetricView[] {
  const c = scoreComponents(result.ratios, result.subject.sex);
  const r = result.ratios;

  return [
    {
      key: 'shoulderToWaist',
      label: t.result.metrics.shoulderToWaist,
      value: formatRatio(r.shoulderToWaist),
      progress: c.shoulderToWaist,
      highlighted: c.shoulderToWaist >= 0.85,
    },
    {
      key: 'chestToWaist',
      label: t.result.metrics.chestToWaist,
      value: formatRatio(r.chestToWaist),
      progress: c.chestToWaist,
      highlighted: c.chestToWaist >= 0.85,
    },
    {
      key: 'waistToHip',
      label: t.result.metrics.waistToHip,
      value: formatRatio(r.waistToHip),
      progress: c.waistToHip,
      highlighted: c.waistToHip >= 0.85,
    },
    {
      key: 'symmetry',
      label: t.result.metrics.symmetry,
      value: r.symmetry == null ? t.common.unavailable : formatPercent(r.symmetry * 100),
      progress: c.symmetry,
      highlighted: c.symmetry != null && c.symmetry >= 0.85,
    },
    {
      key: 'muscleIndex',
      label: t.result.metrics.muscleIndex,
      value: `${result.estimates.muscleIndex}/100`,
      progress: result.estimates.muscleIndex / 100,
      highlighted: result.estimates.muscleIndex >= 70,
    },
    {
      key: 'bodyFat',
      label: t.result.metrics.bodyFat,
      value: formatBodyFat(result.estimates.bodyFatPercent, result.estimates.bodyFatBand),
      // Body fat has no "more is better" direction, so it carries no bar.
      progress: null,
      highlighted: false,
    },
  ];
}

/** Target bands shown on the proportions screen, phrased per sex. */
export function primeRanges(sex: Sex, t: Strings): Array<{ label: string; value: string }> {
  const waistToHeight = `${t.proportions.sites.waist} / ${t.profile.heightShort}`;
  return sex === 'male'
    ? [
        { label: t.result.metrics.shoulderToWaist, value: '> 1.60' },
        { label: t.result.metrics.waistToHip, value: '< 0.90' },
        { label: waistToHeight, value: '< 0.50' },
      ]
    : [
        { label: t.result.metrics.shoulderToWaist, value: '> 1.40' },
        { label: t.result.metrics.waistToHip, value: '< 0.80' },
        { label: waistToHeight, value: '< 0.49' },
      ];
}

/** Whether a ratio currently sits inside its Prime band. */
export function meetsPrimeRange(ratios: BodyRatios, sex: Sex): boolean[] {
  return sex === 'male'
    ? [ratios.shoulderToWaist > 1.6, ratios.waistToHip < 0.9, ratios.waistToHeight < 0.5]
    : [ratios.shoulderToWaist > 1.4, ratios.waistToHip < 0.8, ratios.waistToHeight < 0.49];
}
