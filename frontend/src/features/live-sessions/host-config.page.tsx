import * as React from 'react';
import { ArrowLeft, Radio } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { useTeachingClassroomsQuery } from '@/features/classrooms/classrooms.api';
import { isApiError } from '@/shared/api/api-error';
import { Alert, Button, Card, FieldWrapper, Select, SwitchField } from '@/shared/ui';
import { useCreateLiveSessionMutation } from './live.api';

/** 07.01–07.03: Live session configuration before entering the focused lobby. */
export default function HostConfigPage() {
	const { quizId } = useParams();
	const navigate = useNavigate();
	const [classroomId, setClassroomId] = React.useState('');
	const [enableSpeedBonus, setEnableSpeedBonus] = React.useState(true);
	const [allowGuests, setAllowGuests] = React.useState(true);
	const [shuffleAnswers, setShuffleAnswers] = React.useState(true);
	const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

	const { data: classrooms } = useTeachingClassroomsQuery(true);
	const createSession = useCreateLiveSessionMutation();

	const handleCreate = (e: React.FormEvent) => {
		e.preventDefault();
		if (!quizId) return;
		setErrorMsg(null);
		createSession.mutate(
			{
				quizId: Number(quizId),
				classroomId: classroomId ? Number(classroomId) : null,
			},
			{
				onSuccess: (sessionId) => {
					toast.success('Đã mở phòng chờ Live');
					navigate(APP_ROUTES.sessionHost(sessionId), { replace: true });
				},
				onError: (err) => setErrorMsg(isApiError(err) ? err.message : 'Không thể mở phòng thi Live.'),
			},
		);
	};

	return (
		<div className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-10">
			<div className="mb-4">
				<Link to={APP_ROUTES.hostPicker} className="inline-flex items-center gap-1.5 text-sm font-medium text-text-subtle hover:text-text-default">
					<ArrowLeft className="size-4" aria-hidden="true" />
					<span>Chọn bộ đề khác</span>
				</Link>
			</div>
			<Card className="space-y-5 p-6">
				<div>
					<h1 className="type-h1 text-text-default">Cấu hình phòng thi Live</h1>
					<p className="mt-1 text-sm text-text-subtle">
						Thiết lập tùy chọn trước khi tạo Mã tham gia cho Người tham gia
					</p>
				</div>
				{errorMsg && <Alert tone="danger">{errorMsg}</Alert>}
				<form onSubmit={handleCreate} className="space-y-4">
					<FieldWrapper id="host-classroom" label="Gắn với lớp học (tùy chọn)">
						<Select id="host-classroom" value={classroomId} onChange={(e) => setClassroomId(e.target.value)}>
							<option value="">Phòng mở tự do</option>
							{(classrooms?.items ?? []).map((cls) => (
								<option key={cls.id} value={cls.id}>
									{cls.name}
								</option>
							))}
						</Select>
					</FieldWrapper>
					<div className="divide-y divide-border-subtle rounded-control border border-border-subtle px-4">
						<SwitchField
							label="Thưởng điểm tốc độ"
							checked={enableSpeedBonus}
							onCheckedChange={setEnableSpeedBonus}
						/>
						<SwitchField
							label="Cho phép khách nhập tên tham gia"
							checked={allowGuests}
							onCheckedChange={setAllowGuests}
						/>
						<SwitchField
							label="Trộn thứ tự đáp án"
							checked={shuffleAnswers}
							onCheckedChange={setShuffleAnswers}
						/>
					</div>
					<Button type="submit" variant="primary" size="lg" className="w-full" isLoading={createSession.isPending}>
						<Radio className="size-4" aria-hidden="true" />
						<span>Tạo phòng chờ</span>
					</Button>
				</form>
			</Card>
		</div>
	);
}
