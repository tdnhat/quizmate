import { useState } from 'react';
import type { QuizSummaryResponse } from '../models/response/quiz.response';

type CoverQuiz = Pick<QuizSummaryResponse, 'id' | 'thumbnail' | 'subjectName' | 'subjectSlug' | 'primaryTopicName'>;

// Each pencil drawing uses the same 120 × 120 coordinate system.
const drawings = {
	math: <><path d="M15 95 60 17l45 78Z M60 17v78 M15 95l68-39" /><circle cx="60" cy="65" r="24" /></>,
	books: <path d="M60 34Q37 18 12 25v65q25-7 48 8 23-15 48-8V25Q83 18 60 34v64M23 42l23 5m-23 9 23 5m-23 9 16 3m35-26 23-5M74 61l23-5M74 75l16-3" />,
	english: <><path d="M16 20h88v67H62L39 104V87H16Z" /><path d="m31 70 14-34 14 34M36 59h18" /><circle cx="78" cy="59" r="10" /><path d="M88 49v21" /></>,
	physics: <>{[0, 60, 120].map((angle) => <ellipse key={angle} cx="60" cy="60" rx="51" ry="17" transform={`rotate(${angle} 60 60)`} />)}<circle cx="60" cy="60" r="5" fill="currentColor" /></>,
	chemistry: <><path d="M42 16h36M49 16v32l-32 48q-4 8 6 8h74q10 0 6-8L71 48V16M34 72q14-10 26 0t26 0" /><circle cx="50" cy="87" r="3" /><circle cx="70" cy="93" r="2" /></>,
	biology: <path d="M24 92Q3 21 103 16 110 115 24 92Zm-9 13 70-70M40 80l-2-26m3 25 29 1M59 61l1-19m0 19h21" />,
	history: <path d="M9 40 60 13l51 27Zm8 54h86M9 104h102M25 49v35m18-35v35m34-35v35m18-35v35M60 25v3" />,
	geography: <><circle cx="60" cy="60" r="46" /><ellipse cx="60" cy="60" rx="21" ry="46" /><path d="M14 60h92M23 34q37 14 74 0M23 86q37-14 74 0" /></>,
	code: <path d="M12 20h96v80H12ZM12 40h96M23 30h1m10 0h1M43 56 28 70l15 14m34-28 15 14-15 14M65 53 55 87" />,
	general: <path d="M60 10 74 45l36 15-36 14-14 36-15-36-35-14 35-15ZM18 18h16m-8-8v16m61 67h16m-8-8v16" />,
};

const mathDrawings = [
	drawings.math,
	<path key="math-0" d="M17 35h32M33 19v32m38-16h32M20 72l27 27M20 99l27-27m24 7h32m-32 14h32" />,
	<g key="circle"><circle cx="60" cy="60" r="45" /><path d="M60 15v45h45M60 60 29 92" /><path d="M60 15a45 45 0 0 1 45 45H60Z" fill="currentColor" opacity=".25" /></g>,
	<path key="math-2" d="M16 95h90M23 95V64h15v31m14 0V45h15v50m14 0V28h15v67M15 45l45-27m-16-1 16 1-6 15" />,
	<path key="math-3" d="M15 34 60 11l45 23v53l-45 23-45-23ZM15 34l45 23 45-23m-45 23v53" />,
	<path key="math-4" d="M14 93 94 13l13 13-80 80ZM31 77l8 8m10-26 8 8m10-26 8 8m10-26 8 8M16 21h29L16 50ZM77 76h28m-14-14v28" />,
];

const themes: [RegExp, keyof typeof drawings, string, string][] = [
	[/math|toán|toan|algebra|geometry|hình học|phân số/i, 'math', '#3730a3', '#a5b4fc'],
	[/vietnamese|literature|ngữ văn|tiếng việt|tieng-viet/i, 'books', '#9a3412', '#fdba74'],
	[/english|tiếng anh|tieng-anh|grammar/i, 'english', '#6b21a8', '#d8b4fe'],
	[/physics|vật l[íý]|vat-ly/i, 'physics', '#075985', '#67e8f9'],
	[/chemistry|hóa|hoá|hoa-hoc/i, 'chemistry', '#115e59', '#5eead4'],
	[/biology|sinh học|sinh-hoc|science/i, 'biology', '#166534', '#bef264'],
	[/history|lịch sử|lich-su/i, 'history', '#92400e', '#fcd34d'],
	[/geography|địa l[íý]|dia-ly/i, 'geography', '#155e75', '#7dd3fc'],
	[/informatics|computer|tin học|tin-hoc|programming/i, 'code', '#5b21b6', '#c4b5fd'],
];

export function QuizCoverView({ quiz }: { quiz: CoverQuiz }) {
	const [failed, setFailed] = useState<string | null>(null);
	const { thumbnail, id, subjectName, subjectSlug, primaryTopicName } = quiz;
	const theme = themes.find(([pattern]) => pattern.test(primaryTopicName ?? ''))
		?? themes.find(([pattern]) => pattern.test(subjectName + ' ' + subjectSlug));
	const motif = theme?.[1] ?? 'general';
	const ink = theme?.[2] ?? '#164e63';
	const paper = theme?.[3] ?? '#67e8f9';
	const variant = /phân số|fraction/i.test(primaryTopicName ?? '') ? 2 : id % 6;
	const angle = [-12, 8, -6, 13, 0, -9][variant];
	const x = [166, 140, 190, 154, 180, 132][variant];
	return (
		<div aria-hidden="true" className="absolute inset-0 overflow-hidden">
			<svg
				viewBox="0 0 320 180"
				preserveAspectRatio="xMidYMid slice"
				className="size-full motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
				style={{ backgroundColor: ink }}
			>
				<g fill={paper}>
					<circle cx={x + 86} cy="146" r="115" opacity=".22" />
					<circle cx={x - 124} cy="14" r="92" opacity=".14" />
					<path d="M0 162Q74 116 155 150T320 124v56H0Z" opacity=".32" />
				</g>
				<g stroke={paper} fill="none" strokeWidth="3" strokeLinecap="round">
					<path d="m24 91 10-11 10 11 10-11 10 11m197 35h20m-10-10v20M77 49h12m-6-6v12" />
					<circle cx="248" cy="62" r="6" />
					<circle cx="72" cy="123" r="4" />
					<path d="M289 149l14-26 14 26Z" />
				</g>
				<g transform={`translate(${x} 94) rotate(${angle})`}>
					<rect x="-56" y="-49" width="120" height="116" rx="23" fill={ink} opacity=".5" />
					<rect x="-60" y="-58" width="120" height="116" rx="23" fill={paper} transform="rotate(14)" />
					<rect x="-60" y="-58" width="120" height="116" rx="23" fill="#fffdf5" />
					<g transform="translate(-48 -48) scale(.8)" color={ink} stroke="currentColor" fill="none" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
						{motif === 'math' ? mathDrawings[variant] : drawings[motif]}
					</g>
				</g>
			</svg>
			{thumbnail && failed !== thumbnail && (
				<img
					alt=""
					src={thumbnail}
					loading="lazy"
					decoding="async"
					onError={() => setFailed(thumbnail)}
					className="absolute inset-0 size-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
				/>
			)}
		</div>
	);
}
