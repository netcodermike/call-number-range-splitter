import { readFileSync } from 'node:fs';

type Entry = { prefix: string; label: string };
type Group = { prefix: string; entries: Entry[] };
type Section = { firstLabel: string; lastLabel: string; prefixes: string[]; count: number; overTarget: boolean };

function readEntries(raw: unknown): Entry[] {
  if (!Array.isArray(raw) || raw.length > 100000) throw new Error('Provide an array of at most 100,000 shelf entries.');
  return raw.map((entry, index) => {
    const prefix = entry?.prefix;
    const label = entry?.label;
    if (typeof prefix !== 'string' || !/^[A-Z]{1,4}$/.test(prefix) || typeof label !== 'string' ||
        !label.trim() || /\p{Cc}/u.test(label)) {
      throw new Error(`Entry ${index + 1} must have a 1–4 letter uppercase prefix and a nonempty printable label.`);
    }
    return { prefix, label };
  });
}

function split(entries: Entry[], target: number): Section[] {
  const groups: Group[] = [];
  const known = new Set<string>();
  for (const entry of entries) {
    const last = groups.at(-1);
    if (last?.prefix === entry.prefix) {
      last.entries.push(entry);
    } else {
      if (known.has(entry.prefix)) throw new Error(`Prefix ${entry.prefix} occurs in more than one run. Order the index by prefix first.`);
      groups.push({ prefix: entry.prefix, entries: [entry] });
      known.add(entry.prefix);
    }
  }

  const sections: Section[] = [];
  for (const group of groups) {
    const count = group.entries.length;
    const firstLabel = group.entries[0].label;
    const lastLabel = group.entries[count - 1].label;
    const last = sections.at(-1);
    if (last && last.count + count <= target) {
      last.lastLabel = lastLabel;
      last.prefixes.push(group.prefix);
      last.count += count;
    } else {
      sections.push({ firstLabel, lastLabel, prefixes: [group.prefix], count, overTarget: count > target });
    }
  }
  return sections;
}

try {
  const [file, targetArgument, format, ...extra] = process.argv.slice(2);
  const target = Number(targetArgument);
  if (!file || extra.length || (format !== undefined && format !== '--tsv') ||
      !/^[1-9]\d*$/.test(targetArgument ?? '') || target > 100000) {
    throw new Error('Usage: node app.ts index.json target-size (1–100000) [--tsv]');
  }
  const text = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(file));
  const entries = readEntries(JSON.parse(text));
  const sections = split(entries, target);
  if (format === '--tsv') {
    const header = 'Section\tFirst label\tLast label\tPrefixes\tCount\tOver target';
    const rows = sections.map(({ firstLabel, lastLabel, prefixes, count, overTarget }, index) =>
      [index + 1, firstLabel, lastLabel, prefixes.join(', '), count, overTarget].join('\t'));
    console.log([header, ...rows].join('\n'));
  } else {
    console.log(JSON.stringify({ entryCount: entries.length, target, sections }, null, 2));
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 2;
}
