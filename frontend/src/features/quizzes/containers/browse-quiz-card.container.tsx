import { useSession } from '@/shared/auth/use-session';
import { Bookmark } from '@/shared/icons';
import { notify } from '@/shared/notify';
import { IconButton } from '@/shared/ui/icon-button';
import { useCardSavedStatus, useToggleSavedStatus } from '@/features/library';
import { localize } from '@/lib/language';
import { QUIZ_DETAIL_MESSAGES } from '../configurations/messages.const';
import { QuizCardView, type QuizCardViewProps } from '../views/quiz-card.view';

export function SaveQuiz({ userId, quiz }: { userId: number; quiz: QuizCardViewProps['quiz'] }) {
	const saved = useCardSavedStatus(userId, quiz.id);
	const toggle = useToggleSavedStatus(!saved);
	if (saved === undefined) return null;
	return (
		<IconButton
			className="rounded-full bg-surface-default text-text-default shadow-sm hover:text-brand-strong md:size-11 disabled:opacity-60"
			label={(saved ? localize('Unsave', 'Bỏ lưu') : localize('Save', 'Lưu')) + ' ' + quiz.title}
			aria-pressed={saved}
			disabled={toggle.isPending}
			onClick={() => toggle.mutate(quiz.id, {
				onSuccess: (result) => notify.success(result.isSaved
					? QUIZ_DETAIL_MESSAGES.savedSuccess
					: QUIZ_DETAIL_MESSAGES.unsavedSuccess),
			})}
		>
			<Bookmark aria-hidden="true" className={saved ? 'size-5 fill-current text-brand-strong' : 'size-5'} />
		</IconButton>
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
