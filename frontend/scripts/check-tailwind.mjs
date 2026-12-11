import fs from 'node:fs';
import path from 'node:path';

const FRONTEND_ROOT = process.cwd();
const DEFAULT_TARGETS = ['src/layouts', 'src/features'];
// Shrink-only baseline: violations per file that existed when the gate was added (the landing
// marketing sections keep their V1 gradients until Phase 10). A file may stay at or below its count;
// a new file, or a higher count, fails. Run with --update-baseline after removing violations.
const BASELINE_PATH = path.join(FRONTEND_ROOT, 'scripts/check-tailwind.baseline.json');
const EXCLUDED_PREFIXES = [];

const PALETTE_RE =
	/\b(?:bg|text|border|ring|from|to|via)-(?:slate|gray|zinc|neutral|cyan|sky|blue|red|green|emerald|amber|yellow|indigo|violet|purple|pink|rose|orange|teal|lime|stone)-\d+\b/g;
const HEX_IN_CLASS_RE = /#[0-9a-fA-F]{3,8}\b/g;
const SOURCE_EXT = /\.(ts|tsx)$/;

function walkFiles(targetPath, acc = []) {
	if (!fs.existsSync(targetPath)) return acc;
	const relPath = path.relative(FRONTEND_ROOT, targetPath).replaceAll(path.sep, '/');
	if (EXCLUDED_PREFIXES.some((prefix) => relPath === prefix || relPath.startsWith(`${prefix}/`))) {
		return acc;
	}
	const stat = fs.statSync(targetPath);
	if (stat.isFile()) {
		if (SOURCE_EXT.test(targetPath)) acc.push(targetPath);
		return acc;
	}
	for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
		walkFiles(path.join(targetPath, entry.name), acc);
	}
	return acc;
}

const updateBaseline = process.argv.includes('--update-baseline');
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const targets = args.length > 0 ? args : DEFAULT_TARGETS;
const files = targets.flatMap((rel) => walkFiles(path.resolve(FRONTEND_ROOT, rel)));

const violations = [];

for (const file of files) {
	const content = fs.readFileSync(file, 'utf8');
	const lines = content.split('\n');
	lines.forEach((line, index) => {
		const paletteMatches = line.match(PALETTE_RE);
		if (paletteMatches) {
			violations.push({
				file: path.relative(FRONTEND_ROOT, file),
				line: index + 1,
				reason: `Raw palette class: ${paletteMatches.join(', ')}`,
			});
		}
		if (line.includes('className') && HEX_IN_CLASS_RE.test(line)) {
			const hexMatches = line.match(HEX_IN_CLASS_RE);
			violations.push({
				file: path.relative(FRONTEND_ROOT, file),
				line: index + 1,
				reason: `Hex colour in className: ${hexMatches.join(', ')}`,
			});
		}
		HEX_IN_CLASS_RE.lastIndex = 0;
	});
}

const counts = {};
for (const v of violations) {
	const key = v.file.replaceAll(path.sep, '/');
	counts[key] = (counts[key] ?? 0) + 1;
}

if (updateBaseline) {
	const sorted = Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
	fs.writeFileSync(BASELINE_PATH, `${JSON.stringify(sorted, null, '\t')}\n`);
	console.log(`Baseline written: ${Object.keys(sorted).length} file(s), ${violations.length} violation(s).`);
	process.exit(0);
}

const baseline = fs.existsSync(BASELINE_PATH)
	? JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'))
	: {};
const failing = violations.filter((v) => counts[v.file.replaceAll(path.sep, '/')] > (baseline[v.file.replaceAll(path.sep, '/')] ?? 0));
const shrunk = Object.entries(baseline).filter(([file, allowed]) => (counts[file] ?? 0) < allowed);

if (failing.length > 0) {
	console.error(`Tailwind guardrails failed (${failing.length} violation(s) above the baseline):`);
	for (const v of failing) {
		console.error(`  ${v.file}:${v.line} — ${v.reason}`);
	}
	process.exit(1);
}

if (shrunk.length > 0) {
	console.error('Tailwind baseline is out of date: these files now have fewer violations.');
	for (const [file, allowed] of shrunk) {
		console.error(`  ${file}: ${counts[file] ?? 0} (baseline ${allowed})`);
	}
	console.error('Run `npm run check:tailwind -- --update-baseline` and commit the smaller baseline.');
	process.exit(1);
}

const baselined = Object.values(baseline).reduce((sum, n) => sum + n, 0);
console.log(
	`Tailwind guardrails passed (${files.length} file(s) checked; ${baselined} baselined violation(s) left).`,
);
