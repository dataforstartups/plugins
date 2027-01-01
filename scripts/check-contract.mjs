// Fails when the plugin and the live service do not name the same datasets.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CONTRACT_PATH, REPO_ROOT } from "./generate-datasets.mjs";

export const SKILL_PATH = "skills/dataforstartups/SKILL.md";
const LIVE_SKILL_URL = "https://dataforstartups.io/skill.md";
const LIVE_OPENAPI_URL = "https://api.dataforstartups.io/openapi.json";

/** The ids in the "- datasets" list of a SKILL.md. The website and the plugin write it the same way. */
export function skillDatasetIds(markdown) {
  const list = markdown.match(/^- datasets\b.*\n((?: {2,}- .*(?:\n|$))+)/m)?.[1] ?? "";
  return Array.from(list.matchAll(/^ {2}- `([a-z0-9-]+)`:/gm), ([, id]) => id);
}

export const openapiDatasetIds = (spec) =>
  spec?.components?.schemas?.DatasetSummary?.properties?.id?.enum ?? [];

/** One message per difference between two named lists of ids. */
export function compareIds(ours, theirs) {
  for (const { name, ids } of [ours, theirs]) {
    if (ids.length === 0) return [`${name}: found no dataset ids. Did its format change?`];
  }
  const missing = theirs.ids.filter((id) => !ours.ids.includes(id));
  const extra = ours.ids.filter((id) => !theirs.ids.includes(id));
  return [
    ...(missing.length ? [`${ours.name} misses ${missing.join(", ")}, named by ${theirs.name}`] : []),
    ...(extra.length ? [`${ours.name} names ${extra.join(", ")}, unknown to ${theirs.name}`] : []),
  ];
}

async function get(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.text();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const read = (file) => readFileSync(path.join(REPO_ROOT, file), "utf8");
  const [liveSkill, liveSpec] = await Promise.all([get(LIVE_SKILL_URL), get(LIVE_OPENAPI_URL)]);
  const local = [
    { name: CONTRACT_PATH, ids: JSON.parse(read(CONTRACT_PATH)).map(({ id }) => id) },
    { name: SKILL_PATH, ids: skillDatasetIds(read(SKILL_PATH)) },
  ];
  const live = [
    { name: LIVE_SKILL_URL, ids: skillDatasetIds(liveSkill) },
    { name: LIVE_OPENAPI_URL, ids: openapiDatasetIds(JSON.parse(liveSpec)) },
  ];
  const problems = new Set(local.flatMap((ours) => live.flatMap((theirs) => compareIds(ours, theirs))));
  if (problems.size > 0) {
    console.error("The plugin and the live service name different datasets:");
    for (const problem of problems) console.error(`  - ${problem}`);
    console.error("See docs/RELEASE.md, section 2, for how to update the plugin.");
    process.exit(1);
  }
  console.log(`The plugin names the same ${local[0].ids.length} datasets as the live service.`);
}
