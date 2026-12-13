import { useSubject } from '@/features/curriculum';
import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { hasRole, isAdmin } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import { Button } from '@/shared/ui/button';
import { PageHeader } from '@/shared/ui/page-header';
import { M } from '../configurations/messages.const';
import { BankList } from './list.container';
import { ItemDialog } from './item.container';
import { MatrixDialog } from './matrix.container';
export default function QuestionBankContainer() {
	const { user } = useSession();
	const storageKey = 'quizmate-bank-subject-' + user?.id;
	const [subjectId, setSubjectId] = useState<number | undefined>(() => {
		try {
			const value = Number(localStorage.getItem(storageKey));
			return Number.isSafeInteger(value) && value > 0 ? value : undefined;
		} catch {
			return undefined;
		}
	});
	const subject = useSubject(subjectId);
	const changeSubject = (id?: number) => {
		setSubjectId(id);
		try {
			if (id) localStorage.setItem(storageKey, String(id));
			else localStorage.removeItem(storageKey);
		} catch {
			/* Storage can be disabled in private browsing. */
		}
	};
	const [dialog, set] = useState<number | 'matrix' | null>(null);
	if (!isAdmin(user) && !hasRole(user, 'Teacher'))
		return <Navigate replace to={APP_ROUTES.forbidden} />;
	const close = () => set(null);
	return (
		<div className="page-data space-y-6">
			<PageHeader
				title={M.title}
				actions={
					<div className="flex flex-wrap gap-2">
						<Button
							disabled={subject.isLoading}
							variant="outline"
							onClick={() => set('matrix')}
						>
							{M.matrix}
						</Button>
						<Button onClick={() => set(0)}>{M.new}</Button>
					</div>
				}
			/>
			<BankList open={set} context={subjectId} changeContext={changeSubject} />
			{dialog === 'matrix' ? (
				<MatrixDialog
					initial={subject.data?.isActive ? subject.data : undefined}
					close={close}
				/>
			) : (
				dialog !== null && (
					<ItemDialog initialSubjectId={subjectId} id={dialog} close={close} />
				)
			)}
		</div>
	);
}
