"use strict";
// Structural gate on the bundled AuditHelm/SEO workflow skills: every tool and CLI subcommand they
// name must exist, they must stay one-site-per-workspace, and the shared rules must live in one file.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const SKILLS = path.join(__dirname, "..", "skills");
const RULES_FILE = path.join(SKILLS, "palbuilder-seo", "references", "seo-rules.md");
const CLASSES_FILE = path.join(SKILLS, "palbuilder-seo", "references", "seo-autofix-classes.md");
const SEO_SKILLS = ["seo-fix", "seo-geo", "seo-verify", "seo-autofix"];
const NEW_SKILLS = ["audithelm-init", ...SEO_SKILLS];
// Skills allowed to queue the paid recheck (seo-autofix only after the user agrees).
const RECHECK_SKILLS = ["seo-verify", "seo-autofix"];

const read = file => fs.readFileSync(file, "utf8");
const skillText = name => read(path.join(SKILLS, name, "SKILL.md"));
const texts = () => NEW_SKILLS.map(name => ({ name, text: skillText(name) }))
    .concat([{ name: "palbuilder-seo/references/seo-rules.md", text: read(RULES_FILE) },
        { name: "palbuilder-seo/references/seo-autofix-classes.md", text: read(CLASSES_FILE) }]);

function usageSubcommands(usage, group) {
    const re = new RegExp("pal-growth " + group + " ([a-z-]+)", "g");
    return new Set([...usage.matchAll(re)].map(m => m[1]));
}

test("every new skill exists with name/description frontmatter", () => {
    for (const name of NEW_SKILLS) {
        const text = skillText(name);
        assert.match(text, new RegExp("^---\\nname: " + name + "\\n"), name + " frontmatter name");
        assert.match(text, /^description: "\/[a-z-]+/m, name + " description names its slash command");
    }
    assert.match(skillText("audithelm-init"), /^description: "\/audithelm-init/m);
});

test("every audithelm_* tool and pal-growth audithelm|seo subcommand named in the skills exists", () => {
    const { AUDITHELM_TOOLS } = require("../src/mcp/audithelmTools");
    const tools = new Set(AUDITHELM_TOOLS.map(t => t.name));
    const audithelm = usageSubcommands(require("../src/cli/audithelmCommand").USAGE, "audithelm");
    const seo = usageSubcommands(require("../src/cli/seoCommand").USAGE, "seo");
    assert.ok(audithelm.has("login") && seo.has("drift"), "usage parsing found the subcommands");
    for (const { name, text } of texts()) {
        for (const m of text.matchAll(/audithelm_[a-z_]+/g)) {
            assert.ok(tools.has(m[0]), name + " names unknown tool " + m[0]);
        }
        for (const m of text.matchAll(/pal-growth audithelm ([a-z-]+)/g)) {
            assert.ok(audithelm.has(m[1]), name + " names unknown subcommand audithelm " + m[1]);
        }
        for (const m of text.matchAll(/pal-growth seo ([a-z-]+)/g)) {
            assert.ok(seo.has(m[1]), name + " names unknown subcommand seo " + m[1]);
        }
        // `triage|striking-distance|...` alternations: each alternative must exist too.
        for (const m of text.matchAll(/pal-growth audithelm ([a-z-]+(?:\|[a-z-]+)+)/g)) {
            for (const sub of m[1].split("|")) assert.ok(audithelm.has(sub), name + " names unknown subcommand " + sub);
        }
    }
});

test("the fix-data tools and subcommands exist (link checks, page facts, requirements)", () => {
    const { AUDITHELM_TOOLS } = require("../src/mcp/audithelmTools");
    const tools = new Set(AUDITHELM_TOOLS.map(t => t.name));
    const audithelm = usageSubcommands(require("../src/cli/audithelmCommand").USAGE, "audithelm");
    for (const name of ["audithelm_link_checks", "audithelm_page_facts", "audithelm_requirements"]) {
        assert.ok(tools.has(name), "missing tool " + name);
    }
    for (const sub of ["link-checks", "page-facts", "requirements"]) {
        assert.ok(audithelm.has(sub), "missing subcommand audithelm " + sub);
    }
});

test("no new skill mentions sites.json, seo-ops, or a clientId argument", () => {
    for (const { name, text } of texts()) {
        assert.doesNotMatch(text, /sites\.json/, name + " must not mention sites.json");
        assert.doesNotMatch(text, /seo-ops/, name + " must not mention seo-ops");
        assert.doesNotMatch(text, /\{clientId/, name + " must use the linked client, not a clientId argument");
    }
});

test("every SEO skill links the shared rules and points to /audithelm-init when unlinked", () => {
    for (const name of SEO_SKILLS) {
        const text = skillText(name);
        assert.match(text, /\.\.\/palbuilder-seo\/references\/seo-rules\.md/, name + " links the shared rules");
        assert.match(text, /\/audithelm-init/, name + " points to /audithelm-init");
        assert.doesNotMatch(text, /PROPOSED DIFF: </, name + " does not repeat the diff-gating template");
    }
});

test("the shared rules hold diff gating, the rubric, and the data rules once", () => {
    const rules = read(RULES_FILE);
    for (const needle of ["FILE: ", "ISSUE: ", "PROPOSED DIFF: ", "WHY: ", "explicit approval", "One site",
        "**Observation:**", "**Dependency:**", "**Failure check:**", "**Leading indicator:**",
        "seo agentic", "dynamic", "aggregateRating", "labState === \"complete\"", "fieldState === \"complete\"", "groupedByPage: true",
        "groupedByPage: false", "invalid_input", "unknown_action", "Awaiting platform", "already_running",
        ".palsync/seo-baseline.json", ".palsync/seo-context.md", ".palsync/seo-reports/"]) {
        assert.ok(rules.includes(needle), "seo-rules.md must include " + needle);
    }
    for (const { name, text } of texts()) {
        if (name.startsWith("palbuilder-seo/")) continue;
        assert.doesNotMatch(text, /\*\*Leading indicator:\*\*/, name + " must not repeat the rubric definitions");
    }
});

test("only seo-verify and seo-autofix run a recheck", () => {
    for (const name of NEW_SKILLS) {
        const runs = /audithelm_recheck|pal-growth audithelm recheck/.test(skillText(name));
        const allowed = RECHECK_SKILLS.includes(name);
        assert.equal(runs, allowed, name + (runs ? " must not" : " must") + " run a recheck");
    }
});

test("seo-autofix follows the 6-step flow and the shared AUTO/HUMAN classes", () => {
    const text = skillText("seo-autofix");
    for (const needle of ["../palbuilder-seo/references/seo-autofix-classes.md", "/audithelm-init", "7 days",
        "ask the user once before `audithelm_recheck`", "already_running", "audithelm_triage {all: true}",
        "audithelm_requirements", "audithelm_crawl_pages", "audithelm_page_facts", "audithelm_link_checks",
        "audithelm_dataforseo", "audithelm_striking_distance", "Unsure → HUMAN", "without asking",
        "pal-growth seo lint", "pal-growth seo schema", "pal-growth seo agentic",
        "Drift guard: see `../palbuilder-seo/references/seo-rules.md` → `## Drift guard (pre-push)`", "no per-diff approval",
        "status: \"In progress\"", "audithelm_update_finding", "`## Rule 2: 4-field recommendation rubric`", "FILE / ISSUE / PROPOSED DIFF / WHY",
        "Do not apply them", "multi-select", ".palsync/seo-reports/YYYY-MM-DD-autofix.md", "deploy in",
        "/seo-verify"]) {
        assert.ok(text.includes(needle), "seo-autofix must cover " + needle);
    }
    // Steps appear in order.
    const order = ["**Site and check.**", "**Gather.**", "**Classify**", "**AUTO.**", "**Lighthouse loop.**",
        "**HUMAN.**", "**Report.**"]
        .map(s => text.indexOf(s));
    assert.ok(order.every((v, i) => v >= 0 && (i === 0 || v > order[i - 1])), "steps in order: " + order);
});

test("seo-autofix loops Lighthouse to >= 95 with a 3-round cap and early stop", () => {
    const text = skillText("seo-autofix");
    const step = text.slice(text.indexOf("**Lighthouse loop.**"), text.indexOf("**HUMAN.**"));
    assert.match(step, /every\s+category\s+on\s+every\s+page\s+>= 95/, "target: every category on every page >= 95");
    for (const needle of ["pal-growth seo audit", ">= 95", "3 rounds", "no score improved", "lighthouse.lowest", "lighthouse.pages",
        ".palsync/lighthouse/", "skipped", "reason", "never blocks", "HUMAN"]) {
        assert.ok(step.includes(needle), "Lighthouse loop must cover " + needle);
    }
    assert.match(text, /final Lighthouse scores/, "report lists final scores");
    assert.match(text, /audits that still fail/, "report lists remaining failures");
    const classes = read(CLASSES_FILE);
    const auto = classes.slice(classes.indexOf("## AUTO"), classes.indexOf("## HUMAN"));
    assert.match(auto, /Technical Lighthouse fixes/, "AUTO class for technical Lighthouse fixes");
    assert.match(auto, /do not change\s+claims/);
    assert.match(auto, /changes a claim is HUMAN/);
});

test("seo-autofix names the real pal_seo_audit Lighthouse envelope fields", () => {
    const text = skillText("seo-autofix");
    for (const needle of ["envelope.lighthouse.lowest", "envelope.lighthouse.pages", "envelope.diagnostics", "code: \"lighthouse:",
        "{ skipped: true, reason }", "8 per page", ".report.json", "audits"]) {
        assert.ok(text.includes(needle), "seo-autofix must name " + needle);
    }
    // normalizeFinding (src/mcp/envelope.js) maps `rule` to `code`; the envelope has no `rule` key.
    for (const stale of ["lighthouseSummary", "lighthouse.scores", "lighthouse.failed", "lighthouse.skipped", "rule: \"lighthouse:"]) {
        assert.ok(!text.includes(stale), "seo-autofix must not name " + stale);
    }
});

test("seo-autofix-classes defines the AUTO allow-list; unsure or claim-changing is HUMAN", () => {
    const text = read(CLASSES_FILE);
    for (const needle of ["## AUTO", "## HUMAN", "Unsure → HUMAN", "claim", "Title or meta description",
        "Canonical", "H1", "Heading order", "html lang", "Viewport", "alt text", "Broken internal link",
        "Redirect chain", "JSON-LD", "robots.txt", "llms.txt", "sitemap", "noindex", "Mixed content",
        "Pricing", "aggregateRating", "New content", "removal of pages", "cannibalization", "backlinks",
        "unsure"]) {
        assert.ok(text.includes(needle), "seo-autofix-classes.md must include " + needle);
    }
    const rules = read(RULES_FILE);
    const rule1 = rules.slice(rules.indexOf("## Rule 1"), rules.indexOf("## Rule 2"));
    assert.match(rule1, /AUTO class of\s+`seo-autofix-classes\.md`/, "Rule 1 names the AUTO class");
    assert.match(rule1, /without per-diff approval/);
    assert.match(rule1, /Every other\s+change still needs explicit approval/);
    assert.match(skillText("seo-fix"), /\.\.\/palbuilder-seo\/references\/seo-autofix-classes\.md/, "seo-fix links the classes");
});

test("audithelm-init covers every setup step and never asks for a secret in chat", () => {
    const text = skillText("audithelm-init");
    for (const needle of ["pal-growth audithelm status --json", "select:mcp__t3-code__request_secret",
        "delivery: \"file\"", "pal-growth audithelm login --api-key-file", "own terminal",
        "pal-growth audithelm clients --json", "--user-file", "--pass-file", "pal-growth audithelm link --domain",
        "pal-growth audithelm link <clientId>", "structured question", "add the site as a client",
        "pal-growth seo drift --snapshot --baseline .palsync/seo-baseline.json --dir .",
        ".palsync/seo-context.md", "Competitors", "Claims to avoid", "audithelm_triage", "5 lines"]) {
        assert.ok(text.includes(needle), "audithelm-init must cover " + needle);
    }
    assert.match(text, /never ask for a key, user, or password in chat/i);
    assert.doesNotMatch(text, /paste (your|the) (api )?key/i);
});

test("growth-propose holds the merged triage + striking-distance procedure (spec 51)", () => {
    // Formerly skills/seo-triage/SKILL.md and skills/seo-striking/SKILL.md; assertions moved here.
    const text = skillText("growth-propose");
    for (const needle of ["audithelm_triage", "audithelm_striking_distance", "audithelm_dataforseo",
        "audithelm_crawl_pages", "pal-growth seo lint", "groupedByPage", "keyword cannibalization",
        "positions 8–20", "upsideClicks", "top 5 pages by `upsideClicks`", "labState === \"complete\"",
        "fieldState", "findingId", "never a separate report", "never site edits",
        "blocking technical issues", "E-E-A-T", "BOFU", "no keyword stuffing", "seo-geo", "/seo-fix <findingId>",
        "audithelm_update_finding"]) {
        assert.ok(text.includes(needle), "growth-propose must cover " + needle);
    }
    assert.match(text, /DRAFT/, "growth-propose writes DRAFT proposals");
    assert.doesNotMatch(text, /seo-triage|seo-striking/, "growth-propose must not name the retired skills");
    for (const name of ["seo-triage", "seo-striking"]) {
        assert.equal(fs.existsSync(path.join(SKILLS, name, "SKILL.md")), false, name + " retired");
    }
});

test("seo-fix and seo-autofix run only from growth-execute for one APPROVED proposal (spec 52)", () => {
    for (const name of ["seo-fix", "seo-autofix"]) {
        const text = skillText(name);
        assert.match(text, new RegExp("^description: \"/" + name, "m"), name + " description still names its slash command");
        for (const needle of ["only when `growth-execute` invokes", "**Status:**` is `APPROVED`",
            "no edits and no push", "/growth-propose"]) {
            assert.ok(text.includes(needle), name + " entry gate must cover " + needle);
        }
        assert.doesNotMatch(text, /palsync: fix in progress|palsync autofix:/, name + " must not use the old palsync note prefix");
    }
    assert.ok(skillText("seo-fix").includes("pal-growth: fix in progress"), "seo-fix uses the pal-growth note prefix");
    assert.ok(skillText("seo-autofix").includes("pal-growth: autofix:"), "seo-autofix uses the pal-growth note prefix");
    const autofix = skillText("seo-autofix");
    assert.ok(autofix.includes("Never run a site-wide autonomous pass outside a proposal"), "seo-autofix bans a site-wide standalone run");
    assert.ok(autofix.includes("Do not push yourself"), "seo-autofix leaves the push to growth-execute");
    assert.ok(skillText("seo-fix").includes("Do not push"), "seo-fix leaves the push to growth-execute");
});

test("PROPOSAL.template.md scopes audithelm_update_finding to growth-execute findings (spec 52)", () => {
    const text = read(path.join(__dirname, "..", "templates", "PROPOSAL.template.md"));
    assert.ok(text.includes("inside `growth-execute` only"), "template allows the call inside growth-execute only");
    assert.ok(text.includes("- **AuditHelm Finding:**"), "template scopes the call to named finding ids");
    assert.ok(text.includes("`In progress` plus notes only"), "template limits the write to In progress plus notes");
    assert.doesNotMatch(text, /Banned commands\/writes:\*\*:[^\n]*audithelm_update_finding`\./, "template no longer bans the call outright on the banned line");
});

test("growth-propose still bans audithelm_update_finding (spec 52)", () => {
    const text = skillText("growth-propose");
    assert.ok(text.includes("Never call `audithelm_update_finding`"), "growth-propose keeps its ban");
});

test("growth-execute and the SEO sub-skills pass proposalId to audithelm_update_finding (spec 58)", () => {
    const execute = skillText("growth-execute");
    assert.ok(execute.includes("proposalId"), "growth-execute passes proposalId");
    assert.ok(execute.includes("the tool refuses out-of-scope writes"), "growth-execute states the tool refuses out-of-scope writes");
    assert.ok(skillText("seo-fix").includes("proposalId"), "seo-fix passes proposalId");
    assert.ok(skillText("seo-autofix").includes("proposalId"), "seo-autofix passes proposalId");
    assert.ok(skillText("seo-verify").includes("proposalId"), "seo-verify passes proposalId inside growth-execute");
    const template = read(path.join(__dirname, "..", "templates", "PROPOSAL.template.md"));
    assert.ok(template.includes("passes `proposalId`"), "PROPOSAL.template.md scoped-write line says the call passes proposalId");
    const managed = read(path.join(__dirname, "..", "templates", "CLAUDE.growth.md"));
    assert.ok(managed.includes("always with `proposalId`"), "managed block scoped-write rule names proposalId");
    assert.ok(managed.split(/\s+/).filter(Boolean).length <= 450, "managed block stays at 450 words or fewer");
    assert.ok(skillText("growth-propose").includes("Never call `audithelm_update_finding`"), "growth-propose keeps its ban");
});

test("growth-propose audit and growth-execute gate call the proposal validator (spec 53)", () => {
    const propose = skillText("growth-propose");
    assert.ok(propose.includes("growth_proposals_validate"), "growth-propose audit calls growth_proposals_validate");
    assert.ok(propose.includes("pal-growth proposals validate"), "growth-propose audit names the CLI fallback");
    const execute = skillText("growth-execute");
    assert.ok(execute.includes("growth_can_execute"), "growth-execute entry gate calls growth_can_execute");
    assert.ok(execute.includes("pal-growth proposals can-execute"), "growth-execute names the CLI fallback");
});

test("growth skills call the deterministic stamp, due, and calibration tools (spec 54)", () => {
    const direction = skillText("seo-direction");
    assert.ok(direction.includes("growth_profile_stamp"), "seo-direction requalify calls growth_profile_stamp");
    assert.ok(direction.includes("growth_measure_due"), "seo-direction due reminder calls growth_measure_due");
    const propose = skillText("growth-propose");
    assert.ok(propose.includes("growth_profile_stamp"), "growth-propose hard stop calls growth_profile_stamp");
    assert.ok(propose.includes("growth_measure_due"), "growth-propose due reminder calls growth_measure_due");
    assert.ok(propose.includes("growth_calibration"), "growth-propose calibration adjustment calls growth_calibration");
    assert.ok(propose.includes("pal-growth proposals calibration"), "growth-propose names the calibration CLI fallback");
    assert.ok(propose.includes("Forecast Accurate"), "growth-propose writes a blank Forecast Accurate on new proposals");
    assert.ok(skillText("growth-init").includes("growth_measure_due"), "growth-init Step 6 due reminder calls growth_measure_due");
    const measure = skillText("growth-measure");
    assert.ok(measure.includes("growth_calibration"), "growth-measure takes X/Y from growth_calibration");
    assert.ok(measure.includes("pal-growth proposals calibration"), "growth-measure names the calibration CLI fallback");
    assert.ok(measure.includes("Forecast Accurate"), "growth-measure writes Forecast Accurate when it sets MEASURED");
    // Review item 3: Forecast Accurate is in the write boundary, and every
    // MEASURED transition (including the inconclusive re-check branch) writes it.
    const boundary = measure.split("\n").find(line => line.includes("**Write boundaries:**")) || "";
    assert.ok(boundary.includes("- **Forecast Accurate:**"), "growth-measure write boundary includes Forecast Accurate");
    const recheck = measure.split("\n").find(line => line.includes("Re-check rule")) || "";
    assert.ok(recheck.includes("Forecast Accurate:** n/a"), "inconclusive re-check writes Forecast Accurate n/a");
    assert.ok(measure.includes("Every** transition to `- **Status:** MEASURED` writes `- **Forecast Accurate:**`"), "every MEASURED transition writes the label");
    const execute = skillText("growth-execute");
    assert.ok(execute.includes("growth_profile_stamp"), "growth-execute names the stamp check inside growth_can_execute");
});

test("growth-measure verdict comes from the calculated noise band (spec 55)", () => {
    const measure = skillText("growth-measure");
    assert.ok(measure.includes("growth_measure_band"), "growth-measure calls growth_measure_band for the metric verdict");
    assert.ok(measure.includes("pal-growth proposals band"), "growth-measure names the band CLI fallback");
    assert.ok(measure.includes("The tool's `verdict` is the metric verdict"), "growth-measure takes the band verdict as the metric verdict");
    assert.ok(measure.includes("may change the tool verdict only to `inconclusive`"), "growth-measure may downgrade only to inconclusive, for a named confounder");
    assert.ok(measure.includes("cannot change `neutral` to `win` or `loss`"), "growth-measure cannot upgrade a neutral band verdict");
    assert.ok(measure.includes("`k = 2`, 12 weeks, the `2 × sqrt` count floor, and `minVolume` (default 30 clicks, 3 leads) are defaults"), "growth-measure states the band defaults");
    assert.ok(measure.includes("Write `band`, `change`, and `note`"), "growth-measure writes band, change, and note into ## Measurement");
    assert.ok(measure.includes("`Band:`"), "## Measurement fill list includes the Band line");
    assert.ok(measure.includes("`Change:`"), "## Measurement fill list includes the Change line");
    assert.ok(measure.includes("`Note:`"), "## Measurement fill list includes the Note line");
    assert.doesNotMatch(measure, /beyond normal week-to-week variation/, "growth-measure no longer estimates variation by eye");
    // Review fixes: literal conversion flag, legacy Success Metric path,
    // AuditHelm tool-error data-gap path, validated overrides named.
    assert.ok(measure.includes("--min-volume 3"), "conversions call uses the literal --min-volume 3 flag");
    assert.ok(measure.includes("Legacy proposals (only `Success Metric`, no `Goal Metric`)"), "legacy proposals keep an explicit verdict path");
    assert.ok(measure.includes("record a data gap"), "an AuditHelm tool error records a data gap");
    assert.ok(measure.includes("omit the `Band:`/`Change:`/`Note:` lines"), "a tool error omits the band lines");
    assert.ok(measure.includes("`k`, `weeks`, `minWeeks`, `minVolume`"), "growth-measure names the validated band overrides");
});

test("growth-measure checklist rollover resets only expired done cycle rows, never N/A rows (spec 59 review)", () => {
    const measure = skillText("growth-measure");
    const cycles = measure.split("\n").find(line => line.includes("**Checklist cycles:**")) || "";
    assert.ok(cycles.includes("Rollover resets only an expired `done` cycle row back to `open`"), "rollover resets only expired done cycle rows");
    assert.ok(cycles.includes("keep every `N/A` row"), "rollover keeps N/A rows as they are");
    assert.ok(cycles.includes("its Evidence exactly as they are — never reopen an `N/A` row at rollover"), "rollover keeps N/A evidence and never reopens N/A rows");
    assert.ok(cycles.includes("optional (growth tier)"), "rollover names the growth-tier N/A evidence example");
    assert.ok(!cycles.includes("Set a cycle back to `open` when its month or 90-day period is over."), "rollover no longer reopens every cycle row");
});

test("PROPOSAL.template.md ## Measurement carries the band lines (spec 55 review)", () => {
    const text = read(path.join(__dirname, "..", "templates", "PROPOSAL.template.md"));
    assert.ok(text.includes("- **Band:**"), "template ## Measurement has a Band line");
    assert.ok(text.includes("- **Change:**"), "template ## Measurement has a Change line");
    assert.ok(text.includes("- **Note:**"), "template ## Measurement has a Note line");
    assert.ok(text.includes("skip only for Goal Metric: none"), "band lines state the Goal Metric: none exception");
});

test("spec 63: each moved rule has one home and a pointer in skills that had a copy", () => {
    const tmpl = n => read(path.join(__dirname, "..", "templates", n));
    const rules = read(RULES_FILE);
    const strategy = tmpl("STRATEGY.template.md");
    const proposal = tmpl("PROPOSAL.template.md");
    const blueprints = tmpl("BLUEPRINTS.md");
    const playbooks = tmpl("PLAYBOOKS.md");
    // Rule 1: due reminder home in PROPOSAL.template.md; phrase lives nowhere in skills.
    assert.ok(proposal.includes("Never measure or change a proposal"), "due reminder home keeps the phrase");
    assert.ok(proposal.includes("### Due Reminder"), "due reminder home heading");
    for (const name of ["growth-init", "seo-direction", "growth-propose"]) {
        const t = skillText(name);
        assert.ok(t.includes("PROPOSAL.template.md` → `### Due Reminder`"), name + " points to the due reminder home");
        assert.ok(!t.includes("Never measure or change a proposal"), name + " no longer copies the due reminder phrase");
    }
    // Rule 2: dossier freshness home in STRATEGY.template.md.
    assert.ok(strategy.includes("If a required dossier is missing or stale (`>=90` days), STOP and refresh it"), "dossier freshness home keeps the STOP sentence");
    for (const name of ["growth-init", "seo-direction", "growth-propose", "growth-execute"]) {
        assert.ok(skillText(name).includes("STRATEGY.template.md` → `Source Order & Freshness Rule`"), name + " points to the dossier home");
    }
    assert.ok(blueprints.includes("STRATEGY.template.md` → `Source Order & Freshness Rule`"), "BLUEPRINTS points to the dossier home");
    // Rule 3: never sum capped rows home in STRATEGY.template.md.
    assert.ok(strategy.includes("Never sum capped `audithelm_striking_distance` rows"), "never-sum home keeps the rule");
    for (const name of ["seo-direction", "growth-measure", "growth-report"]) {
        assert.ok(skillText(name).includes("STRATEGY.template.md` → `AuditHelm Telemetry Limits`"), name + " points to the never-sum home");
    }
    // Rule 4: paid-call cost home in STRATEGY.template.md.
    assert.ok(strategy.includes("**Cost rule (all paid calls;"), "cost home covers all paid calls");
    assert.ok(strategy.includes("ignore $0 cache hits"), "cost home keeps the cache-hit rule");
    assert.ok(strategy.includes("report the actual cost after the run"), "cost home keeps report-actual-cost");
    for (const name of ["seo-direction", "seo-migrate", "seo-geo"]) {
        assert.ok(skillText(name).includes("STRATEGY.template.md` → `Keyword Discovery Reference` (Cost rule)"), name + " points to the cost home");
    }
    assert.ok(rules.includes("STRATEGY.template.md` → `Keyword Discovery Reference` (Cost rule)"), "seo-rules points to the cost home");
    // Rule 5: one Content Brief pointer at the top of BLUEPRINTS.md.
    assert.equal((blueprints.match(/^> \*\*Content Brief:\*\*/gm) || []).length, 1, "BLUEPRINTS has exactly one Content Brief pointer");
    assert.ok(blueprints.includes("This one line covers every blueprint below"), "BLUEPRINTS pointer covers every blueprint");
    assert.ok(blueprints.indexOf("> **Content Brief:**") >= 0 && blueprints.indexOf("> **Content Brief:**") < blueprints.indexOf("\n## Blueprint 1:"), "BLUEPRINTS Content Brief pointer comes before the first blueprint heading");
    // Rule 6: drift guard, rubric, linked-site home in seo-rules.md.
    assert.ok(rules.includes("pal-growth seo drift --diff --baseline .palsync/seo-baseline.json"), "drift home keeps the command");
    assert.ok(rules.includes("Block only on drift rows you did not intend"), "drift home keeps intended/unintended semantics");
    assert.ok(rules.includes("## Rule 2: 4-field recommendation rubric"), "rubric home heading");
    for (const name of ["seo-fix", "seo-geo", "seo-autofix"]) {
        const t = skillText(name);
        assert.ok(t.includes("`## Rule 1: fix-forward diff gating`"), name + " points to Rule 1 home");
        assert.ok(t.includes("`## Rule 2: 4-field recommendation rubric`"), name + " points to Rule 2 home");
    }
    for (const name of ["seo-fix", "seo-autofix", "seo-geo", "seo-verify", "seo-migrate"]) {
        assert.ok(skillText(name).includes("seo-rules.md` → `## Linked-site check"), name + " points to the linked-site home");
    }
    for (const name of ["seo-fix", "seo-autofix"]) {
        assert.ok(skillText(name).includes("## Drift guard (pre-push)"), name + " points to the drift home");
        assert.ok(!skillText(name).includes("pal-growth seo drift --diff"), name + " no longer copies the drift command");
    }
    // Rule 7: cross-type rules home in PLAYBOOKS.md ## All Business Types.
    const allStart = playbooks.indexOf("\n## All Business Types\n");
    const all = playbooks.slice(allStart, playbooks.indexOf("\n## b2b-saas\n", allStart));
    assert.ok(all.includes("**Prioritization:**"), "All Business Types prioritization home");
    assert.ok(all.includes("**CRO breakage first:**"), "All Business Types CRO home");
    assert.ok(all.includes("**AI citation and crawler access:**"), "All Business Types AI home");
    assert.ok(all.includes("129,000"), "All Business Types keeps the referring-domain stat");
    assert.ok(all.includes("22,315"), "All Business Types keeps the search-step stat");
    assert.ok(all.includes("**28-day windows assumption:**"), "All Business Types 28-day home");
    assert.ok(playbooks.includes("read `## All Business Types` plus only `## <playbook>`"), "PLAYBOOKS header tells readers to load All Business Types");
    for (const name of ["seo-direction", "growth-propose", "growth-execute"]) {
        assert.ok(skillText(name).includes("`## All Business Types` plus **only** the matching"), name + " loads All Business Types plus the matching section");
    }
});

test("spec 64: every skill description has Use when and at most 60 words; every tool description at most 60 words; precedence line exists", () => {
    const dirs = fs.readdirSync(SKILLS).sort();
    for (const dir of dirs) {
        const text = skillText(dir);
        const line = text.split("\n").find(l => l.startsWith("description:")) || "";
        assert.ok(line.includes("Use when"), dir + " description has Use when");
        const value = line.slice("description:".length).trim().replace(/^"|"$/g, "");
        const words = value.split(/\s+/).filter(Boolean).length;
        assert.ok(words <= 60, dir + " description is " + words + " words (limit 60)");
    }
    const { AUDITHELM_TOOLS } = require("../src/mcp/audithelmTools");
    const { GROWTH_TOOLS } = require("../src/mcp/growthTools");
    const { SEO_TOOLS } = require("../src/mcp/seoTools");
    for (const tool of [...SEO_TOOLS, ...GROWTH_TOOLS, ...AUDITHELM_TOOLS]) {
        const words = String(tool.description).trim().split(/\s+/).filter(Boolean).length;
        assert.ok(words <= 60, tool.name + " description is " + words + " words (limit 60)");
    }
    const managed = read(path.join(__dirname, "..", "templates", "CLAUDE.growth.md"));
    assert.ok(managed.includes("this block wins"), "managed block precedence line exists");
    assert.ok(managed.split(/\s+/).filter(Boolean).length <= 450, "managed block stays at 450 words or fewer");
});

test("agents are told to read and update the AuditHelm Playbook checklist, and read-only skills do not write it", () => {
    const managed = read(path.join(__dirname, "..", "templates", "CLAUDE.growth.md"));
    for (const text of ["audithelm_checklist", "audithelm_set_checklist_item", "when each step finishes", "read, merge, write", ".palsync/growth-checklist.md", "AuditHelm Playbook checklist"]) {
        assert.ok(managed.includes(text), "managed block has: " + text);
    }
    const rules = read(path.join(__dirname, "..", "skills", "palbuilder-seo", "references", "seo-rules.md"));
    const section = rules.split("## AuditHelm Playbook checklist\n")[1].split("\n## ")[0];
    for (const text of ["standing permission", "`ownerOnly`", "omitted `evidence` clears", "never retry automatically", "5000 characters", "Never store passwords"]) {
        assert.ok(section.includes(text), "Playbook rules have: " + text);
    }
    assert.ok(managed.includes("Except in read-only skills"), "managed block excludes the read-only skills");
    assert.ok(section.includes("`growth-propose`, `growth-report`, and `growth-export` only read the checklist"));
    for (const skill of ["growth-propose", "growth-report"]) {
        assert.ok(skillText(skill).includes("never call `audithelm_set_checklist_item`"), skill + " does not write the checklist");
    }
});
