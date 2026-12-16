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
				},
				success: {
					iconTheme: {
						primary: 'var(--success)',
						secondary: 'var(--success-subtle)',
					},
				},
			}}
		/>
	);
}
