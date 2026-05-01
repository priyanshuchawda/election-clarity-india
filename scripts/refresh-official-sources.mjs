import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = process.cwd();
const freshnessPath = path.join(root, "apps", "web", "data", "official-source-freshness.json");
const DEFAULT_STALE_AFTER_DAYS = 30;
const FETCH_TIMEOUT_MS = 15_000;
const DAY_MS = 24 * 60 * 60 * 1000;

const officialSourceUrls = {
  "voters-portal": "https://voters.eci.gov.in/",
  "electoral-search": "https://electoralsearch.eci.gov.in/",
  "candidate-affidavit": "https://affidavit.eci.gov.in/",
  "myth-vs-reality": "https://www.eci.gov.in/mythvsreality/",
  "eci-home": "https://www.eci.gov.in/",
  "eci-results": "https://results.eci.gov.in/index.html",
  cvigil: "https://cvigil.eci.gov.in/",
  "ceo-delhi": "https://ceodelhi.gov.in/",
  "ceo-maharashtra": "https://ceoelection.maharashtra.gov.in/",
  "ceo-karnataka": "https://ceo.karnataka.gov.in/",
  "ceo-tamil-nadu": "https://elections.tn.gov.in/",
  "ceo-uttar-pradesh": "https://ceouttarpradesh.nic.in/",
  "ceo-west-bengal": "https://ceowestbengal.wb.gov.in/",
  "ceo-kerala": "https://www.ceo.kerala.gov.in/",
  "ceo-gujarat": "https://ceo.gujarat.gov.in/",
  "ceo-rajasthan": "https://election.rajasthan.gov.in/",
  "maharashtra-sec": "https://mahasec.maharashtra.gov.in/",
};

function toIsoDate(date) {
  return date.toISOString().slice(0, 10);
}

function normalizeResourceRecord(resourceId, value) {
  if (typeof value === "string") {
    return {
      lastCheckedAt: value,
      lastAttemptedAt: value,
      status: "manual",
      checkedUrl: officialSourceUrls[resourceId],
      provenance: "legacy-date-only-registry",
    };
  }

  return {
    ...value,
    checkedUrl: value.checkedUrl ?? officialSourceUrls[resourceId],
  };
}

function checksumContent(content) {
  return `sha256:${crypto.createHash("sha256").update(content).digest("hex")}`;
}

async function fetchWithTimeout(fetchImpl, url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    return await fetchImpl(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "election-clarity-india-source-freshness/1.0",
      },
    });
  } finally {
    clearTimeout(timeout);
  }
}

async function verifyOfficialSource(resourceId, previousRecord, options = {}) {
  const now = options.now ?? new Date();
  const checkedUrl = officialSourceUrls[resourceId] ?? previousRecord.checkedUrl;

  if (!checkedUrl) {
    return {
      ...previousRecord,
      lastAttemptedAt: toIsoDate(now),
      status: "unreachable",
      provenance: "fetch:get",
      error: `No official URL configured for ${resourceId}.`,
    };
  }

  try {
    const response = await fetchWithTimeout(options.fetchImpl ?? fetch, checkedUrl);
    const content = Buffer.from(await response.arrayBuffer());

    if (!response.ok || content.length === 0) {
      return {
        ...previousRecord,
        checkedUrl,
        lastAttemptedAt: toIsoDate(now),
        status: "unreachable",
        statusCode: response.status,
        provenance: "fetch:get",
        error: `Official source returned HTTP ${response.status} with ${content.length} bytes.`,
      };
    }

    return {
      lastCheckedAt: toIsoDate(now),
      lastAttemptedAt: toIsoDate(now),
      status: "verified",
      statusCode: response.status,
      checkedUrl,
      contentChecksum: checksumContent(content),
      contentLength: content.length,
      provenance: "fetch:get",
      error: null,
    };
  } catch (error) {
    return {
      ...previousRecord,
      checkedUrl,
      lastAttemptedAt: toIsoDate(now),
      status: "unreachable",
      provenance: "fetch:get",
      error: error instanceof Error ? error.message : "Unknown fetch failure.",
    };
  }
}

function parseArgs(args) {
  return {
    checkOnly: args.includes("--check"),
    json: args.includes("--json"),
    resourceIds: args.filter((arg) => !arg.startsWith("--")),
  };
}

function validateResourceIds(registry, resourceIds) {
  const selectedIds = resourceIds.length > 0 ? resourceIds : Object.keys(registry.resources);
  const unknownIds = selectedIds.filter(
    (resourceId) => !Object.hasOwn(registry.resources, resourceId),
  );

  if (unknownIds.length > 0) {
    throw new Error(`Unknown official source id(s): ${unknownIds.join(", ")}`);
  }

  return selectedIds;
}

export async function refreshOfficialSourceRegistry(registry, resourceIds, options = {}) {
  const selectedIds = validateResourceIds(registry, resourceIds);
  const resources = { ...registry.resources };

  for (const resourceId of selectedIds) {
    const previousRecord = normalizeResourceRecord(resourceId, resources[resourceId]);
    resources[resourceId] = await verifyOfficialSource(resourceId, previousRecord, options);
  }

  return {
    ...registry,
    defaultLastCheckedAt:
      Object.values(resources)
        .map((value) => (typeof value === "string" ? value : value.lastCheckedAt))
        .sort()
        .reverse()[0] ?? registry.defaultLastCheckedAt,
    staleAfterDays: registry.staleAfterDays ?? DEFAULT_STALE_AFTER_DAYS,
    resources,
  };
}

export function findFreshnessProblems(registry, options = {}) {
  const now = options.now ?? new Date();
  const staleAfterDays = registry.staleAfterDays ?? DEFAULT_STALE_AFTER_DAYS;

  return Object.entries(registry.resources).flatMap(([resourceId, value]) => {
    const record = normalizeResourceRecord(resourceId, value);
    const problems = [];
    const lastCheckedAt = new Date(record.lastCheckedAt);
    const ageMs = now.getTime() - lastCheckedAt.getTime();

    if (record.status !== "verified") {
      problems.push({
        resourceId,
        status: record.status,
        reason: "source_not_verified",
      });
    }

    if (!Number.isFinite(lastCheckedAt.getTime()) || ageMs > staleAfterDays * DAY_MS) {
      problems.push({
        resourceId,
        status: record.status,
        reason: "source_stale",
      });
    }

    return problems;
  });
}

async function readRegistry() {
  return JSON.parse(await fs.readFile(freshnessPath, "utf8"));
}

async function writeRegistry(registry) {
  await fs.writeFile(freshnessPath, `${JSON.stringify(registry, null, 2)}\n`);
}

function summarizeRefresh(registry, selectedIds) {
  return selectedIds
    .map((resourceId) => {
      const record = normalizeResourceRecord(resourceId, registry.resources[resourceId]);
      return `${resourceId}:${record.status}:${record.lastCheckedAt}`;
    })
    .join(", ");
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const registry = await readRegistry();
  const selectedIds = validateResourceIds(registry, args.resourceIds);
  const refreshedRegistry = await refreshOfficialSourceRegistry(registry, selectedIds);
  const problems = findFreshnessProblems(refreshedRegistry);

  if (!args.checkOnly) {
    await writeRegistry(refreshedRegistry);
  }

  if (args.json) {
    console.log(JSON.stringify({ selectedIds, problems, registry: refreshedRegistry }, null, 2));
  } else if (args.checkOnly) {
    console.log(`Checked official source freshness for ${selectedIds.join(", ")}`);
  } else {
    console.log(
      `Verified official source freshness: ${summarizeRefresh(refreshedRegistry, selectedIds)}`,
    );
  }

  if (problems.length > 0) {
    console.error(`Official source freshness problems: ${JSON.stringify(problems, null, 2)}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main();
}
