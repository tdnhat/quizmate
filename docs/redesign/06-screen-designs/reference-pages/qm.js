/* Reference-page helpers: icon sprite, theme toggle, toast. Not product code. */
(() => {
	const theme = localStorage.getItem('qm-ref-theme');
	if (theme) document.documentElement.dataset.theme = theme;

	// lucide-style 24px stroke icons; one icon per meaning (see 05-design-system/iconography.md).
	const P = {
		'house': '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
		'library-big': '<rect x="3" y="3" width="8" height="18" rx="1"/><path d="M7 3v18"/><path d="m14 4 4.5-1 3 17-4.5 1z"/>',
		'list-checks': '<path d="m3 6 1.5 1.5L7 5"/><path d="m3 13 1.5 1.5L7 12"/><path d="M11 6h10M11 13h10M11 20h10"/>',
		'chart-line': '<path d="M3 3v18h18"/><path d="m7 15 4-5 3 3 5-6"/>',
		'clipboard-list': '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 2h6v4H9z"/><path d="M9 11h6M9 15h6"/>',
		'school': '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
		'users-round': '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="M16 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6.3"/>',
		'folder-open': '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1H7l-4 9z"/><path d="M3 19 7 10h15l-4 9z"/>',
		'database': '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
		'square-pen': '<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.4 2.6a2 2 0 0 1 3 3L12 15l-4 1 1-4z"/>',
		'file-cog': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><circle cx="12" cy="15" r="2"/><path d="M12 11v2M12 17v2M8.5 13l1.7 1M13.8 16l1.7 1M8.5 17l1.7-1M13.8 14l1.7-1"/>',
		'clipboard-check': '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 2h6v4H9z"/><path d="m9 14 2 2 4-4"/>',
		'network': '<rect x="9" y="2" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/><path d="M12 8v4M5 16v-2h14v2"/>',
		'settings': '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
		'more-horizontal': '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
		'flag': '<path d="M4 22V4"/><path d="M4 4h12l-2 4 2 4H4"/>',
		'check': '<path d="M20 6 9 17l-5-5"/>',
		'x': '<path d="M18 6 6 18M6 6l12 12"/>',
		'chevron-left': '<path d="m15 18-6-6 6-6"/>',
		'chevron-right': '<path d="m9 18 6-6-6-6"/>',
		'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
		'search': '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
		'plus': '<path d="M12 5v14M5 12h14"/>',
		'clock': '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
		'rotate-ccw': '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
		'grid-map': '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
		'log-out': '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
		'circle-dashed': '<path d="M10.1 2.2a10 10 0 0 1 3.8 0M17.6 4a10 10 0 0 1 2.4 2.4M21.8 10.1a10 10 0 0 1 0 3.8M20 17.6a10 10 0 0 1-2.4 2.4M13.9 21.8a10 10 0 0 1-3.8 0M6.4 20A10 10 0 0 1 4 17.6M2.2 13.9a10 10 0 0 1 0-3.8M4 6.4A10 10 0 0 1 6.4 4"/>',
		'sun-moon': '<path d="M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z"/>',
		'book-open-check': '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/><path d="m15 10 1.5 1.5L19 9"/>',
		'qr': '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v.01M17 20h4M14 20v.01"/>',
	};
	const sprite = '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">' +
		Object.entries(P).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join('') + '</svg>';
	document.addEventListener('DOMContentLoaded', () => {
		document.body.insertAdjacentHTML('afterbegin', sprite);
		document.querySelectorAll('[data-theme-toggle]').forEach((b) => b.addEventListener('click', () => {
			const dark = getComputedStyle(document.documentElement).colorScheme === 'dark';
			const next = dark ? 'light' : 'dark';
			document.documentElement.dataset.theme = next;
			localStorage.setItem('qm-ref-theme', next);
		}));
	});

	window.qmToast = (msg) => {
		let t = document.getElementById('qm-toast');
		if (!t) { t = Object.assign(document.createElement('div'), { id: 'qm-toast', className: 'toast' }); t.setAttribute('role', 'status'); document.body.append(t); }
		t.textContent = msg; t.hidden = false;
		clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 4000);
	};
})();
