export const ACCOUNT_ENDPOINTS = {
	me: 'auth/me',
	activatePersona: 'auth/me/personas',
	defaultPersona: 'auth/me/default-persona',
	studentProfile: 'auth/me/student-profile',
	teacherProfile: 'auth/me/teacher-profile',
	avatar: 'auth/me/avatar',
	register: 'auth/register',
	login: 'auth/login',
	changePassword: 'auth/me/change-password',
} as const;

export const CURRICULUM_ENDPOINTS = {
	list: 'curriculums',
	byId: (id: number) => `curriculums/${id}`,
	toggleActive: (id: number) => `curriculums/${id}/toggle-active`,
	grades: (curriculumId: number) => `curriculums/${curriculumId}/grades`,
} as const;

export const GRADE_ENDPOINTS = {
	list: 'grades',
	byId: (id: number) => `grades/${id}`,
	toggleActive: (id: number) => `grades/${id}/toggle-active`,
	subjects: (gradeId: number) => `grades/${gradeId}/subjects`,
} as const;

export const SUBJECT_ENDPOINTS = {
	list: 'subjects',
	byId: (id: number) => `subjects/${id}`,
	bySlug: (slug: string) => `subjects/by-slug/${encodeURIComponent(slug)}`,
	topics: (subjectId: number) => `subjects/${subjectId}/topics`,
	toggleFeatured: (id: number) => `subjects/${id}/toggle-featured`,
	toggleActive: (id: number) => `subjects/${id}/toggle-active`,
	displayOrder: 'subjects/display-order',
} as const;

export const TOPIC_ENDPOINTS = {
	list: 'topics',
	custom: 'topics/custom',
	customById: (id: number) => `topics/custom/${id}`,
	byId: (id: number) => `topics/${id}`,
	toggleActive: (id: number) => `topics/${id}/toggle-active`,
} as const;

export const QUIZ_ENDPOINTS = {
	list: 'quizzes',
	management: 'quizzes/management',
	mine: 'quizzes/mine',
	byId: (id: number) => `quizzes/${id}`,
	bySubjectSlug: (slug: string) => `quizzes/by-subject-slug/${encodeURIComponent(slug)}`,
	drafts: 'quizzes/drafts',
	draft: (id: number) => `quizzes/${id}/draft`,
	discardDraft: (id: number) => `quizzes/${id}/draft/discard`,
	publishValidation: (id: number) => `quizzes/${id}/publish-validation`,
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
} as const;

export const AI_CONVERSATION_ENDPOINTS = {
	list: 'ai-conversations',
	create: 'ai-conversations',
	byId: (id: number) => `ai-conversations/${id}`,
	rename: (id: number) => `ai-conversations/${id}`,
	archive: (id: number) => `ai-conversations/${id}/archive`,
	messages: (id: number) => `ai-conversations/${id}/messages`,
	applyProposal: (conversationId: number, messageId: number) =>
		`ai-conversations/${conversationId}/messages/${messageId}/apply`,
	dismissProposal: (conversationId: number, messageId: number) =>
		`ai-conversations/${conversationId}/messages/${messageId}/dismiss`,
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
	submissionStatus: (clientSubmissionId: string) =>
		`results/submissions/${encodeURIComponent(clientSubmissionId)}`,
	abortSubmission: (clientSubmissionId: string) =>
		`results/submissions/${encodeURIComponent(clientSubmissionId)}/abort`,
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
	answerKey: (id: number, questionId: number) =>
		`quiz-sessions/${id}/questions/${questionId}/answer-key`,
	report: (id: number) => `quiz-sessions/${id}/report`,
	join: (id: number) => `quiz-sessions/${id}/join`,
	hostSubscription: (id: number) => `quiz-sessions/${id}/host-subscription`,
	start: (id: number) => `quiz-sessions/${id}/start`,
	advanceQuestion: (id: number) => `quiz-sessions/${id}/advance-question`,
	end: (id: number) => `quiz-sessions/${id}/end`,
	close: (id: number) => `quiz-sessions/${id}/close`,
	answers: (id: number) => `quiz-sessions/${id}/answers`,
} as const;

export const CLASSROOM_ENDPOINTS = {
	list: 'classrooms',
	teaching: 'classrooms/teaching',
	enrolled: 'classrooms/enrolled',
	join: 'classrooms/join',
	byId: (id: number) => `classrooms/${id}`,
	archive: (id: number) => `classrooms/${id}/archive`,
	reactivate: (id: number) => `classrooms/${id}/reactivate`,
	regenerate: (id: number) => `classrooms/${id}/regenerate-join-code`,
	members: (id: number) => `classrooms/${id}/members`,
	approve: (id: number, studentId: number) => `classrooms/${id}/members/${studentId}/approve`,
	member: (id: number, studentId: number) => `classrooms/${id}/members/${studentId}`,
	groups: (id: number) => `classrooms/${id}/groups`,
	group: (id: number, groupId: number) => `classrooms/${id}/groups/${groupId}`,
	groupMembers: (id: number, groupId: number) => `classrooms/${id}/groups/${groupId}/members`,
} as const;

export const ASSIGNMENT_ENDPOINTS = {
	mine: 'assignments/mine',
	managed: 'assignments/submissions',
	list: (id: number) => `classrooms/${id}/assignments`,
	gradebook: (id: number) => `classrooms/${id}/gradebook`,
	byId: (id: number) => `assignments/${id}`,
	close: (id: number) => `assignments/${id}/close`,
	reopen: (id: number) => `assignments/${id}/reopen`,
	take: (id: number) => `assignments/${id}/take`,
	submissions: (id: number) => `assignments/${id}/submissions`,
} as const;

export const QUESTION_BANK_ENDPOINTS = {
	list: 'question-bank',
	item: (id: number) => `question-bank/${id}`,
	generate: 'quizzes/generate-from-matrix',
	importItems: (id: number) => `quizzes/${id}/questions/import-from-bank`,
} as const;

export const ANALYTICS_ENDPOINTS = {
	progress: 'analytics/progress/mine',
	skills: 'analytics/skill-map/mine',
	mistakes: 'analytics/mistakes/mine',
	checkMistake: 'analytics/mistakes/check',
	practice: 'analytics/smart-practice',
	heatmap: (id: number) => `classrooms/${id}/heatmap`,
	remedial: (id: number) => `classrooms/${id}/remedial-assignments`,
} as const;

export const FAMILY_ENDPOINTS = {
	children: 'family/children',
	parents: 'family/parents',
	invite: 'family/invite-codes',
	accept: 'family/links/accept',
	link: (id: number) => `family/links/${id}`,
	reset: (id: number) => `family/children/${id}/reset-password`,
	upgrade: (id: number) => `family/children/${id}/upgrade`,
	complete: 'auth/complete-managed-upgrade',
	dashboard: (id: number) => `analytics/children/${id}/dashboard`,
	digests: 'analytics/weekly-digests/mine',
	read: (id: number) => `analytics/weekly-digests/${id}/read`,
} as const;

export const ARCADE_ENDPOINTS = {
	treasure: 'arcade/treasure-island',
	topics: 'arcade/topics',
	topic: (id: number) => `arcade/topics/${id}`,
	sessions: 'arcade/sessions',
	session: (id: number) => `arcade/sessions/${id}`,
	answers: (id: number) => `arcade/sessions/${id}/answers`,
	retry: (id: number) => `arcade/sessions/${id}/retry`,
	finish: (id: number) => `arcade/sessions/${id}/finish`,
	summary: (id: number) => `arcade/sessions/${id}/summary`,
	history: 'arcade/history',
} as const;
