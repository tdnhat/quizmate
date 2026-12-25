/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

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
						if (!id.includes('node_modules')) return;
						if (/[\\/](react|react-dom|react-router|react-router-dom)[\\/]/.test(id)) {
							return 'react-vendor';
						}
						if (/[\\/](@tanstack|axios|zod|react-hook-form|@hookform)[\\/]/.test(id)) {
							return 'data-vendor';
						}
						if (id.includes('@microsoft/signalr')) {
							return 'signalr';
						}
						if (/[\\/](lucide-react|@radix-ui)[\\/]/.test(id)) {
							return 'ui-vendor';
						}
					},
				},
			},
		},
		esbuild: {
			drop: mode === 'production' ? ['console', 'debugger'] : [],
		},
		resolve: {
			alias: {
				'@': path.resolve(__dirname, './src'),
			},
		},
		server: {
			port: 3000,
			open: false,
			allowedHosts: ['localhost', ...(env.VITE_API_URL ? [env.VITE_API_URL] : [])],
			hmr: {
				overlay: false,
			},
		},
		optimizeDeps: {
			include: ['react-hot-toast'],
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
