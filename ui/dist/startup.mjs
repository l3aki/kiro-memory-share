import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAppApi } from "@kirocrew/app-sdk";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/domAnchor.ts
var METRICS_CARD_ID = "topbar-metrics-card";
var HOST_ATTR = "data-kiro-memory-share";
/**
* Finds the MEM row inside #topbar-metrics-card.
* MetricsCard always renders [CPU, MEM, DSK] as direct children carrying
* `font-mono tabular-nums`, so index 1 is locale-independent.
*/
function findMemRow(card) {
	const rows = [];
	for (const child of Array.from(card.children)) {
		if (!(child instanceof HTMLElement)) continue;
		if (child.hasAttribute("data-kiro-memory-share")) continue;
		if (child.classList.contains("font-mono") && child.classList.contains("tabular-nums")) rows.push(child);
	}
	return rows.length >= 2 ? rows[1] : null;
}
/**
* Ensures a single portal host exists immediately after the MEM row.
* Idempotent so MutationObserver callbacks do not loop.
*/
function ensureHost(doc) {
	const card = doc.getElementById(METRICS_CARD_ID);
	if (!card) return null;
	const memRow = findMemRow(card);
	const existing = card.querySelector(`[${HOST_ATTR}="1"]`);
	if (!memRow) {
		existing?.remove();
		return null;
	}
	if (existing && memRow.nextElementSibling === existing) return existing;
	const host = existing ?? doc.createElement("div");
	host.setAttribute(HOST_ATTR, "1");
	host.className = "flex flex-col gap-1.5";
	memRow.after(host);
	return host;
}
function removeHost(doc) {
	for (const el of Array.from(doc.querySelectorAll(`[${HOST_ATTR}="1"]`))) el.remove();
}
// src/format.ts
var CATEGORY_LABELS = {
	sessions: "Sessions",
	warm_pool: "Warm pool",
	other_agents: "Other agent runtimes",
	mcp_gateway: "MCP gateway",
	gateway: "Gateway",
	gateway_helpers: "Gateway helpers",
	desktop: "Desktop app"
};
function categoryLabel(id) {
	return CATEGORY_LABELS[id] ?? id;
}
/** Matches Kiro Crew's website/src/utils/metricColor.ts thresholds. */
function metricColor(ratio) {
	if (ratio == null || !Number.isFinite(ratio)) return "text-muted";
	return ratio > .9 ? "text-danger" : ratio > .7 ? "text-warn" : "text-muted";
}
/** Formats MiB as GB with one decimal, matching MetricsCard MEM detail. */
function fmtGb(mb, opts) {
	if (mb == null || !Number.isFinite(mb)) return "—";
	const gb = mb / 1024;
	const formatted = new Intl.NumberFormat(void 0, { maximumFractionDigits: 1 }).format(gb);
	return `${opts?.partial ? ">= " : ""}${formatted} GB`;
}
/** Formats a 0..1 ratio as a whole percent, matching MetricsCard rows. */
function fmtPct(ratio) {
	if (ratio == null || !Number.isFinite(ratio)) return "—";
	return new Intl.NumberFormat(void 0, {
		style: "percent",
		maximumFractionDigits: 0
	}).format(ratio);
}
function totalRatio(breakdown, hostMb) {
	if (breakdown.host_pct != null && Number.isFinite(breakdown.host_pct)) return breakdown.host_pct / 100;
	if (Number.isFinite(breakdown.total_mb) && hostMb != null && Number.isFinite(hostMb) && hostMb > 0) return breakdown.total_mb / hostMb;
	return null;
}
function partRatio(mb, hostMb) {
	if (mb == null || !Number.isFinite(mb) || hostMb == null || !Number.isFinite(hostMb) || hostMb <= 0) return null;
	return mb / hostMb;
}
function kiroTooltip(rssIsUpperBound, partial) {
	const notes = [];
	if (rssIsUpperBound) notes.push("Resident memory upper bound across Kiro Crew processes (same source as System -> Sessions).");
	else notes.push("Memory footprint across Kiro Crew processes (same source as System -> Sessions; may differ slightly from the host MEM probe).");
	if (partial) notes.push("Some parts could not be measured on this host and are omitted from the total.");
	return notes.join(" ");
}
// src/startup.tsx
var CACHE_TTL_MS = 5e3;
var SESSIONS_MEMORY_PATH = "/api/sessions/memory";
function KiroMemoryRows({ payload }) {
	const breakdown = payload.totals?.breakdown;
	if (!breakdown) return null;
	const hostMb = payload.totals?.host_mb ?? null;
	const kiroRatio = totalRatio(breakdown, hostMb);
	const tip = kiroTooltip(payload.totals?.rss_is_upper_bound, breakdown.partial);
	return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs("div", {
		"data-testid": "kiro-memory-total",
		title: tip,
		className: "flex items-baseline justify-between gap-4 text-[11px] font-mono tabular-nums",
		style: { paddingLeft: 8 },
		children: [/* @__PURE__ */ jsx("span", {
			className: "text-muted",
			children: "Kiro"
		}), /* @__PURE__ */ jsxs("span", {
			className: "flex items-baseline gap-1.5",
			children: [/* @__PURE__ */ jsx("span", {
				className: "text-muted text-[10px]",
				children: fmtGb(breakdown.total_mb, { partial: breakdown.partial })
			}), /* @__PURE__ */ jsx("span", {
				className: metricColor(kiroRatio),
				children: fmtPct(kiroRatio)
			})]
		})]
	}), breakdown.categories.map((cat) => {
		const ratio = partRatio(cat.mb, hostMb);
		return /* @__PURE__ */ jsxs("div", {
			"data-testid": `kiro-memory-part-${cat.id}`,
			className: "flex items-baseline justify-between gap-4 text-[11px] font-mono tabular-nums",
			style: { paddingLeft: 16 },
			children: [/* @__PURE__ */ jsx("span", {
				className: "text-muted",
				children: categoryLabel(cat.id)
			}), /* @__PURE__ */ jsxs("span", {
				className: "flex items-baseline gap-1.5",
				children: [/* @__PURE__ */ jsx("span", {
					className: "text-muted text-[10px]",
					children: fmtGb(cat.mb)
				}), /* @__PURE__ */ jsx("span", {
					className: metricColor(ratio),
					children: fmtPct(ratio)
				})]
			})]
		}, cat.id);
	})] });
}
function KiroMemoryShareStartup() {
	const api = useAppApi();
	const apiRef = useRef(api);
	apiRef.current = api;
	const [hostEl, setHostEl] = useState(null);
	const [payload, setPayload] = useState(null);
	const cacheRef = useRef(null);
	useEffect(() => {
		const sync = () => {
			const next = ensureHost(document);
			setHostEl((prev) => prev === next ? prev : next);
		};
		sync();
		const observer = new MutationObserver(sync);
		observer.observe(document.body, {
			childList: true,
			subtree: true
		});
		return () => {
			observer.disconnect();
			removeHost(document);
		};
	}, []);
	useEffect(() => {
		if (!hostEl) return;
		const cached = cacheRef.current;
		if (cached && Date.now() - cached.fetchedAt < 5e3) {
			setPayload(cached.data);
			return;
		}
		const controller = new AbortController();
		let active = true;
		apiRef.current.get(SESSIONS_MEMORY_PATH, { signal: controller.signal }).then((data) => {
			if (!active) return;
			cacheRef.current = {
				data,
				fetchedAt: Date.now()
			};
			setPayload(data);
		}).catch((err) => {
			if (!active || controller.signal.aborted) return;
			setPayload(null);
			console.debug("[kiro-memory-share] failed to read sessions memory:", err);
		});
		return () => {
			active = false;
			controller.abort();
		};
	}, [hostEl]);
	if (!hostEl || !payload?.totals?.breakdown) return null;
	return createPortal(/* @__PURE__ */ jsx(KiroMemoryRows, { payload }), hostEl);
}
export { CACHE_TTL_MS, SESSIONS_MEMORY_PATH, KiroMemoryShareStartup as default };
