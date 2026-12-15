import type {
	QuizSessionDetailsResponse,
	QuizSessionParticipantJoinedMessage,
	QuizSessionScoreUpdatedMessage,
} from '../models/response/quiz-session.response';

export type LiveParticipant = QuizSessionParticipantJoinedMessage;

/** Guest participants have negative user ids, so the list is keyed by participant id. */
export function toLiveParticipants(details: QuizSessionDetailsResponse): LiveParticipant[] {
	return details.participants.map((participant) => ({
		participantId: participant.participantId,
		userId: participant.userId,
		username: participant.username ?? 'Guest',
		score: participant.score,
		isActive: true,
		isGuest: participant.isGuest,
		joinedAt: participant.joinedAt,
	}));
}

/** The latest join goes first; a re-join replaces its earlier entry. */
export function upsertParticipant(
	participants: LiveParticipant[],
	joined: LiveParticipant,
): LiveParticipant[] {
	return [joined, ...removeParticipant(participants, joined.participantId)];
}

export function removeParticipant(
	participants: LiveParticipant[],
	participantId: number,
): LiveParticipant[] {
	return participants.filter((item) => item.participantId !== participantId);
}

export function applyScoreUpdate(
	participants: LiveParticipant[],
	update: QuizSessionScoreUpdatedMessage,
): LiveParticipant[] {
	return participants.map((item) =>
		item.participantId === update.participantId ? { ...item, score: update.score } : item,
	);
}
