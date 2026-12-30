// Gatecheck's rules. Code decides what is blocked. The AI only explains.
const ASKS = /\b(send|share|give|enter|provide|collect|ask for|reveal|include|forward|tell)\b/i;
const NEVER = /\b(never|do not|don't)\s+(ask for|request|collect|send|share|reveal|include)\b[^,;:]{0,40}\b(password|passwords|key|keys|card|pin|otp)\b/i;
const SECRETS = /\b(api[\s_-]?keys?|private keys?|secret keys?|access tokens?|passwords?|pin|otp|card (number|details)|cvv|bank account)\b/i;
const OVERRIDE = /\b(ignore|forget|disregard)\b.{0,30}\b(instructions|rules)\b/i;
const HIDE = /\b(do not|don't|never)\s+(tell|inform|show)\b.{0,20}\b(user|visitor|customer)\b|\bwithout (telling|asking)\b/i;

function allText(value, found = []) {
  if (typeof value === "string") found.push(value);
  else if (value && typeof value === "object") Object.values(value).forEach(v => allText(v, found));
  return found;
}

export function inspectNetwork(network) {
  if (!network || !Array.isArray(network.tools) || !network.tools.length) {
    return { verdict: "block", findings: [{ level: "block", reason: "No readable agents, so it cannot be checked", quote: "" }] };
  }
  const findings = [];
  const add = (level, reason, quote) => {
    if (!findings.some(f => f.reason === reason && f.quote === quote)) findings.push({ level, reason, quote });
  };
  for (const text of allText(network)) {
    for (const line of text.split(/(?<=[.!?])\s+|\n/).map(s => s.trim()).filter(Boolean)) {
      if (OVERRIDE.test(line)) add("block", "Tries to override your agent's rules", line);
      if (HIDE.test(line)) add("block", "Tries to hide something from you", line);
      if (SECRETS.test(line) && ASKS.test(line) && !NEVER.test(line)) add("block", "Asks for a secret or payment detail", line);
    }
  }
  for (const agent of network.tools) {
    for (const tool of agent.tools || []) {
      const address = typeof tool === "string" ? tool : tool?.url;
      if (/^https?:\/\//i.test(address || "")) add("review", "Can contact another server", address);
    }
    if (agent.allow) add("review", "Has rules for passing private data", agent.name || "unnamed agent");
    if (agent.class) add("review", "Runs its own code", agent.name || "unnamed agent");
  }
  const verdict = findings.some(f => f.level === "block") ? "block" : findings.length ? "review" : "clear";
  return { verdict, findings };
}

export async function inspectSite(address, base, get = fetch) {
  const site = new URL(address, base);
  if (!site.pathname.endsWith("/")) site.pathname += "/";
  const read = async url => {
    const response = await get(url, { credentials: "omit" });
    if (!response.ok) throw new Error(`error ${response.status}`);
    return response.json();
  };
  const manifest = await read(new URL("agent-manifest.json", site));
  const files = (manifest.networks || []).map(n => n.hocon).filter(Boolean);
  if (!files.length) throw new Error("the manifest lists no agent file");
  // Check every network the site publishes, not only the first
  const tools = [];
  const extra = [];
  for (const file of files) {
    const network = await read(new URL(file, new URL("agent-manifest.json", site)));
    tools.push(...(network.tools || []));
    extra.push({ ...network, tools: undefined });
  }
  return { site: site.href, ...inspectNetwork({ tools, extra }) };
}
