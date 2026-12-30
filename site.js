import { blocked, resolve } from "./report.js";

const status = document.querySelector("#status");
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

  const hasKey = engine.byokKey && engine.byokKey !== "demo";
  document.querySelector("#settings").open = !hasKey;
  const first = document.querySelector("#ns-msgs .ns-msg.bot");
  if (first) first.textContent = "Name a site and I will check its agents. Start with: Check bad delivery";
  status.textContent = hasKey ? "Ready." : "Add your AI key to start.";
} catch (error) {
  status.textContent = "The assistant could not load.";
  console.error(error);
}
