import { toChallenge } from '../utils/session-state';
import type { BoardProps } from './boards';
import { ChallengeBoard } from './challenge-board.view';

export default function InterimBoard({ item, busy, onCheck }: BoardProps) {
	return (
		<ChallengeBoard
			item={toChallenge(item)}
			order={item.choices.map((choice) => choice.id)}
			answer={item.feedback?.answer}
			busy={busy}
			onCheck={onCheck}
		/>
	);
}
