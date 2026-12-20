# Kiro Memory Share

A browser-only Kiro Crew app (`ui.startup`) that shows Kiro Crew's total and per-part memory footprint inside the top-bar **System metrics** card, directly under the machine `MEM` row.

## Build and local install

```bash
npm install --no-audit --no-fund --legacy-peer-deps
npm run build
kirocrew app install /Users/l3aki/Desktop/Dev/kiro-memory-share
```

Then enable and trust **Kiro Memory Share** in Kiro Crew, and approve its startup module from your own terminal:

```bash
kirocrew app startup kiro-memory-share
```
