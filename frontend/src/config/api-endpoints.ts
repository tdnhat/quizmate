export const ACCOUNT_ENDPOINTS = {
	me: 'auth/me',
	avatar: 'auth/me/avatar',
	register: 'auth/register',
	login: 'auth/login',
	changePassword: 'auth/me/change-password',
} as const;

export const CATEGORY_ENDPOINTS = {
	list: 'categories',
	management: 'categories/management',
	byId: (id: number) => `categories/${id}`,
	bySlug: (slug: string) => `categories/by-slug/${slug}`,
	featured: 'categories/featured',
	popular: 'categories/popular',
	recentlyAdded: 'categories/recently-added',
	toggleFeatured: (id: number) => `categories/${id}/toggle-featured`,
	toggleActive: (id: number) => `categories/${id}/toggle-active`,
	displayOrder: 'categories/display-order',
} as const;

export const QUIZ_ENDPOINTS = {
	list: 'quizzes',
	management: 'quizzes/management',
	mine: 'quizzes/mine',
	byId: (id: number) => `quizzes/${id}`,
	bySlug: (slug: string) => `quizzes/by-slug/${slug}`,
	byCategorySlug: (slug: string) => `quizzes/by-category-slug/${slug}`,
	drafts: 'quizzes/drafts',
	draft: (id: number) => `quizzes/${id}/draft`,
	publish: (id: number) => `quizzes/${id}/publish`,
	publishTracking: (id: number, trackingId: string) =>
		`quizzes/${id}/publish-trackings/${trackingId}`,
	archive: (id: number) => `quizzes/${id}/archive`,
	reactivate: (id: number) => `quizzes/${id}/reactivate`,
	duplicate: (id: number) => `quizzes/${id}/duplicate`,
	visibility: (id: number) => `quizzes/${id}/visibility`,
	thumbnails: 'quizzes/thumbnails',
	thumbnailById: (publicId: string) => `quizzes/thumbnails/${encodeURIComponent(publicId)}`,
	questionImages: 'quizzes/question-images',
	questionImageById: (publicId: string) =>
		`quizzes/question-images/${encodeURIComponent(publicId)}`,
	generateDraft: 'quizzes/generate-draft',
} as const;

export const SAVED_QUIZ_ENDPOINTS = {
	list: 'saved-quizzes',
	toggle: (quizId: number) => `saved-quizzes/${quizId}/toggle`,
	status: (quizId: number) => `saved-quizzes/${quizId}/status`,
} as const;

export const RESULT_ENDPOINTS = {
	list: 'results',
	mine: 'results/mine',
	create: 'results',
	byId: (id: number) => `results/${id}`,
} as const;

export const LEADERBOARD_ENDPOINTS = {
	byQuiz: (quizId: number) => `quizzes/${quizId}/leaderboard`,
	subscription: (quizId: number) => `quizzes/${quizId}/leaderboard/subscription`,
} as const;

export const REVIEW_ENDPOINTS = {
	list: (quizId: number) => `quizzes/${quizId}/reviews`,
	summary: (quizId: number) => `quizzes/${quizId}/reviews/summary`,
	byId: (quizId: number, reviewId: number) => `quizzes/${quizId}/reviews/${reviewId}`,
} as const;

export const QUIZ_SESSION_ENDPOINTS = {
	create: 'quiz-sessions',
	mine: 'quiz-sessions/mine',
	byId: (id: number) => `quiz-sessions/${id}`,
	byJoinCode: (code: string) => `quiz-sessions/by-join-code/${encodeURIComponent(code)}`,
	guestTokens: (id: number) => `quiz-sessions/${id}/guest-tokens`,
	results: (id: number) => `quiz-sessions/${id}/results`,
	report: (id: number) => `quiz-sessions/${id}/report`,
	join: (id: number) => `quiz-sessions/${id}/join`,
	start: (id: number) => `quiz-sessions/${id}/start`,
	advanceQuestion: (id: number) => `quiz-sessions/${id}/advance-question`,
	end: (id: number) => `quiz-sessions/${id}/end`,
	close: (id: number) => `quiz-sessions/${id}/close`,
	answers: (id: number) => `quiz-sessions/${id}/answers`,
} as const;
