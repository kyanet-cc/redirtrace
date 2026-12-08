#!/usr/bin/env node
// redirtrace: follow a URL's redirects one hop at a time and print every status, location and timing.
const MAX = 15;

export function resolveLocation(base, loc) {
  try { return new URL(loc, base).toString(); } catch { return null; }
}

export async function trace(start, { max = MAX, timeout = 10000, method = "GET", fetchImpl = fetch } = {}) {
  const hops = [];
  let url = start;
  const seen = new Set();
  for (let i = 0; i < max; i++) {
    if (seen.has(url)) { hops.push({ url, error: "redirect loop" }); return hops; }
    seen.add(url);
    const t0 = Date.now();
    let res;
    try {
      res = await fetchImpl(url, { method, redirect: "manual", signal: AbortSignal.timeout(timeout), headers: { "user-agent": "redirtrace/0.1 (+https://github.com/kyanet-cc/redirtrace)" } });
    } catch (e) {
      hops.push({ url, error: String(e.cause?.code || e.message || e) });
      return hops;
    }
    const hop = { url, status: res.status, ms: Date.now() - t0 };
    const loc = res.headers.get("location");
    hops.push(hop);
    if (res.status >= 300 && res.status < 400 && loc) {
      const next = resolveLocation(url, loc);
      if (!next) { hop.error = "bad Location header"; return hops; }
      hop.location = next;
      url = next;
    } else return hops;
  }
  hops.push({ url, error: `stopped after ${max} redirects` });
  return hops;
}

export function insecureDowngrade(hops) {
  return hops.some((h, i) => i > 0 && h.url.startsWith("http://") && hops[i - 1].url.startsWith("https://"));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const json = args.includes("--json");
  const head = args.includes("--head");
  const target = args.find((a) => !a.startsWith("--"));
  if (!target) { console.log("usage: redirtrace <url> [--head] [--json]"); process.exit(2); }
  const url = /^https?:\/\//i.test(target) ? target : "https://" + target;
  const hops = await trace(url, { method: head ? "HEAD" : "GET" });
  if (json) console.log(JSON.stringify({ hops, downgrade: insecureDowngrade(hops) }, null, 2));
  else {
    hops.forEach((h, i) => console.log(`${String(i + 1).padStart(2)}. ${h.error ? "ERR " + h.error : h.status}  ${h.url}${h.ms != null ? `  (${h.ms} ms)` : ""}`));
    if (insecureDowngrade(hops)) console.log("\nwarning: the chain drops from https to http");
    const last = hops[hops.length - 1];
    console.log(`\n${hops.length - 1} redirect${hops.length === 2 ? "" : "s"}, final ${last.error ? "error" : last.status}`);
  }
  process.exit(hops[hops.length - 1].error ? 1 : 0);
}
