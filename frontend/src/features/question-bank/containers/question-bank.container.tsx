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
	const [dialog, set] = useState<number | 'matrix' | null>(null);
	if (!isAdmin(user) && !hasRole(user, 'Teacher'))
		return <Navigate replace to={APP_ROUTES.forbidden} />;
	const close = () => set(null);
	return (
		<div className="container mx-auto max-w-5xl space-y-6 p-4">
			<PageHeader
				title={M.title}
				actions={
					<div className="flex flex-wrap gap-2">
						<Button variant="outline" onClick={() => set('matrix')}>
							{M.matrix}
						</Button>
						<Button onClick={() => set(0)}>{M.new}</Button>
					</div>
				}
			/>
			<BankList open={set} />
			{dialog === 'matrix' ? (
				<MatrixDialog close={close} />
			) : (
				dialog !== null && <ItemDialog id={dialog} close={close} />
			)}
		</div>
	);
}
