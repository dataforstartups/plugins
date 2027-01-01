// Writes skills/dataforstartups/references/datasets.md from contract/datasets.json.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const CONTRACT_PATH = "contract/datasets.json";
export const REFERENCE_PATH = "skills/dataforstartups/references/datasets.md";

// contract/datasets.json does not say which family a dataset belongs to.
const FAMILIES = {
  directory: {
    title: "Directories",
    datasets: [
      "startup-directories",
      "mcp-directories",
      "design-directories",
      "mac-app-directories",
    ],
  },
  perk: { title: "Credits and perks", datasets: ["startup-credits", "oss-perks"] },
  x_launch: { title: "X launches", datasets: ["x-launches"] },
  ambassador: { title: "Ambassador programs", datasets: ["ambassador-programs"] },
  post: { title: "Founder posts", datasets: ["founder-posts"] },
  ugc: { title: "UGC posts", datasets: ["ugc-posts"] },
  angel: { title: "Angel investors", datasets: ["angel-investors"] },
};

const TYPE_NAMES = {
  enum: "one value",
  date: "date, `YYYY-MM-DD`",
};

const code = (values) => values.map((value) => `\`${value}\``).join(", ");
const cell = (text) => text.replaceAll("|", "\\|").replace(/\s*\n\s*/g, " ");
const row = (...cells) => `| ${cells.map(cell).join(" | ")} |`;
const typeName = (type) => TYPE_NAMES[type] ?? type.replace(" | ", " or ");

function renderFamily(family, { title, datasets: ids }, byId) {
  const datasets = ids.map((id) => {
    const dataset = byId.get(id);
    if (!dataset) throw new Error(`Dataset "${id}" of family "${family}" is not in the contract.`);
    return dataset;
  });
  const [first, ...others] = datasets;

  // One table stands for the whole family, so only the values of a filter may differ.
  const filterNames = new Set(first.filters.map(({ name }) => name));
  const shape = ({ access, fields, filters, sorts }) => ({
    access,
    fields: fields.map(({ values, ...field }) =>
      filterNames.has(field.name) ? field : { ...field, values },
    ),
    filters: filters.map(({ name, type }) => ({ name, type })),
    sorts,
  });
  for (const other of others) {
    if (!isDeepStrictEqual(shape(other), shape(first))) {
      throw new Error(`"${other.id}" and "${first.id}" are both "${family}" but differ.`);
    }
  }

  const perDataset = [];
  const allowedValues = ({ name, values }, index) => {
    if (!values) return "";
    const differs = others.some(
      (other) => !isDeepStrictEqual(other.filters[index].values, values),
    );
    if (!differs) return code(values);
    perDataset.push(
      "",
      `\`${name}\` values per dataset:`,
      "",
      ...datasets.map(({ id, filters }) => `- \`${id}\`: ${code(filters[index].values)}`),
    );
    return "see below";
  };
  const filterRows = first.filters.map((filter, index) =>
    row(`\`${filter.name}\``, typeName(filter.type), allowedValues(filter, index)),
  );

  return [
    `## ${title} (\`${family}\`)`,
    "",
    `- Datasets: ${code(ids)}`,
    `- Access: \`${first.access}\``,
    `- Sorts: ${code(first.sorts)}. The first one is the default.`,
    "",
    "### Filters",
    "",
    "| Filter | Type | Allowed values |",
    "| --- | --- | --- |",
    ...filterRows,
    ...perDataset,
    "",
    "### Fields",
    "",
    "| Field | Type | Meaning |",
    "| --- | --- | --- |",
    ...first.fields.map(({ name, type, values, description }) =>
      row(
        `\`${name}\``,
        typeName(type),
        values && !filterNames.has(name)
          ? `${description} Values: ${code(values)}.`
          : description,
      ),
    ),
    "",
  ];
}

export function renderReference(contract) {
  const byId = new Map(contract.map((dataset) => [dataset.id, dataset]));
  const known = new Set(Object.values(FAMILIES).flatMap(({ datasets }) => datasets));
  for (const id of byId.keys()) {
    if (!known.has(id)) {
      throw new Error(`Dataset "${id}" has no family. Add it to FAMILIES in scripts/generate-datasets.mjs.`);
    }
  }

  return [
    "<!-- Generated from contract/datasets.json by scripts/generate-datasets.mjs. Do not edit. -->",
    "",
    "# DataForStartups dataset reference",
    "",
    "Every field, filter, allowed value and sort. If a call returns `invalid_filter`, trust `describe_dataset` over this file.",
    "",
    "- All filters in a call must match. Each filter takes one value.",
    "- `min_*` and `from_date` include the value you give. `verified_after` does not: it means later than that day.",
    "- A filter of type `string` matches the whole value, not a part of it. In a comma-separated field it matches one whole item. Copy the spelling from a row you already have.",
    "- `null` means there is no value or it is not known. Never read it as zero, free or any.",
    "- `paid` datasets give the Free plan 25 rows.",
    "",
    ...Object.entries(FAMILIES).flatMap(([family, group]) => renderFamily(family, group, byId)),
  ].join("\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const contract = JSON.parse(readFileSync(path.join(REPO_ROOT, CONTRACT_PATH), "utf8"));
  writeFileSync(path.join(REPO_ROOT, REFERENCE_PATH), renderReference(contract));
  console.log(`Wrote ${REFERENCE_PATH} (${contract.length} datasets).`);
}
