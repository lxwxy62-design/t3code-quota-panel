# T3 Quota Panel — Cross-Plugin Bridge API (`v1.1.0`)

A minimal, **read-only, sanitized** browser-side event bridge allows companion T3X extensions (such as `t3code-prism`) to react to carrier headroom without coupling to internal DOM or exposing credentials, emails, route tokens, or relay URLs.

## 1. Read Current Snapshot

```js
const pulse = window.__t3xCarrierPulse;
```

Shape:

```ts
interface CarrierPulse {
  updatedAt: number; // Unix timestamp in ms
  carriers: Record<string, { remPct: number; label: string }>;
  bestAlternative: { id: string; label: string; remPct: number } | null;
}
```

Example:

```json
{
  "updatedAt": 1798621050000,
  "carriers": {
    "codex": { "remPct": 98, "label": "Codex" },
    "antigravity": { "remPct": 74, "label": "Antigravity" }
  },
  "bestAlternative": { "id": "codex", "label": "Codex", "remPct": 98 }
}
```

## 2. Subscribe to Updates

```js
function onPulse(ev) {
  const pulse = ev.detail; // CarrierPulse
  // Update companion indicator or suggestion chip
}
window.addEventListener("t3x:carrier-pulse", onPulse);
// Remember to clean up:
// window.removeEventListener("t3x:carrier-pulse", onPulse);
```

## 3. Focus the Quota Card

```js
window.dispatchEvent(new CustomEvent("t3x:focus-carrier-panel"));
```

Scrolls the mounted quota card into view and shows a brief (`~1.1s`) sky-blue highlight ring.

## Privacy & Stability Invariants

- Never includes emails, account IDs, API keys, env-var values, route tokens, or upstream URLs.
- Excludes Antigravity `Claude / GPT` auxiliary pool windows (`3p-*`) and credit balance pools from `remPct` and `bestAlternative`, so primary carrier headroom is never skewed.
- `window.__t3xCarrierPulse` may be `undefined` if `t3-quota-panel` is not installed; consumers should always guard gracefully.
