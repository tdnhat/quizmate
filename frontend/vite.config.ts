/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, process.cwd(), '');

	return {
		plugins: [
			react(),
			tailwindcss(),
			{
				name: 'signalr-pure-annotations',
				apply: 'build',
				transform(code, id) {
					if (!id.endsWith('/@microsoft/signalr/dist/esm/Utils.js')) return;
					// SignalR 8 annotates declarations, but Rollup only accepts PURE on calls.
					return code.replace(/\/\*#__PURE__\*\/ function /g, 'function ');
				},
			},
		],
		build: {
			outDir: 'dist',
			sourcemap: false,
			rollupOptions: {
				output: {
					manualChunks(id) {
						if (!id.includes('/node_modules/')) return;
						if (/\/(react|react-dom|scheduler|react-router|react-router-dom)\//.test(id)) return 'react';
						if (/\/(@ui-sdk|@floating-ui|lucide-react)\//.test(id)) return 'ui';
						if (/\/(@tanstack|axios|@microsoft\/signalr)\//.test(id)) return 'network';
					},
				},
			},
		},
		esbuild: {
			// Strip console and debugger statements from production bundles only.
			drop: mode === 'production' ? ['console', 'debugger'] : [],
		},
		resolve: {
			alias: {
				'@': path.resolve(__dirname, './src'),
			},
		},
		server: {
			port: 3000,
			open: true,
			allowedHosts: ['localhost', '.ngrok-free.app', env.VITE_API_URL],
			hmr: {
				overlay: false,
			},
		},
		optimizeDeps: {
			include: ['react-hot-toast', 'qrcode.react'],
			force: true,
		},
		test: {
			environment: 'jsdom',
			include: ['src/**/*.test.{ts,tsx}'],
			setupFiles: ['./src/test/setup.ts'],
		},
		base: '/',
	};
});
