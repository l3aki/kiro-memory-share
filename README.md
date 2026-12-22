# Kiro Memory Share

Shows how much memory Kiro Crew itself uses, inside the top-bar **System metrics** card. A **Kiro** row appears under the machine `MEM` row, followed by one row per part: sessions, MCP gateway, gateway, gateway helpers and the desktop app.

![The System metrics card with the Kiro rows](assets/screenshots/card.png)

## How to use

1. Install the app from the App Store, then enable it and trust it when asked.
2. Run `kirocrew app startup kiro-memory-share` once in your own terminal to approve its startup module.
3. Reload the dashboard and hover the `CPU / MEM / DSK` readout in the top bar.

## What it does

- Reads `/api/sessions/memory`, the same data as **System > Sessions**, so the numbers match that tab.
- Sends one request when the card opens and keeps the answer for 5 seconds. It never polls.
- Shows memory only. CPU and disk are not covered.

## Executable surface and permissions

- The app is a `ui.startup` module. It runs in every dashboard tab with the dashboard's own privileges, which is why Kiro Crew asks you to approve it from a terminal, for this app only, and again after each update.
- It has no backend, no install or lifecycle scripts, no hooks and no MCP server. It adds no page.
- Its only permission is `=/api/sessions/memory` (exact path). That answer also lists each chat with its title, agent and process id. The app reads only the `totals` part and shows only the total and per-part figures. The whole answer stays in the page's memory for 5 seconds as the cache and is never stored or sent anywhere. See `src/startup.tsx` and `src/types.ts`. It calls no external host and stores nothing.
- It finds the card in the page by its DOM structure. If a Kiro Crew release changes that card, the extra rows may stop showing until the app is updated.

## Build

```bash
npm install --no-audit --no-fund --legacy-peer-deps
npm test
npm run build   # writes ui/dist/startup.mjs, which is committed
```

## License

MIT
