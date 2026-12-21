import {
	Bold,
	Italic,
	CodeXml,
	Sigma,
	CaseSensitive,
	ImageIcon,
	Link,
	type LucideIcon,
} from '@/shared/icons';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/shared/ui/tooltip';
import { localize as t } from '@/lib/language';

type MediaField = 'imageUrl' | 'audioUrl';
interface Props {
	disabled: boolean;
	insert: (prefix: string, suffix: string, sample: string) => void;
	media?: MediaField;
	onMedia: (key: MediaField | undefined) => void;
}

export function StudioFormatBar({ disabled, insert, media, onMedia }: Props) {
	const text = t('text', 'chữ');
	const toggle = (key: MediaField) => onMedia(media === key ? undefined : key);
	const tools: { title: string; icon: LucideIcon; run: () => void; expanded?: boolean }[] = [
		{ title: t('Bold', 'In đậm'), icon: Bold, run: () => insert('**', '**', text) },
		{ title: t('Italic', 'In nghiêng'), icon: Italic, run: () => insert('*', '*', text) },
		{
			title: t('Inline code', 'Mã trong dòng'),
			icon: CodeXml,
			run: () => insert('`', '`', 'code'),
		},
		{
			title: t('LaTeX formula', 'Công thức LaTeX'),
			icon: Sigma,
			run: () => insert('$', '$', 'x^2'),
		},
		{
			title: t('Image URL', 'Đường dẫn ảnh'),
			icon: ImageIcon,
			expanded: media === 'imageUrl',
			run: () => toggle('imageUrl'),
		},
		{
			title: t('Audio link', 'Liên kết âm thanh'),
			icon: Link,
			expanded: media === 'audioUrl',
			run: () => toggle('audioUrl'),
		},
		{
			title: t('Code block', 'Khối mã'),
			icon: CaseSensitive,
			run: () => insert('\n```\n', '\n```\n', 'code'),
		},
	];
	return (
		<div
			className="studio-tools"
			role="group"
			aria-label={t('Question formatting', 'Định dạng câu hỏi')}
		>
			{tools.map(({ icon: Icon, title, run, expanded }) => (
				<Tooltip key={title} delay={250}>
					<TooltipTrigger>
						<button
							type="button"
							disabled={disabled}
							aria-label={title}
							aria-expanded={expanded}
							onClick={run}
						>
							<Icon aria-hidden="true" />
						</button>
					</TooltipTrigger>
					<TooltipContent className="studio-workbench-overlay studio-tip">
						{title}
					</TooltipContent>
				</Tooltip>
			))}
		</div>
	);
}
