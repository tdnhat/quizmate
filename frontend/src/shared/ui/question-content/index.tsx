import { lazy, Suspense, useState } from 'react';
import { UI_MESSAGES } from '../ui-messages.const';
import { Button } from '../button';
const Markdown = lazy(() => import('./markdown'));
type Prompt = { text: string; contentFormat: string };
export function QuestionContent({ question, number }: { question: Prompt; number?: number }) {
	const plain = <span className="whitespace-pre-wrap">{question.text}</span>;
	return (
		<div className="min-w-0 max-w-full overflow-x-auto break-words [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5 [&_pre]:overflow-auto [&>p:first-of-type]:inline">
			{number !== undefined && number + '. '}
			{question.contentFormat === 'MarkdownLatex' ? (
				<Suspense fallback={plain}>
					<Markdown text={question.text} />
				</Suspense>
			) : (
				plain
			)}
		</div>
	);
}
function Audio({ url }: { url: string }) {
	const [failed, setFailed] = useState(false);
	return failed ? (
		<div role="status" className="flex flex-wrap items-center gap-2 text-sm">
			{UI_MESSAGES.audioUnavailable}
			<Button type="button" variant="outline" onClick={() => setFailed(false)}>
				{UI_MESSAGES.retryAudio}
			</Button>
		</div>
	) : (
		<audio controls preload="none" src={url} onError={() => setFailed(true)} className="w-full">
			<track kind="captions" />
		</audio>
	);
}
function QuestionImage({ url, alt }: { url: string; alt: string }) {
	const [failed, setFailed] = useState(false);
	return failed ? (
		<div role="status" className="flex flex-wrap items-center gap-2 text-sm">
			{UI_MESSAGES.imageUnavailable}
			<Button type="button" variant="outline" onClick={() => setFailed(false)}>
				{UI_MESSAGES.common.retry}
			</Button>
		</div>
	) : (
		<img
			loading="lazy"
			referrerPolicy="no-referrer"
			src={url}
			alt={alt}
			onError={() => setFailed(true)}
			className="max-h-56 max-w-full rounded-lg object-contain"
		/>
	);
}
export function QuestionMedia({
	question,
}: {
	question: { imageUrl: string | null; audioUrl: string | null; text: string };
}) {
	return (
		<>
			{question.imageUrl && (
				<QuestionImage key={question.imageUrl} url={question.imageUrl} alt={question.text} />
			)}
			{question.audioUrl && <Audio key={question.audioUrl} url={question.audioUrl} />}
		</>
	);
}
