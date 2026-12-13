import Markdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
export default function QuestionMarkdown({ text }: { text: string }) {
	return (
		<Markdown
			skipHtml
			disallowedElements={['a', 'img']}
			unwrapDisallowed
			remarkPlugins={[remarkMath]}
			rehypePlugins={[[rehypeKatex, { trust: false, maxSize: 20, maxExpand: 500 }]]}
		>
			{text}
		</Markdown>
	);
}
