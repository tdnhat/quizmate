import { QuestionContent } from '@/shared/ui/question-content';

type Prompt = { text: string; contentFormat: string };

// Leave arbitrary Markdown (including nested fences and math) to the student renderer.
const scriptBlock =
	/^([^`]*?)^```(typescript|ts|js|javascript)\r?\n([^`]*?)\r?\n```[ \t]*(?:\r?\n([^`]*))?$/im;
const tokens =
	/(\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:type|let|const|var|interface|class|return|function|export|import|extends|async|await|new|number|string|boolean|void|unknown|any|never)\b|\b[A-Z]\w*\b|\b\d+\b)/g;

function tokenColor(text: string) {
	if (/^['"]/.test(text)) return 'var(--success-on-subtle)';
	if (text.startsWith('//')) return 'var(--studio-ink-muted)';
	if (/^(number|string|boolean|void|unknown|any|never)$/.test(text)) return 'var(--brand-strong)';
	return /^[A-Z0-9]/.test(text) ? 'var(--warning-on-subtle)' : 'var(--danger-default)';
}

export function StudioContent({ question }: { question: Prompt }) {
	const match = question.contentFormat === 'MarkdownLatex' && question.text.match(scriptBlock);
	if (!match || match[0] !== question.text) return <QuestionContent question={question} />;
	const [, before, language, code, after] = match;
	return (
		<div className="min-w-0">
			{before && <QuestionContent question={{ ...question, text: before }} />}
			<pre className="overflow-x-auto">
				<code className={'language-' + language.toLowerCase()}>
					{code.split(tokens).map((part, i) =>
						i % 2 ? (
							<span key={i} style={{ color: tokenColor(part) }}>
								{part}
							</span>
						) : (
							part
						),
					)}
				</code>
			</pre>
			{after && (
				<div className="text-[13px] font-normal">
					<QuestionContent question={{ ...question, text: after }} />
				</div>
			)}
		</div>
	);
}
