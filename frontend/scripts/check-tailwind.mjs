import fs from 'node:fs';
import path from 'node:path';

const FRONTEND_ROOT = process.cwd();
const DEFAULT_TARGETS = [
	'src/layouts/app-layout',
	'src/layouts/auth-layout',
	'src/layouts/play-layout',
	'src/layouts/public-layout',
	'src/layouts/pages',
	'src/features/category-management',
	'src/features/account',
	'src/features/discover',
	'src/features/categories/configurations',
	'src/features/categories/containers',
	'src/features/categories/views',
	'src/features/leaderboards',
	'src/features/reviews',
	'src/features/library',
	'src/features/quizzes/configurations',
	'src/features/quizzes/containers',
	'src/features/quizzes/views',
	'src/features/quiz-studio',
	'src/features/quiz-sessions',
];

const PALETTE_RE =
	/\b(?:bg|text|border|ring|from|to|via)-(?:slate|gray|zinc|neutral|cyan|sky|blue|red|green|emerald|amber|yellow|indigo|violet|purple|pink|rose|orange|teal|lime|stone)-\d+\b/g;
const HEX_IN_CLASS_RE = /#[0-9a-fA-F]{3,8}\b/g;
const SOURCE_EXT = /\.(ts|tsx)$/;

function walkFiles(targetPath, acc = []) {
	if (!fs.existsSync(targetPath)) return acc;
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
