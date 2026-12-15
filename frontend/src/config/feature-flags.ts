/** Default for students who have not chosen a development mode preference. */
export function isArcadePracticeEnabled() {
	return import.meta.env.VITE_ARCADE_PRACTICE === 'true';
}
