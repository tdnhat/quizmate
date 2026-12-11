import fs from 'node:fs';
import path from 'node:path';

const FRONTEND_ROOT = process.cwd();
const DEFAULT_TARGETS = ['src/layouts', 'src/features'];
// Landing marketing sections retain V1 gradients until Phase 10 (Astryx replacement).
const EXCLUDED_PREFIXES = ['src/features/landing/components'];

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

const args = process.argv.slice(2);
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

if (violations.length > 0) {
	console.error(`Tailwind guardrails failed (${violations.length} violation(s)):`);
	for (const v of violations) {
		console.error(`  ${v.file}:${v.line} — ${v.reason}`);
	}
	process.exit(1);
}

console.log(`Tailwind guardrails passed (${files.length} file(s) checked).`);
