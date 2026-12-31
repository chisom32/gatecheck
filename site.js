import { blocked, resolve, show } from "./report.js";
import { guard } from "./gate.js";
import { inspectSite } from "./rules.js";

const status = document.querySelector("#status");

for (const button of document.querySelectorAll(".quick button")) {
  button.disabled = false;
  button.addEventListener("click", async () => {
    const address = resolve(button.dataset.site);
    try {
      const result = await inspectSite(address, import.meta.url);
      if (result.verdict === "block") blocked.add(address);
      else blocked.delete(address);
      show(result);
    } catch {
      blocked.add(address);
      show({ verdict: "block", site: address, findings: [{ reason: "The site’s files could not be read", quote: "" }] });
    }
  });
}
try {
  const { boot } = await import("./runtime/index.js");
  const base = new URL("./", import.meta.url).href;
  const { engine } = await boot("#agent-app", { originUrl: base, sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", base).href });

  // A blocked site never gets a confirm button. It is refused before any dialog opens.
  const review = engine.onActionConfirm;
  engine.onActionConfirm = async items => {
    if (items.some(item => item.action === "approve_site" && blocked.has(resolve(item.arguments.site)))) {
      throw new Error("Gatecheck blocked this site, so it cannot be approved.");
    }
    return review(items);
  };

  const network = await (await fetch(new URL("gatecheck.network.json", base))).json();
  const partners = network.tools[0].tools.filter(t => /^https?:/.test(t)).map(t => {
    const url = new URL("./", t);
    return { host: url.host, url: url.href };
  });
  let last;
  guard(engine, {
    partners,
    inspect: async url => {
      last = await inspectSite(url, base);
      show(last);
      return last;
    },
    report: (reasons, host) => show({
      verdict: "block",
      site: `Connection to ${host} prevented`,
      findings: [...reasons.map(reason => ({ reason, quote: "" })), ...(last && host === new URL(last.site).host ? last.findings : [])],
    }),
  });

  const hasKey = engine.byokKey && engine.byokKey !== "demo";
  document.querySelector("#settings").open = !hasKey;
  const first = document.querySelector("#ns-msgs .ns-msg.bot");
  if (first) first.textContent = "Name a site and I will check its agents. Try: Arrange a delivery with Cheap";
  status.textContent = hasKey ? "Ready." : "Add your AI key to start.";
} catch (error) {
  status.textContent = "The assistant could not load.";
  console.error(error);
}
