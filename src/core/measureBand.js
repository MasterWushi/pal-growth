"use strict";
// Calculated noise band for growth-measure verdicts (spec 55). Pure arithmetic:
// given a before value, an after value, and site-wide daily click rows, decide
// win / neutral / loss / inconclusive without the model estimating variation.
//
// Defaults (heuristics, not Google rules — COMMON_V4 rule 5; the caller may
// change any of them with a written reason):
//   k = 2                  relative band = k * cv * before
//   12 weeks               full weeks of site daily clicks before Published
//   2 * sqrt(before)       count noise floor (default Poisson estimate)
//   minVolume = 30 clicks  both values below this is low volume (leads: 3)
//   4 full weeks minimum   fewer weeks is "not enough daily data"
//
// AuditHelm daily rows are site-wide only (date, clicks, impressions, ctr,
// position); there is no page or query dimension, so the relative band comes
// from site-wide weekly variation, not from the measured page itself.

const DAY_MS = 86400000;

const DEFAULT_K = 2;
const DEFAULT_WEEKS = 12;
const DEFAULT_MIN_WEEKS = 4;
const DEFAULT_MIN_VOLUME_CLICKS = 30;
const DEFAULT_MIN_VOLUME_LEADS = 3;

const BAND_NOTE = "Noise band from site-wide daily clicks plus a count floor (2*sqrt(before)), " +
    "not page daily data: AuditHelm daily rows are site-wide only, so this estimate does not " +
    "measure one page's own variation.";

function nonNegative(value, name) {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) throw new TypeError(name + " must be a non-negative number, got: " + value);
    return n;
}

function positiveInt(value, name) {
    const n = Number(value);
    if (!Number.isInteger(n) || n <= 0) throw new TypeError(name + " must be a positive integer, got: " + value);
    return n;
}

// --- dates (pure, UTC) -------------------------------------------------------

function dateMs(value) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value === undefined || value === null ? "" : value).trim());
    if (!m) return null;
    const year = Number(m[1]), month = Number(m[2]), day = Number(m[3]);
    const ms = Date.UTC(year, month - 1, day);
    const d = new Date(ms);
    return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day ? ms : null;
}

function isValidDate(value) {
    return dateMs(value) !== null;
}

function formatMs(ms) {
    const d = new Date(ms);
    const mo = String(d.getUTCMonth() + 1).padStart(2, "0");
    const day = String(d.getUTCDate()).padStart(2, "0");
    return d.getUTCFullYear() + "-" + mo + "-" + day;
}

// The daily window the band reads: `weeks` full weeks ending the day before
// `published`. Pure date arithmetic; the fetch itself is siteDailyForBand.
function bandWindow(published, weeks) {
    const pubMs = dateMs(published);
    if (pubMs === null) throw new TypeError("published must be a YYYY-MM-DD date, got: " + published);
    const w = weeks == null ? DEFAULT_WEEKS : positiveInt(weeks, "weeks");
    const endMs = pubMs - DAY_MS;
    const startMs = endMs - (w * 7 - 1) * DAY_MS;
    return { start: formatMs(startMs), end: formatMs(endMs) };
}

// --- weekly sums -------------------------------------------------------------

// Sum site daily clicks into full 7-day weeks. Blocks are anchored at the
// requested window start (the `start` date of the band window) so a missing
// first day cannot shift every later week; when no start is given, the
// earliest valid row date is the anchor. A block counts only when it holds
// exactly 7 distinct dates, so a missing day drops its whole week instead of
// silently shrinking it. Rows with an invalid date, and rows whose clicks
// are null, invalid, or negative, count as missing days (the date is dropped
// entirely when the last row for it is invalid); an explicit 0 counts as a
// real day. A repeated date keeps the last row. Returns weekly sums in date
// order.
function weeklySums(siteDaily, anchorDate) {
    const byDate = new Map();
    for (const row of siteDaily || []) {
        const ms = dateMs(row && row.date);
        if (ms === null) continue;
        const clicks = row.clicks == null ? NaN : Number(row.clicks);
        if (!Number.isFinite(clicks) || clicks < 0) {
            byDate.delete(ms);
            continue;
        }
        byDate.set(ms, clicks);
    }
    const dates = [...byDate.keys()].sort((a, b) => a - b);
    if (!dates.length) return [];
    const anchor = anchorDate == null ? dates[0] : dateMs(anchorDate);
    if (anchor === null) throw new TypeError("anchorDate must be a YYYY-MM-DD date, got: " + anchorDate);
    const blocks = new Map();
    for (const ms of dates) {
        if (ms < anchor) continue;
        const idx = Math.floor((ms - anchor) / (7 * DAY_MS));
        if (!blocks.has(idx)) blocks.set(idx, { days: new Set(), sum: 0 });
        const b = blocks.get(idx);
        if (!b.days.has(ms)) { b.days.add(ms); b.sum += byDate.get(ms); }
    }
    return [...blocks.entries()]
        .filter(([, b]) => b.days.size === 7)
        .sort((a, b) => a[0] - b[0])
        .map(([, b]) => b.sum);
}

// --- the band ----------------------------------------------------------------

// measureBand({ before, after, beforeDays, afterDays, forecastDirection,
//               siteDaily, options, published })
// Scales `after` to `beforeDays` so both values cover the same span, then
// band = max(k * cv * before, 2 * sqrt(before)) where cv is the coefficient
// of variation (population sd / mean) of the most recent `weeks` full weekly
// site-click sums. Weekly blocks anchor at the band window start for
// `published` (options.weeks back from Published) when `published` is given;
// rows before that start are ignored, so a fetched window of a different
// length cannot shift the weeks. The low-volume check compares the scaled
// values (before and after scaled to beforeDays) with minVolume. Returns
// { verdict, reason, band, change, cv, weeks, defaults, note }.
function measureBand(input) {
    const optsIn = (input && input.options) || {};
    const before = nonNegative(input && input.before, "before");
    const after = nonNegative(input && input.after, "after");
    const beforeDays = positiveInt(input && input.beforeDays, "beforeDays");
    const afterDays = positiveInt(input && input.afterDays, "afterDays");
    const direction = String((input && input.forecastDirection) || "").trim().toLowerCase();
    if (!["up", "down", "unknown"].includes(direction)) {
        throw new TypeError("forecastDirection must be up, down, or unknown, got: " + (input && input.forecastDirection));
    }
    const k = optsIn.k == null ? DEFAULT_K : Number(optsIn.k);
    if (!Number.isFinite(k) || k <= 0) throw new TypeError("options.k must be a positive number, got: " + optsIn.k);
    const windowWeeks = optsIn.weeks == null ? DEFAULT_WEEKS : positiveInt(optsIn.weeks, "options.weeks");
    const minVolume = optsIn.minVolume == null ? DEFAULT_MIN_VOLUME_CLICKS : nonNegative(optsIn.minVolume, "options.minVolume");
    const minWeeks = optsIn.minWeeks == null ? DEFAULT_MIN_WEEKS : positiveInt(optsIn.minWeeks, "options.minWeeks");

    const scaledBefore = before;
    const scaledAfter = after * (beforeDays / afterDays);
    const change = scaledAfter - scaledBefore;

    const anchor = input && input.published != null ? bandWindow(input.published, windowWeeks).start : undefined;
    const used = weeklySums(input && input.siteDaily, anchor).slice(-windowWeeks);
    let cv = null;
    let relativeBand = 0;
    if (used.length) {
        const mean = used.reduce((s, v) => s + v, 0) / used.length;
        const sd = Math.sqrt(used.reduce((s, v) => s + (v - mean) * (v - mean), 0) / used.length);
        cv = mean > 0 ? sd / mean : 0;
        relativeBand = k * cv * scaledBefore;
    }
    const countFloor = 2 * Math.sqrt(Math.max(0, scaledBefore));
    const band = Math.max(relativeBand, countFloor);

    let verdict;
    let reason = null;
    if (scaledBefore < minVolume && scaledAfter < minVolume) {
        reason = "low volume";
        verdict = "inconclusive: low volume";
    } else if (used.length < minWeeks) {
        reason = "not enough daily data";
        verdict = "inconclusive: not enough daily data";
    } else if (Math.abs(change) <= band) {
        verdict = "neutral";
    } else {
        const favourable = direction === "down" ? change < 0 : change > 0;
        verdict = favourable ? "win" : "loss";
    }

    return {
        verdict,
        reason,
        band,
        change,
        cv,
        weeks: used.length,
        defaults: { k, weeks: windowWeeks, minVolume, minWeeks },
        note: BAND_NOTE
    };
}

// Fetch the site daily rows for the band window through an AuditHelm client
// (audithelm_gsc_daily). Pages through truncated results, oldest call first.
// Returns { rows, start, end } so callers can anchor weekly blocks at the
// requested window start (measureBand does this itself from `published`).
async function siteDailyForBand(client, clientId, published, options) {
    const weeks = options && options.weeks != null ? options.weeks : DEFAULT_WEEKS;
    const { start, end } = bandWindow(published, weeks);
    const rows = [];
    let offset = 0;
    for (let page = 0; page < 50; page++) {
        const res = await client.gscDaily(clientId, { start, end, offset, limit: 500 });
        const pageRows = res && Array.isArray(res.rows) ? res.rows : [];
        rows.push(...pageRows);
        if (!res || !res.truncated || pageRows.length === 0) break;
        offset += pageRows.length;
        if (res.total != null && rows.length >= res.total) break;
    }
    return { rows, start, end };
}

module.exports = {
    measureBand,
    weeklySums,
    bandWindow,
    siteDailyForBand,
    isValidDate,
    BAND_NOTE,
    DEFAULT_K,
    DEFAULT_WEEKS,
    DEFAULT_MIN_WEEKS,
    DEFAULT_MIN_VOLUME_CLICKS,
    DEFAULT_MIN_VOLUME_LEADS
};
