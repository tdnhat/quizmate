import { Toaster } from 'react-hot-toast';

export function AppToaster() {
	return (
		<Toaster
			position="bottom-right"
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
