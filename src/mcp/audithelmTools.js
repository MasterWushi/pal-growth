"use strict";
// AuditHelm MCP tools. Registered only when AuditHelm is configured (env vars, the keychain login
// saved by `pal-growth audithelm login`, or the workspace's palsync login for user/pass), so pal
// sessions without AuditHelm pay zero tool bytes. The server registers them later if config
// appears during the session. They never touch the pal session or lock (needsCtx:false).
// clientId is optional: when omitted, the workspace's linked client (.palsync/audithelm.json,
// written by `pal-growth audithelm link`) is used.
const { z } = require("zod");
const { createClient, audithelmConfig, isConfigured, resolveClientId, errorResult, AuditHelmError } = require("../core/audithelm");
const { loadProposalsInWorkspace, checkUpdateFindingProposal } = require("../core/proposals");

const clientIdShape = { clientId: z.number().int().positive().optional() };
const READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };
const LINKED = " clientId defaults to the client linked to this workspace (pal-growth audithelm link).";
// Large idea lists exceed the MCP token limit, so the MCP tool asks for fewer rows than the pal default (200).
const MCP_IDEAS_DEFAULT_LIMIT = 50;

function result(value) {
    return Object.assign({}, value, { message: JSON.stringify(value) });
}

function failure(err) {
    const out = errorResult(err);
    return Object.assign(out, { toolError: true, message: JSON.stringify(out) });
}

function workspaceOf(ctx) {
    return (ctx && ctx.workspaceDir) || process.env.PALSYNC_WORKSPACE || process.cwd();
}

function makeTool(name, title, description, inputShape, annotations, invoke) {
    const usesClientId = Object.prototype.hasOwnProperty.call(inputShape, "clientId");
    return {
        name, title, description, inputShape, annotations,
        needsCtx: false,
        async run(ctx, args = {}) {
            const workspaceDir = workspaceOf(ctx);
            try {
                const client = (ctx && ctx.audithelmClient) ||
                    createClient({ config: audithelmConfig(process.env, { workspaceDir }) });
                const input = usesClientId
                    ? Object.assign({}, args, { clientId: resolveClientId(args.clientId, workspaceDir) })
                    : args;
                return result(await invoke(client, input, workspaceDir));
            } catch (err) {
                if (err && err.name === "AuditHelmError") return failure(err);
                throw err;
            }
        }
    };
}

const AUDITHELM_TOOLS = [
    makeTool("audithelm_clients", "List AuditHelm clients",
        "List the AuditHelm workspace's clients (clientId, name, host, status). Start here to find a clientId.",
        {}, READ, client => client.clients()),
    makeTool("audithelm_triage", "Triage an AuditHelm client",
        "One compact SEO triage for a client: latest check, active findings, failing rule results, Search Console totals and top queries/pages. all:true also returns passing rules." + LINKED,
        Object.assign({ all: z.boolean().optional() }, clientIdShape), READ,
        (client, a) => client.triage(a.clientId, { all: !!a.all })),
    makeTool("audithelm_striking_distance", "Find striking-distance queries",
        "Search Console queries ranking between minPos (8) and maxPos (20) with at least minImpressions (100), sorted by estimated click upside. groupedByPage:true groups queries under the exact ranking page URL; groupedByPage:false (older data) returns separate pages and queries lists." + LINKED,
        Object.assign({
            minImpressions: z.number().min(0).optional(),
            minPos: z.number().min(0).optional(),
            maxPos: z.number().min(0).optional()
        }, clientIdShape), READ,
        (client, a) => client.strikingDistance(a.clientId, a)),
    makeTool("audithelm_crawl_pages", "List crawled pages",
        "Crawled pages of the client's latest completed check: URL, status, redirect, title, meta description, canonical, H1." + LINKED,
        clientIdShape, READ, (client, a) => client.crawlPages(a.clientId)),
    makeTool("audithelm_dataforseo", "Read DataForSEO summary",
        "Latest complete DataForSEO snapshot for a client: backlink totals and, per page (root + up to 5 top pages), CrUX field data (fieldState, fieldScope page|origin, lcpMs, inpMs, cls, ratings) and Lighthouse lab scores. Use field data for Core Web Vitals pass/fail; lab is a diagnostic only. Adds referringDomains[] (domain, rank, backlinks, firstSeen, lastSeen, lostDate, spamScore), competitors[] (domain, rank, intersections, etv, avgPosition, keyword, url, searchVolume, fetchedAt), serpObservations[] (rank, keyword, sampleItemId, providerTaskId, status, aiOverviewState, itemTypes, pollCount, errorCount, fetchedAt) and maps[] (keyword, rank, position, gbpName, rating, reviewCount, fetchedAt); fields AuditHelm does not store are null. The current writer stores only referring_domain and maps_rank, so competitor/serp rows are legacy and read empty on new snapshots." + LINKED,
        clientIdShape, READ, (client, a) => client.dataForSeo(a.clientId)),
    makeTool("audithelm_reports", "List AuditHelm reports",
        "AuditHelm reports for a client: reportId, clientId, period, status, revision, checkId, approvedAt, releasedAt, newest first." + LINKED,
        clientIdShape, READ, (client, a) => client.reports(a.clientId)),
    makeTool("audithelm_search_console", "Read Search Console windows",
        "Stored Search Console window for a client: totals, top queries and pages, query/page pairs, plus devices, countries and searchAppearance samples ({label, clicks, impressions} string values, empty = []) and brandSplit {branded, nonBranded} with brandSplitNote (null + note not_synced/before_2026_02_21/not_eligible/quota/provider_error when no split exists). window: latest (default), prior, yoy or all (all adds windows {latest, prior, yoy}, each a window object or null). Top-level period {start, end, property}; each window also carries period {start, end}. No stored window: searchConsole is null." + LINKED,
        Object.assign({ window: z.enum(["latest", "prior", "yoy", "all"]).optional() }, clientIdShape), READ,
        (client, a) => client.searchConsole(a.clientId, { window: a.window })),
    makeTool("audithelm_gsc_daily", "Read daily Search Console rows",
        "Daily Search Console rows for a date range: date, clicks, impressions, ctr, position (ctr/position are strings), date-ascending, paged by offset/limit with total and truncated." + LINKED,
        Object.assign({
            start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
            end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
            offset: z.number().int().min(0).optional(),
            limit: z.number().int().min(1).max(5000).optional()
        }, clientIdShape), READ,
        (client, a) => client.gscDaily(a.clientId, a)),
    makeTool("audithelm_index_status", "Read index status",
        "Index status from the newest stored Search Console import: sitemaps[] (path, type, lastSubmitted, lastDownloaded, errors, warnings, contents null, isPending) and page inspections[] (url, verdict, coverageState, robotsTxtState null, indexingState, pageFetchState, googleCanonical, userCanonical, lastCrawlTime, mobileUsability null, richResults, richVerdict, richTypes, richIssues). offset/limit page inspections only; no stored data = empty lists, total 0, not an error." + LINKED,
        Object.assign({
            offset: z.number().int().min(0).optional(),
            limit: z.number().int().min(1).max(5000).optional()
        }, clientIdShape), READ,
        (client, a) => client.indexStatus(a.clientId, a)),
    makeTool("audithelm_ai_visibility", "Read AI visibility run",
        "Newest AI visibility run for a client (or the month given, yyyy-MM): runId, month, status, engines[{engine}], startedAt, completedAt, mention counts and results[] (engine, keyword, brandCited bool, citedUrl, domain, position, brandNamed null, competitorsNamed null, fetchedAt, answerText, sourcesJson). offset/limit page results. run is null when the client has no run. Optional panelVersion returns run.panel {panelVersion, engines[{engine, engineState}], results[], skipped} when the run has a panel." + LINKED,
        Object.assign({
            month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
            panelVersion: z.string().optional(),
            offset: z.number().int().min(0).optional(),
            limit: z.number().int().min(1).max(5000).optional()
        }, clientIdShape), READ,
        (client, a) => client.aiVisibility(a.clientId, a)),
    makeTool("audithelm_backlinks", "Read backlinks (paid)",
        "Paid: live backlinks for the client host from DataForSEO. mode live (default), new or lost; limit defaults to 200 (1..1000). Cost is about $0.024 per provider call plus $0.000036 per row and counts toward the client and workspace DataForSEO caps. Results are cached for 30 days (fromCache, cost 0); a hit needs limit not above the cached size. refresh:true always calls the provider and costs money. Returns rows[] (urlFrom, domainFrom, urlTo, anchor, dofollow, rel{nofollow, sponsored, ugc}, domainFromRank, pageFromRank, backlinkSpamScore, firstSeen, lastSeen, isLost, linksCount, domainFromCountry, domainFromOrganicEtv null today), total, truncated, anchorMix{branded, url, generic, exact, other}, cost, fromCache and fetchedAt." + LINKED,
        Object.assign({
            mode: z.enum(["live", "new", "lost"]).optional(),
            limit: z.number().int().min(1).max(1000).optional(),
            refresh: z.boolean().optional()
        }, clientIdShape),
        { readOnlyHint: true, destructiveHint: false, idempotentHint: false, openWorldHint: true },
        (client, a) => client.backlinks(a.clientId, a)),
    makeTool("audithelm_keyword_metrics", "Keyword search volume and difficulty",
        "Google Ads search volume plus DataForSEO Labs keyword difficulty for 1-1000 keywords (max 80 characters each). location is a state/city name like \"Utah\" or \"Provo,Utah,United States\" (a city needs its state), or a Google Ads location code; it defaults to the client's Maps state. Difficulty is country-level. Results are cached for 30 days (fromCache, cost 0). A null searchVolume means Google has no or low data: never treat it as 0. Each client has a monthly keyword-metrics spend cap ($2 default) and the workspace has a DataForSEO cap; exceeding either is an error." + LINKED,
        Object.assign({
            keywords: z.array(z.string().min(1).max(80)).min(1).max(1000),
            location: z.string().optional(),
            language: z.string().optional(),
            refresh: z.boolean().optional()
        }, clientIdShape),
        { readOnlyHint: true, destructiveHint: false, idempotentHint: false, openWorldHint: true },
        (client, a) => client.keywordMetrics(a.clientId, a)),
    makeTool("audithelm_keyword_ideas", "New keyword ideas with real search volume",
        "New keyword ideas with real Google search volume from 4 sources. mode seeds = Google Ads keywords_for_keywords; site = keywords_for_site; competitor_ranked = DataForSEO Labs ranked keywords with rankPosition/rankUrl; gap = keywords the competitor ranks for and the client does not. seeds: 1-20 seed keywords (max 80 characters each). Inputs per mode: seeds needs seeds; site uses domain (optional, defaults to the client's domain); competitor_ranked REQUIRES domain set to the competitor's host (it does not default to the client's domain; bad_domain otherwise); gap REQUIRES competitorDomain set to the competitor's host (domain is ignored). Google Ads modes use the client's state/city; Labs modes use the country and include difficulty. location is a state/city name like \"Utah\" or \"Provo,Utah,United States\" (a city needs its state), or a Google Ads location code; it defaults to the client's Maps state. Results are cached for 30 days (fromCache, cost 0), and volume also seeds the keyword_metrics cache. limit defaults to 50 here to keep results small (max 1000; ask for more only when needed); minVolume drops rows below that volume. A null searchVolume means Google has no or low data: never treat it as 0. Ideas cost more than metrics ($0.09 per Google Ads call; Labs $0.012 + $0.00012 per row) and count toward the client keyword cap and the workspace DataForSEO cap. Use keyword_metrics for difficulty on a short list only." + LINKED,
        Object.assign({
            mode: z.enum(["seeds", "site", "competitor_ranked", "gap"]),
            seeds: z.array(z.string().min(1).max(80)).min(1).max(20).optional(),
            domain: z.string().optional(),
            competitorDomain: z.string().optional(),
            location: z.string().optional(),
            language: z.string().optional(),
            limit: z.number().int().min(1).max(1000).optional(),
            minVolume: z.number().min(0).optional(),
            refresh: z.boolean().optional()
        }, clientIdShape),
        { readOnlyHint: true, destructiveHint: false, idempotentHint: false, openWorldHint: true },
        (client, a) => client.keywordIdeas(a.clientId, Object.assign({}, a, { limit: a.limit == null ? MCP_IDEAS_DEFAULT_LIMIT : a.limit }))),
    makeTool("audithelm_update_finding", "Update an AuditHelm finding",
        "Requires proposalId (NNN). Refused unless that proposal is APPROVED, names this findingId in AuditHelm Finding, and the change sets status In progress and/or a note (never assignee or dismissReason). Owners use the CLI (pal-growth audithelm update-finding) for other changes.",
        {
            findingId: z.number().int().positive(),
            status: z.string().optional(),
            assignee: z.string().optional(),
            note: z.string().optional(),
            dismissReason: z.string().optional(),
            proposalId: z.string().regex(/^\d{3}$/)
        },
        { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
        (client, a, workspaceDir) => {
            if (typeof a.proposalId !== "string" || !/^\d{3}$/.test(a.proposalId)) {
                throw new AuditHelmError("invalid_input", "proposalId is required: pass the 3-digit proposal id (NNN) of the APPROVED proposal that names this findingId in AuditHelm Finding (owners use the CLI for other changes).");
            }
            let verdict;
            try {
                verdict = checkUpdateFindingProposal(loadProposalsInWorkspace(workspaceDir), a);
            } catch (err) {
                verdict = { ok: false, reason: err && err.message ? err.message : String(err) };
            }
            if (!verdict.ok) throw new AuditHelmError("invalid_input", verdict.reason);
            const { proposalId, ...rest } = a;
            return client.updateFinding(rest);
        }),
    makeTool("audithelm_recheck", "Start an AuditHelm check",
        "Queue a new paid check for a client. Returns state already_running (not an error) when one is in progress." + LINKED,
        clientIdShape,
        { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
        (client, a) => client.recheck(a.clientId)),
    makeTool("audithelm_link_checks", "List broken links",
        "Link checks of the latest check. brokenOnly (default true) keeps rows with a non-OK state or HTTP >= 400." + LINKED,
        Object.assign({ brokenOnly: z.boolean().optional() }, clientIdShape), READ,
        (client, a) => client.linkChecks(a.clientId, { brokenOnly: a.brokenOnly !== false })),
    makeTool("audithelm_page_facts", "Read page facts",
        "Per-page facts of the latest check (lang, viewport, headings, images, links, hreflang, entity, mixed content). url filters to one page." + LINKED,
        Object.assign({ url: z.string().optional() }, clientIdShape), READ,
        (client, a) => client.pageFacts(a.clientId, { url: a.url })),
    makeTool("audithelm_requirements", "Read requirement details",
        "Rule details (title, source, method, explanation, remediation hint). reqIds limits to those rules.",
        { reqIds: z.array(z.string()).optional() }, READ,
        (client, a) => client.requirements(a.reqIds))
];

// options are passed to audithelmConfig (workspaceDir, and keychain/resolvePassword in tests).
function audithelmTools(env = process.env, options = {}) {
    return isConfigured(env, options) ? AUDITHELM_TOOLS : [];
}

module.exports = { AUDITHELM_TOOLS, audithelmTools };
