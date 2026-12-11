import { Toaster } from 'react-hot-toast';

export function AppToaster() {
	return (
		<Toaster
			position="top-center"
			toastOptions={{
				duration: 3500,
				style: {
					background: '#ffffff',
					color: '#1f2937',
				},
				success: {
					iconTheme: {
						primary: '#0891b2',
						secondary: '#e0f7fa',
					},
				},
			}}
		/>
	);
}
