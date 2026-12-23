/** Release gate in production. Local previews can opt in only in development. */
export function isArcadePracticeEnabled() {
	return import.meta.env.VITE_ARCADE_PRACTICE === 'true';
}
