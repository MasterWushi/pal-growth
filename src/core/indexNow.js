"use strict";
// IndexNow submit after an approved production publish (spec 46).
// Protocol source, checked 2026-12-09: https://www.indexnow.org/documentation
// - POST JSON to https://api.indexnow.org/indexnow, "Content-Type: application/json; charset=utf-8"
// - body { host, key, keyLocation, urlList }, at most 10,000 URLs per post, all on one host
// - 200 OK, 202 Accepted, 400 Bad request, 403 Forbidden, 422 Unprocessable Entity, 429 Too Many Requests
// A submit is an external write: the owner approves each run. Never submit a test-instance host.
const fs = require("fs");
const path = require("path");

const ENDPOINT = "https://api.indexnow.org/indexnow";
const MAX_URLS = 10000;
const CONFIG = path.join(".palsync", "indexnow.json");
// PalBuilder test instances are served from cloudpiston.com hosts (for example webpals.cloudpiston.com).
const TEST_HOST = /(^|\.)cloudpiston\.com$/i;

const MESSAGES = {
    200: "OK: the engines accepted the URLs.",
    202: "Accepted: the engines received the URLs; key validation is pending.",
    400: "Bad request: the request format is not valid.",
    403: "Forbidden: the key is not valid (key file not found, or the file does not contain the key).",
    422: "Unprocessable: a URL does not belong to the host, or the key does not match the protocol schema.",
    429: "Too many requests: the engines see possible spam. Do not resubmit now."
};

function isTestHost(host) { return TEST_HOST.test(String(host || "")); }

function hostOf(u) { try { return new URL(u).hostname.toLowerCase(); } catch { return null; } }

// Return an error message, or null when the request is valid.
function validate({ host, key, keyLocation, urls }) {
    host = String(host || "").toLowerCase();
    if (!host) return "No host.";
    if (isTestHost(host)) return "Refused: " + host + " is a test-instance host. Submit only the production host.";
    if (!/^[A-Za-z0-9-]{8,128}$/.test(String(key || ""))) return "The key must be 8-128 characters (a-z, A-Z, 0-9, -).";
    if (hostOf(keyLocation) !== host) return "Refused: keyLocation is not on " + host + ".";
    if (!Array.isArray(urls) || urls.length === 0) return "No URLs to submit.";
    if (urls.length > MAX_URLS) return "Refused: " + urls.length + " URLs; the limit is " + MAX_URLS + " per post.";
    const bad = urls.filter(u => hostOf(u) !== host);
    if (bad.length) return "Refused: " + bad.length + " URL(s) not on " + host + " (first: " + bad[0] + ").";
    return null;
}

function body({ host, key, keyLocation, urls }) {
    return { host: String(host).toLowerCase(), key, keyLocation, urlList: urls };
}

async function submit({ host, key, keyLocation, urls, fetcher = globalThis.fetch }) {
    const refused = validate({ host, key, keyLocation, urls });
    if (refused) return { ok: false, status: null, message: refused };
    let res;
    try {
        res = await fetcher(ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json; charset=utf-8" },
            body: JSON.stringify(body({ host, key, keyLocation, urls }))
        });
    } catch (e) {
        return { ok: false, status: null, message: "Network error: " + e.message };
    }
    const message = MESSAGES[res.status] || "Unexpected status " + res.status + ".";
    return { ok: res.status === 200 || res.status === 202, status: res.status, message, count: urls.length };
}

function readConfig(dir) {
    const file = path.join(dir, CONFIG);
    if (!fs.existsSync(file)) throw new Error("Missing " + CONFIG + " ({ key, keyLocation, createdAt }).");
    const cfg = JSON.parse(fs.readFileSync(file, "utf8"));
    if (!cfg.key || !cfg.keyLocation) throw new Error(CONFIG + " needs key and keyLocation.");
    return cfg;
}

// Accept a file of URLs (one per line) or a comma/space separated list.
function parseUrls(arg, dir) {
    const f = path.resolve(dir, String(arg || ""));
    const text = arg && fs.existsSync(f) && fs.statSync(f).isFile() ? fs.readFileSync(f, "utf8") : String(arg || "");
    return [...new Set(text.split(/[\s,]+/).map(s => s.trim()).filter(Boolean))];
}

// CLI flow: read the key file, check the key route on production (one GET), then submit.
async function run(dir, { urls: urlArg, dryRun = false, fetcher = globalThis.fetch } = {}) {
    const cfg = readConfig(dir);
    const host = hostOf(cfg.keyLocation);
    const urls = parseUrls(urlArg, dir);
    const req = { host, key: cfg.key, keyLocation: cfg.keyLocation, urls };
    const refused = validate(req);
    if (refused) return { ok: false, status: null, message: refused };
    let check;
    try {
        check = await fetcher(cfg.keyLocation, { method: "GET", redirect: "manual", credentials: "omit" });
    } catch (e) {
        return { ok: false, status: null, message: "Refused: key file not reachable at " + cfg.keyLocation + " (" + e.message + ")." };
    }
    const text = check.status === 200 ? String(await check.text()).trim() : "";
    if (check.status !== 200 || text !== cfg.key) {
        return { ok: false, status: null, message: "Refused: " + cfg.keyLocation + " does not serve the key (HTTP " + check.status + "). Add the key route first." };
    }
    if (dryRun) return { ok: true, status: null, dryRun: true, message: "Dry run: would submit " + urls.length + " URL(s) to " + ENDPOINT + ".", body: body(req) };
    return submit({ ...req, fetcher });
}

module.exports = { ENDPOINT, MAX_URLS, MESSAGES, isTestHost, validate, body, submit, readConfig, parseUrls, run };
