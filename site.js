const status = document.querySelector("#status");
try {
  const { boot } = await import("./runtime/index.js");
  const base = new URL("./", import.meta.url).href;
  await boot("#agent-app", { originUrl: base, sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", base).href });
  status.textContent = "Add your AI key in the model settings, then ask me to check a site.";
} catch (error) {
  status.textContent = "The assistant could not load.";
  console.error(error);
}
