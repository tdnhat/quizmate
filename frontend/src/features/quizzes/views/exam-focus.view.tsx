import { useEffect, useState, type ReactNode } from 'react';
import { localize } from '@/lib/language';

export function ExamFocus({ enabled, children }: { enabled: boolean; children: ReactNode }) {
	const [active, setActive] = useState(false);
	const [warning, setWarning] = useState(false);
	const [failed, setFailed] = useState(false);
	useEffect(() => {
		if (!enabled) return;
		const check = () => {
			if (document.hidden || !document.fullscreenElement) setWarning(true);
		};
		document.addEventListener('visibilitychange', check);
		document.addEventListener('fullscreenchange', check);
		return () => {
			document.removeEventListener('visibilitychange', check);
			document.removeEventListener('fullscreenchange', check);
			if (document.fullscreenElement === document.documentElement)
				void document.exitFullscreen().catch(() => {});
		};
	}, [enabled]);
	if (!enabled) return children;
	const enter = async () => {
		try {
			if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
			setActive(true);
			setWarning(false);
			setFailed(false);
		} catch {
			setFailed(true);
		}
	};
	return (
		<>
			{(!active || warning) && (
				<section role="alert" className="page-reading space-y-4">
					<p>
						{warning
							? localize('You left the exam window.', 'Bạn vừa rời cửa sổ thi.')
							: localize(
									'Use full screen and stay on this tab.',
									'Hãy làm bài toàn màn hình và không chuyển tab.',
								)}
					</p>
					{failed && (
						<p>
							{localize(
								'Allow full screen in a supported browser.',
								'Hãy cho phép toàn màn hình trên trình duyệt hỗ trợ.',
							)}
						</p>
					)}
					<button type="button" className="rounded border px-4 py-2" onClick={enter}>
						{localize('Enter full screen', 'Vào toàn màn hình')}
					</button>
				</section>
			)}
			{active && <div hidden={warning}>{children}</div>}
		</>
	);
}
