import test from "node:test";
import assert from "node:assert/strict";
import { compareIds, openapiDatasetIds, skillDatasetIds } from "./check-contract.mjs";

test("reads only the dataset list of a skill, not other ids in backticks", () => {
  const skill = [
    "- server name: `dataforstartups`",
    "- datasets (all in preview):",
    "  - `x-launches`: posts, see `founder-posts`",
    "  - `oss-perks`: perks",
    "",
    "Kinds per dataset:",
    "",
    "  - `not-a-dataset`: `form`",
    "",
  ].join("\n");
  assert.deepEqual(skillDatasetIds(skill), ["x-launches", "oss-perks"]);
});

test("names what is missing and what is extra, and ignores the order", () => {
  const live = { name: "live", ids: ["a", "b", "c"] };
  assert.deepEqual(compareIds({ name: "plugin", ids: ["c", "a", "b"] }, live), []);
  assert.deepEqual(compareIds({ name: "plugin", ids: ["a", "b", "old"] }, live), [
    "plugin misses c, named by live",
    "plugin names old, unknown to live",
  ]);
});

test("fails when a source no longer has a list of datasets", () => {
  const plugin = { name: "plugin", ids: ["a"] };
  for (const ids of [skillDatasetIds("# A new layout\n"), openapiDatasetIds({ components: {} })]) {
    assert.deepEqual(compareIds(plugin, { name: "live", ids }), [
      "live: found no dataset ids. Did its format change?",
    ]);
  }
});
