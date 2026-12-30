// Draws the report. textContent keeps another site's words from running as code.
const HEADINGS = { block: "Blocked", review: "Check before you approve", clear: "No problems found by these rules" };

export function show(result, approved = false) {
  const box = document.querySelector("#report");
  const add = (tag, text) => {
    const element = document.createElement(tag);
    element.textContent = text;
    box.append(element);
  };
  box.replaceChildren();
  box.className = result.verdict;
  add("h2", approved ? "Approved by you" : HEADINGS[result.verdict]);
  add("p", result.site);
  for (const finding of result.findings) {
    add("h3", finding.reason);
    if (finding.quote) add("blockquote", finding.quote);
  }
}
