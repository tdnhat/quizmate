function childKey(user: number) {
	return 'quizmate:child:' + user;
}

export function rememberedChild(user: number) {
	try {
		return Number(sessionStorage.getItem(childKey(user))) || undefined;
	} catch {
		return undefined;
	}
}

export function rememberChild(user: number, childId?: number) {
	try {
		if (childId) sessionStorage.setItem(childKey(user), String(childId));
		else sessionStorage.removeItem(childKey(user));
	} catch {
		// Private browsing may disable tab storage. The report URL still works.
	}
}
