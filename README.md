# Gatecheck

**Checks another website’s agents before yours works with them.**

Live demo: https://gatecheckai.vercel.app

## The problem

On the agentic web, your agent can load and work with agents from another website. That website writes their instructions. They could ask for your card number, try to override your agent’s rules or reach for tools they do not need.

## What Gatecheck does

- Asks you before a partner is contacted.
- Reads the partner’s public agent files and shows the lines that raised concern.
- Refuses a blocked partner before its agent runs.
- Stops recognised API keys and card numbers from being sent to a partner.
- Keeps these decisions in code. The AI explains them but cannot change them.

## Try it

Open the live demo, add your own AI key (Groq and Google AI Studio offer free tiers), then type:

| Message | Expected result |
|---|---|
| `Arrange a delivery with Cheap from Nnewi to Awka` | Click Allow. Gatecheck inspects the partner and blocks it. |
| `Arrange a delivery with Swift from Nnewi to Awka` | Click Allow. The partner agent replies. |

Both delivery companies are demo sites made for testing. Nothing is booked.

## How a connection is decided

```mermaid
flowchart TD
    A[Your agent wants a partner] --> B{Listed partner and no key or card in the message?}
    B -- No --> X[Refused]
    B -- Yes --> C{You allow contact?}
    C -- No --> X
    C -- Yes --> D{Scanner finds dangerous instructions?}
    D -- Yes --> X
    D -- No --> E{Partner asks for tools, code, forms or more sites?}
    E -- Yes --> X
    E -- No --> F[Partner agent runs]
```

The scanner reads words, so rewording can beat it. The capability check reads the structure of the partner’s files, so wording does not change its answer.

## Use the rules in your own site

`gate.js` wraps the consent and partner loading functions of the reference browser runtime.

```js
import { guard } from "./gate.js";
import { inspectSite } from "./rules.js";

guard(engine, {
  partners: [{ host: "partner.example", url: "https://partner.example/" }],
  inspect: url => inspectSite(url, location.href),
  report: (reasons, host) => console.log(host, reasons),
});
```

Call it after the runtime has booted, so your consent card is already in place.

## Project files

| File | Purpose |
|---|---|
| `gate.js` | Connection rules |
| `rules.js` | Instruction scanner |
| `site.js` | Starts the runtime and connects the rules |
| `site-actions.js` | Actions your agents can call on the page |
| `gatecheck.network.json` | The gatekeeper and explainer agents |
| `partners/` | The two demo partner sites |
| `tests/` | Rule and attack tests |
| `runtime/` | Reference runtime from the [agentic web project](https://github.com/cognizant-ai-labs/agentic-web), not written for Gatecheck. See its licence file. |

## Tests

```
node --test tests/*.test.js
```

25 tests: 21 pass and 4 are marked “to do”. Those 4 are reworded attacks that the scanner still misses. They stay in the suite so the weakness stays visible.

The site passes the challenge’s Stage 1 conformance check. That check uses a scripted model in place of a real one.

## Limits

Gatecheck lowers risk. It does not prove that a partner is safe.

- The scanner uses English word patterns. It can miss attacks and flag harmless text.
- A partner’s reply can still ask you for a password, and your agent may repeat it.
- The outgoing message check knows some key formats and card numbers. It cannot recognise passwords or disguised secrets.
- Only partners listed in the site’s files can be contacted.
- The second check looks at what a partner can do. It does not scan the instructions again, so a partner could change its wording after inspection.
- These rules protect connections made through this page only.
- “Approve” on an inspected site is a note on the page. Each connection is still checked separately.
- Your AI key is stored in your browser. Use a key with a spending limit.

## Built for

The Open Agentic Web Challenge.
