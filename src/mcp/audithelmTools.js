"use strict";
// AuditHelm MCP tools. Registered only when AuditHelm is configured (env vars, the keychain login
// saved by `pal-growth audithelm login`, or the workspace's palsync login for user/pass), so pal
// sessions without AuditHelm pay zero tool bytes. The server registers them later if config
// appears during the session. They never touch the pal session or lock (needsCtx:false).
// clientId is optional: when omitted, the workspace's linked client (.palsync/audithelm.json,
// written by `pal-growth audithelm link`) is used.
const { z } = require("zod");
const { createClient, audithelmConfig, isConfigured, resolveClientId, errorResult, AuditHelmError, CHECKLIST_STATUSES, TARGET_KEYWORD_STATUSES, TOPIC_LIMIT } = require("../core/audithelm");
const { loadProposalsInWorkspace, checkUpdateFindingProposal } = require("../core/proposals");

const clientIdShape = { clientId: z.number().int().positive().optional() };
const READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };
const PAGING = { offset: z.number().int().min(0).optional(), limit: z.number().int().min(1).optional() };
const WHEN_ASKED = "Use only when the owner asks for this change in the current conversation; no proposal is needed. ";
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
        "One compact SEO triage for a client: latest check, active findings, failing rules, and Search Console totals plus top queries and pages. all:true also returns passing rules." + LINKED,
        Object.assign({ all: z.boolean().optional() }, clientIdShape), READ,
        (client, a) => client.triage(a.clientId, { all: !!a.all })),
    makeTool("audithelm_striking_distance", "Find striking-distance queries",
        "Search Console queries ranking between minPos (8) and maxPos (20) with at least minImpressions (100), sorted by estimated click upside. Use for striking-distance candidates." + LINKED,
        Object.assign({
            minImpressions: z.number().min(0).optional(),
            minPos: z.number().min(0).optional(),
            maxPos: z.number().min(0).optional()
        }, clientIdShape), READ,
        (client, a) => client.strikingDistance(a.clientId, a)),
    makeTool("audithelm_crawl_pages", "List crawled pages",
        "Crawled pages of the client's latest completed check: URL, status, redirect, title, meta description, canonical, and H1." + LINKED,
        clientIdShape, READ, (client, a) => client.crawlPages(a.clientId)),
    makeTool("audithelm_dataforseo", "Read DataForSEO summary",
        "Latest complete DataForSEO snapshot for a client: backlink totals, CrUX field data, Lighthouse lab scores, referring domains, competitors, SERP rows, and Maps rows. Use field data for Core Web Vitals pass or fail." + LINKED,
        clientIdShape, READ, (client, a) => client.dataForSeo(a.clientId)),
    makeTool("audithelm_reports", "List AuditHelm reports",
        "AuditHelm reports for a client, newest first: reportId, period, status, revision, checkId, and release dates." + LINKED,
        clientIdShape, READ, (client, a) => client.reports(a.clientId)),
    makeTool("audithelm_search_console", "Read Search Console windows",
        "Stored Search Console window for a client: totals, top queries and pages, devices, countries, search appearance, and brand split. window takes latest, prior, yoy, or all." + LINKED,
        Object.assign({ window: z.enum(["latest", "prior", "yoy", "all"]).optional() }, clientIdShape), READ,
        (client, a) => client.searchConsole(a.clientId, { window: a.window })),
    makeTool("audithelm_gsc_daily", "Read daily Search Console rows",
        "Daily Search Console rows for a date range: date, clicks, impressions, CTR, and position, oldest first, paged by offset and limit." + LINKED,
        Object.assign({
            start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
            end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
            offset: z.number().int().min(0).optional(),
            limit: z.number().int().min(1).max(5000).optional()
        }, clientIdShape), READ,
        (client, a) => client.gscDaily(a.clientId, a)),
    makeTool("audithelm_index_status", "Read index status",
        "Index status from the newest stored Search Console import: sitemaps and page inspections with verdict, coverage, canonicals, and crawl time. No stored data returns empty lists." + LINKED,
        Object.assign({
            offset: z.number().int().min(0).optional(),
            limit: z.number().int().min(1).max(5000).optional()
        }, clientIdShape), READ,
        (client, a) => client.indexStatus(a.clientId, a)),
    makeTool("audithelm_ai_visibility", "Read AI visibility run",
        "Newest AI visibility run for a client or a given month: engines, mention counts, and per-keyword citation results, paged by offset and limit." + LINKED,
        Object.assign({
            month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
            panelVersion: z.string().optional(),
            offset: z.number().int().min(0).optional(),
            limit: z.number().int().min(1).max(5000).optional()
        }, clientIdShape), READ,
        (client, a) => client.aiVisibility(a.clientId, a)),
    makeTool("audithelm_backlinks", "Read backlinks (paid)",
        "Paid: live backlinks for the client host from DataForSEO (mode live, new, or lost). Bills on a cache miss or refresh:true; cache hits cost 0." + LINKED,
        Object.assign({
            mode: z.enum(["live", "new", "lost"]).optional(),
            limit: z.number().int().min(1).max(1000).optional(),
            refresh: z.boolean().optional()
        }, clientIdShape),
        { readOnlyHint: true, destructiveHint: false, idempotentHint: false, openWorldHint: true },
        (client, a) => client.backlinks(a.clientId, a)),
    makeTool("audithelm_keyword_metrics", "Keyword search volume and difficulty",
        "Paid on a cache miss or refresh: Google Ads search volume and DataForSEO Labs keyword difficulty for 1-1000 keywords. A null volume means no data, never 0." + LINKED,
        Object.assign({
            keywords: z.array(z.string().min(1).max(80)).min(1).max(1000),
            location: z.string().optional(),
            language: z.string().optional(),
            refresh: z.boolean().optional()
        }, clientIdShape),
        { readOnlyHint: true, destructiveHint: false, idempotentHint: false, openWorldHint: true },
        (client, a) => client.keywordMetrics(a.clientId, a)),
    makeTool("audithelm_keyword_ideas", "New keyword ideas with real search volume",
        "Paid on a cache miss or refresh: new keyword ideas with real Google search volume from seeds, site, competitor_ranked, or gap modes. A null volume means no data, never 0." + LINKED,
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
        "Paid: queue a new AuditHelm check for a client. Returns already_running when one is already in progress." + LINKED,
        clientIdShape,
        { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
        (client, a) => client.recheck(a.clientId)),
    makeTool("audithelm_link_checks", "List broken links",
        "Link checks from the latest check. brokenOnly (default true) keeps non-OK or HTTP 400-and-above rows." + LINKED,
        Object.assign({ brokenOnly: z.boolean().optional() }, clientIdShape), READ,
        (client, a) => client.linkChecks(a.clientId, { brokenOnly: a.brokenOnly !== false })),
    makeTool("audithelm_page_facts", "Read page facts",
        "Per-page facts from the latest check: lang, viewport, headings, images, links, hreflang, entity, and mixed content. url filters to one page." + LINKED,
        Object.assign({ url: z.string().optional() }, clientIdShape), READ,
        (client, a) => client.pageFacts(a.clientId, { url: a.url })),
    makeTool("audithelm_requirements", "Read requirement details",
        "Rule details (title, source, method, explanation, remediation hint). reqIds limits to those rules.",
        { reqIds: z.array(z.string()).optional() }, READ,
        (client, a) => client.requirements(a.reqIds)),
    makeTool("audithelm_checklist", "Read the AuditHelm checklist",
        "The client's checklist stored in AuditHelm (not .palsync/growth-checklist.md): status, evidence, notes, and rev, paged by offset and limit with total and truncated. itemId returns one item; a repeating item also needs its period." + LINKED,
        Object.assign({ itemId: z.string().optional(), period: z.string().optional() }, PAGING, clientIdShape), READ,
        (client, a) => client.checklist(a.clientId, a)),
    makeTool("audithelm_set_checklist_item", "Set an AuditHelm checklist item",
        "Standing owner permission: update items during Playbook work as each step finishes; no proposal needed. done needs evidence that proves doneWhen; never set an ownerOnly item to done. N/A needs a reason. rev comes from your last read. On conflict, show the current item and never retry automatically." + LINKED,
        Object.assign({
            itemId: z.string(),
            period: z.string().optional(),
            status: z.enum(CHECKLIST_STATUSES),
            evidence: z.string().optional().describe("Omitted clears the stored evidence: send the current text again when you change only notes."),
            notes: z.string().max(5000).optional().describe("The information the step asks for. Replaces the stored notes; omitted keeps them; an empty text clears them. Never store passwords or keys."),
            rev: z.number().int().min(1)
        }, clientIdShape),
        { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
        (client, a) => client.setChecklistItem(a.clientId, a)),
    makeTool("audithelm_target_keywords", "Read target keywords",
        "Free: the client's keyword topics and target keywords stored in AuditHelm, with id and status, paged by offset and limit with total and truncated. Approved keywords feed the monthly AI check. null means no data." + LINKED,
        Object.assign({ status: z.enum(TARGET_KEYWORD_STATUSES).optional() }, PAGING, clientIdShape), READ,
        (client, a) => client.targetKeywords(a.clientId, a)),
    makeTool("audithelm_add_target_keyword", "Add a target keyword",
        WHEN_ASKED + "Free. Adds one phrase. result is added or exists; an existing phrase keeps its status." + LINKED,
        Object.assign({ phrase: z.string() }, clientIdShape),
        { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
        (client, a) => client.addTargetKeyword(a.clientId, a)),
    makeTool("audithelm_set_target_keyword_status", "Set a target keyword status",
        WHEN_ASKED + "Free. from is the status you read. On conflict, show the current keyword and never retry automatically. Usually takes effect at the next monthly AI check." + LINKED,
        Object.assign({
            id: z.number().int().positive(),
            from: z.enum(TARGET_KEYWORD_STATUSES),
            to: z.enum(TARGET_KEYWORD_STATUSES)
        }, clientIdShape),
        { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
        (client, a) => client.setTargetKeywordStatus(a.clientId, a)),
    makeTool("audithelm_set_keyword_topics", "Replace the keyword topics",
        WHEN_ASKED + "Free. Replaces the full topic list (maximum 5); an empty array clears it. Read the current topics first." + LINKED,
        Object.assign({ topics: z.array(z.string()).max(TOPIC_LIMIT) }, clientIdShape),
        { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true },
        (client, a) => client.setKeywordTopics(a.clientId, a))
];

// options are passed to audithelmConfig (workspaceDir, and keychain/resolvePassword in tests).
function audithelmTools(env = process.env, options = {}) {
    return isConfigured(env, options) ? AUDITHELM_TOOLS : [];
}

module.exports = { AUDITHELM_TOOLS, audithelmTools };
