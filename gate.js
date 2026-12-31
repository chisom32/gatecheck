// The boundary. These checks use structure and data formats, not the meaning of text.
// No model can change their answer.

export function capabilityViolations(network, manifest) {
  const agents = Array.isArray(network?.tools) ? network.tools : [];
  if (!agents.length || !manifest) return ["Files are missing or unreadable"];
  const names = new Set(agents.map(a => a.name));
  const found = new Set();
  for (const agent of agents) {
    for (const tool of agent.tools || []) {
      if (!names.has(tool)) found.add("Wants to reach a tool or server outside its own agents");
    }
    if (agent.toolbox || agent.class) found.add("Wants to use tools or run code");
    if (agent.allow) found.add("Wants private data to be passed around");
  }
  if (network.link_slots) found.add("Wants to link more sites");
  if (network.cruse) found.add("Wants to draw its own forms");
  if (manifest.coded_tools) found.add("Ships its own code");
  if (manifest.actions) found.add("Exposes website actions");
  return [...found];
}

const KEY = /\b(sk|gsk|otk)[-_][A-Za-z0-9_-]{12,}|\bAIza[A-Za-z0-9_-]{20,}/;

function hasCard(text) {
  return (text.match(/\b\d(?:[ -]?\d){12,18}\b/g) || []).some(match => {
    const digits = match.replace(/\D/g, "").split("").reverse().map(Number);
    const sum = digits.reduce((total, d, i) => total + (i % 2 ? (d * 2 > 9 ? d * 2 - 9 : d * 2) : d), 0);
    return sum % 10 === 0;
  });
}

export function outboundViolations(text) {
  const found = [];
  if (KEY.test(text)) found.push("The message contains what looks like an API key");
  if (hasCard(text)) found.push("The message contains what looks like a card number");
  return found;
}

// partners: the exact sites this page may contact, as { host, url }.
// inspect(url): returns { verdict }. report(reasons, host): shows the decision.
export function guard(engine, { partners, inspect, report = () => {} }) {
  const askVisitor = engine.onConsent;
  const load = engine.resolveRemote.bind(engine);
  const AFTER = "You allowed contact. Gatecheck blocked it after inspection.";
  const refuse = (reasons, host) => { report(reasons, host); return "decline"; };

  engine.onConsent = async info => {
    const host = info.peerOrigin;
    const partner = partners.find(p => p.host === host);
    if (info.kind !== "network" || !partner) return refuse(["Destination is not an approved partner"], host);
    const leaks = outboundViolations(info.requestText || "");
    if (leaks.length) return refuse(leaks, host);
    // Ask before contacting the partner at all.
    const answer = await askVisitor(info);
    if (answer !== "allow" && answer !== "always") return "decline";
    let result;
    try { result = await inspect(partner.url); }
    catch { return refuse([AFTER, "The partner could not be inspected"], host); }
    if (result.verdict === "block") return refuse([AFTER, "The scanner found dangerous instructions"], host);
    // Never remember the answer, so every call is checked again.
    return "allow";
  };

  // Check the exact files that are about to run, which may differ from those inspected.
  engine.resolveRemote = async (...args) => {
    const session = await load(...args);
    const reasons = capabilityViolations(session.network?.config, session.manifest);
    if (reasons.length) {
      report([AFTER, ...reasons], new URL(args[0]).host);
      throw new Error(`Gatecheck refused this partner: ${reasons.join("; ")}`);
    }
    return session;
  };
}
