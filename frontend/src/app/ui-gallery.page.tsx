import { AquaGallery } from './aqua-gallery';
import { Brand } from '@/shared/ui/brand';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Tabs, TabsPanel } from '@/shared/ui/tabs';
import { notify } from '@/shared/notify';
import { Eye } from '@/shared/icons';
import { DetailDrawer } from '@/shared/ui/detail-drawer';
import { IconButton } from '@/shared/ui/icon-button';
import { ListToolbar } from '@/shared/ui/list-toolbar';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Checkbox } from '@/shared/ui/checkbox';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { CompactCard, ListRow, QuizMetadata } from '@/shared/ui/content-item';
import { type ColumnConfig, DataTable } from '@/shared/ui/data-table';
import { EmptyState } from '@/shared/ui/empty-state';
import { FormDialog } from '@/shared/ui/form-dialog';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { API_ERROR_MESSAGES } from '@/shared/api/api-error';
import { APP_ROUTES } from '@/config/app-routes';
import { DetailError, LoadError } from '@/shared/ui/load-error';
import { PageHeader } from '@/shared/ui/page-header';
import { PageLoader } from '@/shared/ui/page-loader';
import { Pagination } from '@/shared/ui/pagination';
import { Radio, RadioGroup } from '@/shared/ui/radio';
import { RowActions } from '@/shared/ui/row-actions';
import { SearchBox } from '@/shared/ui/search-box';
import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { StatusBadge } from '@/shared/ui/status-badge';
import { Switch } from '@/shared/ui/switch';
import { TagInput } from '@/shared/ui/tag-input';
import { Textarea } from '@/shared/ui/textarea';
import { ThemeModeControl } from '@/shared/ui/theme-mode-control';

interface SampleRow {
	id: number;
	name: string;
	status: string;
}

const SAMPLE_ROWS: SampleRow[] = [
	{ id: 1, name: 'Science & Nature', status: 'Active' },
	{ id: 2, name: 'World History', status: 'Draft' },
];

const GALLERY_TABS = [
	{ value: 'aqua', label: 'Aqua Pop' },
	{ value: 'controls', label: 'Form controls' },
	{ value: 'lists', label: 'Cards & lists' },
	{ value: 'results', label: 'Quiz results' },
	{ value: 'actions', label: 'Actions & dialogs' },
	{ value: 'data', label: 'Tables & pagination' },
	{ value: 'feedback', label: 'Feedback' },
] as const;

const GALLERY_MESSAGES = {
	cards: 'Subject cards',
	rows: 'Quiz list',
	topics: ['Grade 6 · 12 topics', 'Grade 7 · 8 topics'],
	sampleQuiz:
		'Luyện tập dấu hỏi và dấu ngã trong câu kể, câu hỏi và đoạn văn miêu tả cảnh thiên nhiên ở vùng núi phía Bắc vào mùa xuân',
	sampleContext: 'Tiếng Việt · Lớp 6',
	questions: '5 questions',
	duration: '10 min',
	difficulty: 'Beginner',
	saved: 'Saved',
	save: 'Save',
	title: 'QuizMate V2 UI Gallery',
	subtitle: 'Development-only showcase of shared UI composites and semantic tokens.',
};

const RESULT_SAMPLE = {
	title: 'Sample quiz results',
	correct: 4,
	total: 5,
	subject: 'Tiếng Việt · Luyện tập dấu hỏi và dấu ngã',
	question: 'Từ nào viết đúng chính tả?',
	answer: 'Chữ viết rõ ràng, sạch sẽ.',
};

const CONTROL_SAMPLE = {
	title: 'Quiz settings',
	curriculum: 'Curriculum',
	placeholder: 'Choose curriculum',
	quiz: 'Quiz title',
	required: 'Enter a quiz title.',
	notes: 'Notes',
	notesHint: 'Add a note for students',
	options: 'Answer order',
	fixed: 'Original',
	shuffled: 'Shuffled',
	feedback: 'Show explanations',
	mixed: 'Select all questions',
	disabled: 'Allow retries',
	busy: 'Preview saving state',
	save: 'Preview save',
	reset: 'Reset',
};

function ControlExamples({ onReset }: { onReset: () => void }) {
	const [curriculum, setCurriculum] = useState<string | null>(null);
	const [title, setTitle] = useState('');
	const [busy, setBusy] = useState(false);
	const [selected, setSelected] = useState<boolean | 'indeterminate'>('indeterminate');
	const invalid = !title.trim();
	const m = CONTROL_SAMPLE;

	return (
		<Card>
			<CardHeader>
				<CardTitle>{m.title}</CardTitle>
			</CardHeader>
			<CardContent className="grid gap-4 md:grid-cols-2">
				<div className="space-y-2">
					<Label htmlFor="sample-curriculum">{m.curriculum}</Label>
					<SelectField
						id="sample-curriculum"
						value={curriculum}
						placeholder={m.placeholder}
						onChange={setCurriculum}
					>
						{SAMPLE_ROWS.map((row) => (
							<SelectOption key={row.id} value={row.id}>
								{row.name}
							</SelectOption>
						))}
					</SelectField>
				</div>
				<div className="space-y-2">
					<Label htmlFor="sample-title">{m.quiz}</Label>
					<Input
						id="sample-title"
						value={title}
						onChange={(event) => setTitle(event.target.value)}
						aria-invalid={invalid}
						aria-describedby={invalid ? 'sample-title-error' : undefined}
					/>
					{invalid && (
						<p id="sample-title-error" className="text-sm text-danger">
							{m.required}
						</p>
					)}
				</div>
				<div className="space-y-2">
					<Label htmlFor="sample-notes">{m.notes}</Label>
					<Textarea id="sample-notes" placeholder={m.notesHint} rows={2} />
				</div>
				<div className="space-y-2">
					<p id="sample-order" className="text-sm font-medium">
						{m.options}
					</p>
					<RadioGroup
						aria-labelledby="sample-order"
						defaultValue="fixed"
						className="flex flex-wrap gap-4"
					>
						<label className="flex min-h-10 items-center gap-2 text-sm">
							<Radio value="fixed" />
							{m.fixed}
						</label>
						<label className="flex min-h-10 items-center gap-2 text-sm">
							<Radio value="shuffled" />
							{m.shuffled}
						</label>
					</RadioGroup>
				</div>
				<div className="flex flex-wrap gap-x-5 md:col-span-2">
					<Label className="min-h-10">
						<Checkbox defaultChecked />
						{m.feedback}
					</Label>
					<Label className="min-h-10">
						<Checkbox checked={selected} onCheckedChange={setSelected} />
						{m.mixed}
					</Label>
					<Label className="min-h-10">
						<Checkbox disabled />
						{m.disabled}
					</Label>
				</div>
				<div className="flex flex-wrap items-center gap-3 md:col-span-2">
					<Label className="min-h-10">
						<Switch checked={busy} onCheckedChange={setBusy} />
						{m.busy}
					</Label>
					<Button loading={busy} onClick={() => setBusy(true)}>
						{m.save}
					</Button>
					<Button size="sm" variant="ghost" disabled={busy} onClick={onReset}>
						{m.reset}
					</Button>
				</div>
			</CardContent>
		</Card>
	);
}

function QuizListExample() {
	const [search, setSearch] = useState('');
	const [status, setStatus] = useState('');
	const [index, setIndex] = useState<number | null>(null);
	const rows = SAMPLE_ROWS.filter(
		(row) => (!status || row.status === status) &&
			row.name.toLowerCase().includes(search.trim().toLowerCase()),
	);
	const selected = index === null ? undefined : rows[index];
	const clear = () => {
		setSearch('');
		setStatus('');
		setIndex(null);
	};

	return (
		<div className="space-y-2">
			<ListToolbar
				searchLabel="Search sample quizzes"
				search={search}
				fields={[{
					key: 'status',
					label: 'Quiz status',
					value: status,
					options: { '': 'All', Active: 'Active', Draft: 'Draft' },
				}]}
				onChange={(key, value) => {
					setIndex(null);
					if (key === 'search') setSearch(value);
					else setStatus(value);
				}}
				onClear={clear}
			/>
			{rows.length === 0 && (
				<EmptyState
					variant="no-results"
					title="No matching quizzes"
					description="Try another name or status."
					clearFiltersLabel="Reset search and filters"
					onClearFilters={clear}
				/>
			)}
			{rows.map((row, i) => (
				<div key={row.id} className="flex items-center gap-2 border-b py-2">
					<span className="mr-auto">{row.name}</span>
					<Badge variant="secondary">{row.status}</Badge>
					<IconButton label={`Preview ${row.name}`} onClick={() => setIndex(i)}>
						<Eye aria-hidden="true" />
					</IconButton>
				</div>
			))}
			{selected && index !== null && (
				<DetailDrawer
					title={selected.name}
					fullPage="?tab=results"
					onClose={() => setIndex(null)}
					onPrevious={index > 0 ? () => setIndex(index - 1) : undefined}
					onNext={index < rows.length - 1 ? () => setIndex(index + 1) : undefined}
				>
					<p>{selected.status}</p>
					<p>{GALLERY_MESSAGES.topics[selected.id - 1]}</p>
				</DetailDrawer>
			)}
		</div>
	);
}

export function UiGalleryPage() {
	const [saved, setSaved] = useState(false);
	const [params, setParams] = useSearchParams();
	const activeTab =
		GALLERY_TABS.find((item) => item.value === params.get('tab'))?.value ?? 'controls';
	const changeTab = (value: string) => {
		const next = new URLSearchParams(params);
		next.set('tab', value);
		setParams(next, { replace: true });
	};
	const [exampleKey, setExampleKey] = useState(0);
	const [search, setSearch] = useState('');
	const [tags, setTags] = useState<string[]>(['quiz', 'react']);
	const [page, setPage] = useState(1);
	const [pageSize, setPageSize] = useState(10);
	const [confirmOpen, setConfirmOpen] = useState(false);
	const [classroomOpen, setClassroomOpen] = useState(false);
	const [dangerOpen, setDangerOpen] = useState(false);
	const [formOpen, setFormOpen] = useState(false);
	const [failure, setFailure] = useState<'not-found' | 'forbidden' | 'network'>();
	const [formName, setFormName] = useState('');

	const columns: ColumnConfig<SampleRow>[] = [
		{ key: 'id', header: 'ID', width: '64px' },
		{ key: 'name', header: 'Name', cardRole: 'title' },
		{
			key: 'status',
			header: 'Status',
			cardRole: 'status',
			cell: (row) => <Badge variant="secondary">{row.status}</Badge>,
		},
		{
			key: 'actions',
			cardRole: 'actions',
			header: 'Actions',
			align: 'end',
			cell: (row) => (
				<RowActions
					ariaLabel={`Actions for ${row.name}`}
					items={[
						{
							key: 'edit',
							label: 'Edit',
							onSelect: () => notify.info(`Edit ${row.name}`),
						},
						{
							key: 'delete',
							label: 'Delete',
							tone: 'danger',
							onSelect: () => setDangerOpen(true),
						},
					]}
				/>
			),
		},
	];

	return (
		<div data-ui-gallery={activeTab} className="@container/gallery mx-auto max-w-5xl space-y-4 p-4 sm:space-y-6 sm:p-8">
			{activeTab === 'aqua' ? (
				<header className="flex items-center justify-between gap-3">
					<Brand />
					<div><ThemeModeControl isCompact /></div>
				</header>
			) : (
				<PageHeader
					title={GALLERY_MESSAGES.title}
					subtitle={GALLERY_MESSAGES.subtitle}
					actions={<ThemeModeControl size="sm" />}
				/>
			)}

			<div className="@[56rem]/gallery:hidden">
				<SelectField
					aria-label={GALLERY_MESSAGES.title}
					value={activeTab}
					onChange={changeTab}
					className="font-semibold"
				>
					{GALLERY_TABS.map(({ value, label }) => (
						<SelectOption key={value} value={value}>{label}</SelectOption>
					))}
				</SelectField>
			</div>
			<Tabs
				listClassName="hidden @[56rem]/gallery:flex"
				label={GALLERY_MESSAGES.title}
				items={GALLERY_TABS}
				value={activeTab}
				onValueChange={changeTab}
			>
				<TabsPanel value="aqua">
					<AquaGallery />
				</TabsPanel>
				<TabsPanel value="controls" className="space-y-6">
					<ControlExamples
						key={exampleKey}
						onReset={() => setExampleKey((key) => key + 1)}
					/>

					<Card>
						<CardHeader>
							<CardTitle>Inputs: SearchBox & TagInput</CardTitle>
						</CardHeader>
						<CardContent className="space-y-4">
							<SearchBox
								value={search}
								onChange={setSearch}
								placeholder="Search items..."
								ariaLabel="Search items"
								width="320px"
							/>
							<TagInput
								value={tags}
								onChange={setTags}
								placeholder="Add a tag..."
								ariaLabel="Tags"
							/>
						</CardContent>
					</Card>
				</TabsPanel>
				<TabsPanel value="lists" className="space-y-6">
					<section className="space-y-3">
						<h2 className="type-h2">{GALLERY_MESSAGES.cards}</h2>
						<div className="compact-grid">
							{SAMPLE_ROWS.map((row, index) => (
								<CompactCard
									key={row.id}
									to="?tab=data"
									title={row.name}
									metadata={GALLERY_MESSAGES.topics[index]}
								/>
							))}
						</div>
					</section>
					<section className="space-y-3">
						<h2 className="type-h2">{GALLERY_MESSAGES.rows}</h2>
						<QuizListExample />
						<ListRow
							to="?tab=results"
							title={GALLERY_MESSAGES.sampleQuiz}
							context={GALLERY_MESSAGES.sampleContext}
							metadata={
								<QuizMetadata
									questions={GALLERY_MESSAGES.questions}
									duration={GALLERY_MESSAGES.duration}
									difficulty={GALLERY_MESSAGES.difficulty}
									author=""
									rating={0}
								/>
							}
							actions={
								<Button
									variant="secondary"
									size="sm"
									aria-pressed={saved}
									onClick={() => setSaved(!saved)}
								>
									{saved ? GALLERY_MESSAGES.saved : GALLERY_MESSAGES.save}
								</Button>
							}
						/>
					</section>
				</TabsPanel>
				<TabsPanel value="results">
					<section className="overflow-hidden rounded-container border bg-surface">
						<div className="bg-notebook-grid flex flex-wrap items-center justify-between gap-stack-md p-stack-md">
							<div>
								<h2 className="type-h2">{RESULT_SAMPLE.title}</h2>
								<p lang="vi" className="type-caption text-text-secondary">
									{RESULT_SAMPLE.subject}
								</p>
							</div>
							<p className="type-display text-success">
								{(RESULT_SAMPLE.correct / RESULT_SAMPLE.total) * 100}%
							</p>
						</div>
						<div lang="vi" className="flex flex-col gap-inline-sm border-t p-stack-md">
							<p className="type-numeric text-text-secondary">
								{RESULT_SAMPLE.correct} / {RESULT_SAMPLE.total}
							</p>
							<h3 className="type-question">{RESULT_SAMPLE.question}</h3>
							<p className="type-body">{RESULT_SAMPLE.answer}</p>
						</div>
					</section>
				</TabsPanel>
				<TabsPanel value="actions">
					<Card>
						<CardHeader>
							<CardTitle>Actions, dialogs & notifications</CardTitle>
						</CardHeader>
						<CardContent className="flex flex-wrap gap-3">
							<Button onClick={() => setFormOpen(true)}>Open FormDialog</Button>
							<Button variant="outline" onClick={() => setConfirmOpen(true)}>
								Open ConfirmDialog
							</Button>
							<div className="flex items-center gap-2 text-sm">
								Geometry
								<RowActions
									ariaLabel="Actions for Geometry"
									items={[
										{
											key: 'edit',
											label: 'Edit',
											onSelect: () => setFormOpen(true),
										},
										{
											key: 'delete',
											label: 'Delete classroom',
											tone: 'danger',
											onSelect: () => setClassroomOpen(true),
										},
									]}
								/>
							</div>
							<Button
								variant="secondary"
								onClick={() => notify.success('Action succeeded')}
							>
								Toast Success
							</Button>
							<Button
								variant="secondary"
								onClick={() => notify.error('Something failed')}
							>
								Toast Error
							</Button>
						</CardContent>
					</Card>
				</TabsPanel>
				<TabsPanel value="data">
					<Card>
						<CardHeader>
							<CardTitle>DataTable & Pagination</CardTitle>
						</CardHeader>
						<CardContent className="space-y-4">
							<DataTable
								columns={columns}
								rows={[
									...SAMPLE_ROWS,
									{
										id: 3,
										name: 'Introduction to mathematical reasoning and problem solving',
										status: 'Draft',
									},
								]}
								getRowId={(r) => r.id}
							/>
							<Pagination
								page={page}
								pageSize={pageSize}
								totalCount={42}
								onPageChange={setPage}
								onPageSizeChange={setPageSize}
							/>
						</CardContent>
					</Card>
				</TabsPanel>
				<TabsPanel value="feedback">
					<Card>
						<CardHeader>
							<CardTitle>States: EmptyState, LoadError, PageLoader</CardTitle>
						</CardHeader>
						<CardContent className="space-y-6">
							<div className="flex flex-wrap gap-2" aria-label="Status examples">
								<StatusBadge tone="warning">Draft</StatusBadge>
								<StatusBadge tone="success">Published</StatusBadge>
								<StatusBadge tone="danger">Publish failed</StatusBadge>
							</div>
							<EmptyState
								layout="inline"
								variant="none-yet"
								title="No reviews yet"
								description="Finish the quiz to leave the first review."
							/>
							<div className="grid gap-4 md:grid-cols-2">
								<EmptyState
									variant="none-yet"
									title="No items yet"
									description="Create your first item to get started."
									action={{
										label: 'Create item',
										onClick: () => setFormOpen(true),
									}}
								/>
								<EmptyState
									variant="no-results"
									title="No matching items"
									description="Try adjusting your search or filters."
									onClearFilters={() => setSearch('')}
								/>
							</div>
							<LoadError
								mode="inline"
								message="Failed to fetch records."
								onRetry={() => notify.info('Retrying...')}
							/>
							<div className="flex flex-wrap gap-2">
								{(['forbidden', 'not-found', 'network'] as const).map((status) => (
									<Button
										key={status}
										variant="outline"
										onClick={() => setFailure(status)}
									>
										{status === 'network'
											? 'Network error'
											: status === 'forbidden'
												? '403'
												: '404'}
									</Button>
								))}
							</div>
							{failure && (
								<DetailError
									layout="panel"
									failure={
										failure === 'network'
											? { message: API_ERROR_MESSAGES.networkError }
											: failure
									}
									missing={{
										title: 'Quiz not found',
										description: 'This quiz is no longer available.',
										action: {
											label: 'Browse quizzes',
											to: APP_ROUTES.quizzesAll,
										},
									}}
									onRetry={() => setFailure(undefined)}
								/>
							)}
							<PageLoader className="min-h-[100px]" />
						</CardContent>
					</Card>
				</TabsPanel>
			</Tabs>
			<FormDialog
				open={formOpen}
				onOpenChange={setFormOpen}
				title="Sample Form"
				isDirty={formName.length > 0}
				onSubmit={async () => {
					await new Promise((r) => setTimeout(r, 400));
					notify.success(`Saved ${formName || 'item'}`);
					setFormName('');
					setFormOpen(false);
				}}
			>
				<div className="space-y-1.5">
					<Label htmlFor="gallery-name">Name</Label>
					<Input
						id="gallery-name"
						value={formName}
						onChange={(e) => setFormName(e.target.value)}
						placeholder="Type something to test dirty check..."
					/>
				</div>
			</FormDialog>

			<ConfirmDialog
				open={confirmOpen}
				onOpenChange={setConfirmOpen}
				title="Confirm action"
				message="Proceed with this operation?"
				onConfirm={() => notify.success('Confirmed')}
			/>

			<ConfirmDialog
				open={classroomOpen}
				onOpenChange={setClassroomOpen}
				title="Delete Geometry?"
				message="This is a preview. No classroom will be deleted."
				tone="danger"
				confirmText="Delete classroom"
				typedConfirmation={{
					label: 'Type "Geometry" to confirm deletion.',
					expected: 'Geometry',
				}}
				onConfirm={() => notify.success('Confirmation preview complete')}
			/>
			<ConfirmDialog
				open={dangerOpen}
				onOpenChange={setDangerOpen}
				title="Delete subject"
				message="Choose a replacement subject before deleting. This action cannot be undone."
				tone="danger"
				confirmText="Delete"
				replacement={{
					label: 'Reassign quizzes to',
					required: true,
					options: [
						{ id: 1, label: 'Science & Nature' },
						{ id: 2, label: 'World History' },
					],
				}}
				onConfirm={async ({ replacementId }) => {
					await new Promise((r) => setTimeout(r, 500));
					notify.success(`Reassigned to #${replacementId} and deleted`);
				}}
			/>
		</div>
	);
}
export default UiGalleryPage;
