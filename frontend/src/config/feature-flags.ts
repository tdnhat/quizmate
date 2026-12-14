/** Topic-based Arcade practice. Off unless the build sets VITE_ARCADE_PRACTICE=true. */
export function isArcadePracticeEnabled() {
	return import.meta.env.VITE_ARCADE_PRACTICE === 'true';
}
