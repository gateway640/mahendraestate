import { NextResponse } from "next/server";
import { MAHENDRA_PLOTS } from "@/data/mahendraLayout";
import { PROJECT_INFO } from "@/data/mahendraMeta";
import type { PlotStatus, PlotsApiResponse } from "@/types/plot";

export const dynamic = "force-dynamic";

const DEFAULT_STATUSES: Record<string, PlotStatus> = Object.fromEntries(
  MAHENDRA_PLOTS.map((p) => [p.id, p.status])
);

const VALID_IDS = new Set(MAHENDRA_PLOTS.map((p) => p.id.toUpperCase()));
const CANONICAL_ID: Record<string, string> = Object.fromEntries(
  MAHENDRA_PLOTS.map((p) => [p.id.toUpperCase(), p.id])
);

let cachedPayload: { data: PlotsApiResponse; fetchedAtMs: number } | null = null;
const CACHE_TTL_MS = 15_000;

function parseCsvStatuses(csvText: string): Record<string, PlotStatus> | null {
  const lines = csvText
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return null;

  const parsed: Record<string, PlotStatus> = {};
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map((c) => c.replace(/^"|"$/g, "").trim());
    if (cols.length < 2) continue;
    const rawId = cols[0].toUpperCase();
    if (!VALID_IDS.has(rawId)) continue;
    const rawStatus = cols[1].toLowerCase();
    if (rawStatus.includes("avail") || rawStatus === "open" || rawStatus === "free") {
      parsed[CANONICAL_ID[rawId]] = "available";
    } else if (rawStatus.includes("sold") || rawStatus.includes("book")) {
      parsed[CANONICAL_ID[rawId]] = "sold";
    }
  }
  return Object.keys(parsed).length >= 10 ? parsed : null;
}

function buildPayload(
  statuses: Record<string, PlotStatus>,
  source: PlotsApiResponse["source"]
): PlotsApiResponse {
  let available = 0;
  let sold = 0;
  for (const p of MAHENDRA_PLOTS) {
    const st = statuses[p.id] ?? p.status;
    if (st === "available") available++;
    else sold++;
  }
  return {
    source,
    updatedAt: new Date().toISOString(),
    eastRatePerSqYd: PROJECT_INFO.eastRatePerSqYd,
    westRatePerSqYd: PROJECT_INFO.westRatePerSqYd,
    statuses,
    counts: { total: MAHENDRA_PLOTS.length, available, sold },
  };
}

async function fetchSheetWithRetry(url: string): Promise<string> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(url, {
        cache: "no-store",
        signal: controller.signal,
        headers: { "cache-control": "no-cache" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 350));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr;
}

export async function GET() {
  const sheetUrl = process.env.MAHENDRA_SHEET_CSV_URL?.trim();

  if (cachedPayload && Date.now() - cachedPayload.fetchedAtMs < CACHE_TTL_MS) {
    return NextResponse.json(cachedPayload.data, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  }

  if (sheetUrl) {
    try {
      const csv = await fetchSheetWithRetry(sheetUrl);
      const parsed = parseCsvStatuses(csv);
      if (parsed) {
        const merged: Record<string, PlotStatus> = { ...DEFAULT_STATUSES, ...parsed };
        const data = buildPayload(merged, "live-sheet");
        cachedPayload = { data, fetchedAtMs: Date.now() };
        return NextResponse.json(data, {
          headers: { "Cache-Control": "no-store, max-age=0" },
        });
      }
    } catch {
      // Fall through cleanly to snapshot
    }
  }

  const fallback = buildPayload(DEFAULT_STATUSES, "cached-snapshot");
  cachedPayload = { data: fallback, fetchedAtMs: Date.now() };
  return NextResponse.json(fallback, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
