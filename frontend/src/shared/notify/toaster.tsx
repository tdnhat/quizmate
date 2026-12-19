import { StudyMark } from '../icons/study-mark';
import { Toaster } from 'react-hot-toast';
import { useIsMobile } from '../hooks/use-media-query';

export function AppToaster() {
	const mobile = useIsMobile();
	return (
		<Toaster
			position="bottom-right"
			containerStyle={{ bottom: mobile ? 'calc(4.75rem + env(safe-area-inset-bottom))' : 16 }}
			toastOptions={{
				duration: 3500,
				style: {
					background: 'var(--surface)',
					color: 'var(--text-primary)',
					border: '1px solid var(--border-default)',
					borderRadius: 'var(--radius-control)',
					boxShadow: 'var(--elevation-overlay)',
				},
				success: {
					icon: <StudyMark kind="correct" />,
					style: { background: 'var(--success-subtle)', color: 'var(--success-on-subtle)' },
				},
				error: {
					icon: <StudyMark kind="wrong" className="size-5 shrink-0 text-feedback-critical" />,
				},
			}}
		/>
	);
}
