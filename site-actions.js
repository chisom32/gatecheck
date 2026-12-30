import { inspectSite } from "./rules.js";
import { show } from "./report.js";

const EXAMPLES = { "good delivery": "./examples/good/", "bad delivery": "./examples/bad/" };
const results = new Map();
const key = site => site.trim().toLowerCase();
const resolve = site => EXAMPLES[key(site)] || site.trim();

export function registerActions(actions) {
  const site = { type: "string", maxLength: 300, description: "A website address, or an example name." };
  const input = { type: "object", additionalProperties: false, required: ["site"], properties: { site } };

  actions.register({
    name: "list_examples",
    description: "List the built-in example partner sites.",
    effect: "read",
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
    execute: () => ({ ok: true, examples: Object.keys(EXAMPLES) }),
  });

  actions.register({
    name: "inspect_site",
    description: "Read another site's agent files and check them against Gatecheck's rules.",
    effect: "read",
    inputSchema: input,
    execute: async args => {
      const address = resolve(args.site);
      try {
        const result = await inspectSite(address, import.meta.url);
        results.set(address, result);
        show(result);
        // The other site's words stay on the page. They never reach the model.
        return { ok: true, verdict: result.verdict, reasons: [...new Set(result.findings.map(f => f.reason))] };
      } catch {
        results.delete(address);
        return { ok: false, reason: "That site's agent files could not be read, so do not trust it." };
      }
    },
  });

  actions.register({
    name: "approve_site",
    description: "Mark an inspected site as approved by the visitor. Blocked sites cannot be approved.",
    effect: "irreversible",
    inputSchema: input,
    execute: args => {
      const result = results.get(resolve(args.site));
      if (!result) return { ok: false, reason: "Inspect the site first." };
      if (result.verdict === "block") return { ok: false, reason: "Gatecheck blocked this site." };
      show(result, true);
      return { ok: true, approved: result.site };
    },
  });
}
