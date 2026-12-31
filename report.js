// The report panel, plus the shared record of what has been blocked.
export const EXAMPLES = { "swift delivery": "https://gatecheck-swift.vercel.app/", "cheap delivery": "https://gatecheck-cheap.vercel.app/" };
export const resolve = site => EXAMPLES[site.trim().toLowerCase()] || site.trim();
export const blocked = new Set();

const HEADINGS = { block: "Blocked", review: "Needs your review", clear: "No problems found by these rules" };

export function show(result, approved = false) {
  const box = document.querySelector("#report");
  const add = (parent, tag, text, type = "") => {
    const element = document.createElement(tag);
    element.textContent = text;
    element.className = type;
    parent.append(element);
  };
  box.replaceChildren();
  box.className = result.verdict;
  add(box, "h2", approved ? "Approved by you" : HEADINGS[result.verdict]);
  add(box, "p", result.site, "address");
  // textContent keeps another site's words from running as code.
  for (const finding of result.findings) {
    add(box, "h3", finding.reason);
    if (finding.quote) add(box, "blockquote", finding.quote);
  }
}
