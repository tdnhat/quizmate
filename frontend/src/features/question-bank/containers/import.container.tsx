import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { useState } from 'react';
import { getApiErrorMessage, isApiError } from '@/shared/api/api-error';
import { FormDialog } from '@/shared/ui/form-dialog';
import type { DraftVersion } from '@/shared/types/ids';
import { M } from '../configurations/messages.const';
import { useImportItems } from '../hooks/question-bank.queries';
import { localize } from '@/lib/language';
type Saved = { id: number; draftVersion: DraftVersion };
export function ImportDialog({
	ids,
	close,
	save,
	reload,
}: {
	ids: number[];
	close: () => void;
	save: () => Promise<Saved | undefined>;
	reload: (result: Saved) => Promise<void>;
}) {
	const navigate = useNavigate();
	const [draftSnapshot, rememberDraft] = useState<Saved>();

	const [saved, setSaved] = useState<Saved>();
	const [uncertain, setUncertain] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const mutation = useImportItems();
	async function submit() {
		if (busy || !ids.length) return;
		setBusy(true);
		setError('');
		try {
			let result = saved;
			if (!result) {
				const draft = draftSnapshot ?? (await save());
				if (!draft) {
					setError(M.saveError);
					return;
				}
				rememberDraft(draft);
				try {
					result = await mutation.mutateAsync({
						id: draft.id,
						input: {
							questionBankItemIds: ids,
							expectedDraftVersion: draft.draftVersion,
						},
					});
					setSaved(result);
				} catch (error) {
					if (
						!isApiError(error) ||
						error.isNetworkError ||
						error.status === 0 ||
						error.status === 409 ||
						error.status === 408 ||
						error.status >= 500
					)
						setUncertain(true);
					throw error;
				}
			}
			await reload(result);
			close();
		} catch (e) {
			setError(getApiErrorMessage(e));
		} finally {
			setBusy(false);
		}
	}
	return (
		<FormDialog
			open
			className="studio-workbench-overlay"
			title={M.import}
			description={saved ? M.reload : M.importHint}
			submitText={saved ? M.retry : M.import}
			isSubmitting={busy}
			cancelText={saved || uncertain ? M.library : undefined}
			isDirty={false}
			submitDisabled={!ids.length || (uncertain && !saved)}
			onOpenChange={(o) => {
				if (o || busy) return;
				if (saved || uncertain) {
					navigate(APP_ROUTES.library, { replace: true });
					return;
				}
				close();
			}}
			onSubmit={submit}
		>
			{!saved && (
				<p>
					{localize(
						`Add ${ids.length} selected questions to the draft?`,
						`Thêm ${ids.length} câu đã chọn vào bản nháp?`,
					)}
				</p>
			)}
			{uncertain && !saved && <p>{M.verify}</p>}
			{error && <p role="alert">{error}</p>}
		</FormDialog>
	);
}
