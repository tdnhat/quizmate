import { useSession } from '@/shared/auth/use-session';
import { Bookmark } from '@/shared/icons';
import { notify } from '@/shared/notify';
import { useCardSavedStatus, useToggleSavedStatus } from '@/features/library';
import { localize } from '@/lib/language';
import { QUIZ_DETAIL_MESSAGES } from '../configurations/messages.const';
import { QuizCardView, type QuizCardViewProps } from '../views/quiz-card.view';

function SaveQuiz({ userId, quiz }: { userId: number; quiz: QuizCardViewProps['quiz'] }) {
	const saved = useCardSavedStatus(userId, quiz.id);
	const toggle = useToggleSavedStatus(!saved);
	if (saved === undefined) return null;
	return (
		<button
			type="button"
			className="grid size-11 place-items-center rounded-full bg-surface-default text-text-default shadow-sm hover:text-brand-strong focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60"
			aria-label={localize('Save', 'Lưu') + ' ' + quiz.title}
			aria-pressed={saved}
			disabled={toggle.isPending}
			onClick={() => toggle.mutate(quiz.id, {
				onSuccess: (result) => notify.success(result.isSaved
					? QUIZ_DETAIL_MESSAGES.savedSuccess
					: QUIZ_DETAIL_MESSAGES.unsavedSuccess),
			})}
		>
			<Bookmark aria-hidden="true" className={saved ? 'size-5 fill-current text-brand-strong' : 'size-5'} />
		</button>
	);
}

export function BrowseQuizCardContainer({ quiz, heading }: Pick<QuizCardViewProps, 'quiz' | 'heading'>) {
	const { user } = useSession();
	return (
		<QuizCardView
			quiz={quiz}
			heading={heading}
			actions={user && <SaveQuiz userId={user.id} quiz={quiz} />}
		/>
	);
}
