import { Joystick } from '../games/treasure-island/joystick';
import { IslandAchievements } from '../views/island-achievements.view';
import { useEffect, useRef, useState } from 'react';
import { arcadeApi } from '../api/arcade.api';
import { createWriter, restore, snapshot } from '../games/treasure-island/cloud';
import type { TreasureProgress } from '../models/response/arcade.response';
import type { Save } from '../games/treasure-island/island';
import { Link, useMatch } from 'react-router-dom';
import { useSession } from '@/shared/auth/use-session';
import { APP_ROUTES } from '@/config/app-routes';
import {
	levels,
	checkpointLabel,
	islandSaveKey,
	read,
	fresh,
	complete,
	start,
	type Options,
	type Run,
} from '../games/treasure-island/island';
import { controls, mount, type Hud } from '../games/treasure-island/game';
import { Soundtrack } from '../games/treasure-island/audio';
import '../games/treasure-island/treasure.css';

type Screen =
	| 'menu'
	| 'new'
	| 'map'
	| 'play'
	| 'pause'
	| 'settings'
	| 'complete'
	| 'dig'
	| 'ending'
	| 'error';
const stars = (mask: number) => [1, 2, 4].map((bit) => (mask & bit ? '★' : '☆')).join('');
const pad = (n: number) => String(n + 1).padStart(2, '0');
export default function TreasurePage() {
	const campaign = useMatch(APP_ROUTES.treasureIsland);
	const { user, isLoading, isSessionPaused } = useSession();
	if (isLoading || isSessionPaused) return <main className="ti">Đang mở bản đồ…</main>;
	const id = user?.id ?? 'guest';
	const saveSlot = islandSaveKey(id, campaign ? 'campaign' : 'dev');
	if (campaign) return <Campaign key={saveSlot} storageKey={saveSlot} />;
	return <Adventure key={saveSlot} storageKey={saveSlot} />;
}

function Campaign({ storageKey }: { storageKey: string }) {
	const [local] = useState(() => read(storageKey));
	const [remote, setRemote] = useState<TreasureProgress>();
	const [offline, setOffline] = useState(false);
	const [choice, setChoice] = useState<'local' | 'remote'>();
	useEffect(() => {
		const controller = new AbortController();
		arcadeApi
			.treasure(controller.signal)
			.then((data) => {
				if (controller.signal.aborted) return;
				const empty =
					!local.run && !local.stars.some(Boolean) && !local.coins.some((c) => c.length);
				const same =
					JSON.stringify(snapshot(local)) ===
					JSON.stringify(snapshot(restore(data, local)));
				if (!data.version || same) setChoice('local');
				else if (empty) setChoice('remote');
				setRemote(data);
			})
			.catch(() => {
				if (!controller.signal.aborted) setOffline(true);
			});
		return () => controller.abort();
	}, [local]);
	if (remote && choice)
		return (
			<Adventure
				storageKey={storageKey}
				initial={choice === 'remote' ? restore(remote, local) : local}
				version={remote.version}
			/>
		);
	return (
		<main className="ti">
			<section className="ti-card">
				{offline ? (
					<>
						<p>Chưa tải được tiến độ trên máy chủ.</p>
						<button onClick={() => window.location.reload()}>Thử lại</button>
					</>
				) : remote ? (
					<>
						<h2>Chọn tiến độ</h2>
						<p>
							Hai bản lưu khác nhau. Khi chơi tiếp, bản đã chọn sẽ thay thế bản kia.
						</p>
						<button onClick={() => setChoice('remote')}>
							Máy chủ · {remote.stars.filter(Boolean).length}/5 đảo ·{' '}
							{remote.coins.flat().length} xu
							<span className="block">{checkpointLabel(remote.run)}</span>
						</button>
						<button onClick={() => setChoice('local')}>
							Máy này · {local.stars.filter(Boolean).length}/5 đảo ·{' '}
							{local.coins.flat().length} xu
							<span className="block">{checkpointLabel(local.run)}</span>
						</button>
					</>
				) : (
					<p>Đang tải tiến độ…</p>
				)}
				<Link to={APP_ROUTES.arcade}>Về Arcade</Link>
			</section>
		</main>
	);
}

function Adventure({
	storageKey,
	initial,
	version,
}: {
	storageKey: string;
	initial?: Save;
	version?: number;
}) {
	const [save] = useState(() => initial ?? read(storageKey));
	const [status, setStatus] = useState<'saving' | 'saved' | 'failed'>();
	const [write] = useState(() =>
		version === undefined ? undefined : createWriter(version, setStatus),
	);
	const [sound] = useState(() => new Soundtrack(save.options));
	const [input] = useState(controls);
	const [selectedIsland, selectIsland] = useState<number>();
	const [screen, set] = useState<Screen>('menu');
	const [back, setBack] = useState<Screen>('menu');
	const [playing, setPlaying] = useState<Run>();
	const [hud, setHud] = useState<Hud>();
	const [temporary, setTemporary] = useState(false);
	const [, refresh] = useState(0);
	const viewport = useRef<HTMLDivElement>(null);
	const game = useRef<ReturnType<typeof mount> | undefined>(undefined);
	const root = useRef<HTMLElement>(null);
	const last = useRef(0);
	const opt = save.options;
	function persist(sync = true) {
		if (sync) void write?.(save);
		try {
			localStorage.setItem(storageKey, JSON.stringify(save));
		} catch {
			setTemporary(true);
		}
		refresh((v) => v + 1);
	}
	function launch(run: Run) {
		save.run = run;
		save.coins[run.level] = run.coins;
		last.current = run.level;
		persist();
		setHud(undefined);
		setPlaying(run);
		set('play');
		sound.play(run.level);
	}
	function begin(i: number) {
		if (save.run?.level === i) {
			launch(save.run);
			return;
		}
		if (
			save.run &&
			!window.confirm('Rời màn đang chơi? Bạn sẽ giữ sao và xu, nhưng mất mốc đang chơi.')
		)
			return;
		launch({ ...start(i), coins: save.coins[i] });
	}
	function menu(to: Screen) {
		sound.stop();
		setPlaying(undefined);
		set(to);
	}
	function pause(to: Screen = 'pause') {
		Object.assign(input, controls(), { paused: true });

		sound.stop();
		set(to);
	}
	function resume() {
		input.paused = false;
		sound.play(last.current);
		set('play');
	}
	useEffect(() => () => sound.destroy(), [sound]);
	useEffect(() => {
		if (!playing || !viewport.current) return;
		const run = playing;
		Object.assign(input, controls());
		let active = true;
		let instance: ReturnType<typeof mount>;
		try {
			instance = mount(viewport.current, {
				run,
				controls: input,
				options: opt,
				audio: sound,
				hud: setHud,
				save: persist,
				error: () => {
					if (active) menu('error');
				},
				finish: () => {
					if (!active) return;
					complete(save, run);
					persist();
					menu(run.level === 4 ? 'dig' : 'complete');
				},
			});
		} catch {
			menu('error');
			return;
		}
		game.current = instance;
		function lost(e: Event) {
			e.preventDefault();
			if (active) menu('error');
		}
		instance.canvas?.addEventListener('webglcontextlost', lost);
		return () => {
			active = false;
			instance.canvas?.removeEventListener('webglcontextlost', lost);
			instance.destroy(true);
			game.current = undefined;
		};
		// One Phaser instance per run. HUD changes must not remount its world.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [playing]);
	useEffect(() => {
		const scene = game.current?.scene.getScene('island');
		if (scene?.sys?.isActive() && screen !== 'play') scene.scene.pause();
		if (scene?.sys?.isPaused() && screen === 'play') scene.scene.resume();
		function blur() {
			if (screen === 'play') pause();
		}
		function hidden() {
			if (document.hidden) blur();
		}
		function key(e: KeyboardEvent) {
			if (e.repeat) return;
			if (e.key === 'Escape') {
				if (screen === 'play') pause();
				else if (screen === 'pause') resume();
				else if (screen === 'settings') set(back);
				else if (screen === 'new') set('menu');
				else if (screen === 'map') set(playing ? 'pause' : 'menu');
			}
			if (e.code === 'KeyM' && screen === 'play') pause('map');
		}
		window.addEventListener('blur', blur);
		window.addEventListener('keydown', key);
		document.addEventListener('visibilitychange', hidden);
		return () => {
			window.removeEventListener('blur', blur);
			window.removeEventListener('keydown', key);
			document.removeEventListener('visibilitychange', hidden);
		};
	});
	function change<K extends keyof Options>(k: K, value: Options[K]) {
		opt[k] = value;
		persist(false);
	}
	useEffect(() => {
		if (screen === 'play') return;
		const panel = root.current?.querySelector<HTMLElement>('.ti-card, .ti-title');
		panel?.focus({ preventScroll: true });
		panel?.scrollTo(0, 0);
	}, [screen]);
	const i = last.current;
	const finished = save.stars.filter(Boolean).length;
	const island =
		selectedIsland ??
		playing?.level ??
		save.run?.level ??
		Math.min(finished, levels.length - 1);
	return (
		<main className={'ti' + (opt.motion ? '' : ' still')} ref={root} lang="vi">
			{playing && <div className="ti-world" ref={viewport} />}
			{screen !== 'play' && <div className="ti-shade" />}
			{screen === 'menu' && (
				<>
					<nav className="ti-nav">
						<Link to={version !== undefined ? APP_ROUTES.arcade : '/'}>← QuizMate</Link>
						{version === undefined && (
							<Link to={APP_ROUTES.arcadePrototype + '/classic'}>Bản cổ điển</Link>
						)}
						<button
							onClick={() => void root.current?.requestFullscreen?.().catch(() => {})}
						>
							Toàn màn hình
						</button>
					</nav>
					<div className="ti-title" tabIndex={-1}>
						<small>QUIZMATE &nbsp; ✦ &nbsp; ARCADE</small>
						<h1>
							Treasure
							<br />
							<em>Island</em>
						</h1>
						{save.run && (
							<button className="gold" onClick={() => begin(save.run!.level)}>
								Tiếp tục · {pad(save.run.level)}
							</button>
						)}
						{finished > 0 && (
							<button onClick={() => set('map')}>
								Bản đồ kho báu · {finished}/5
							</button>
						)}
						<button
							className={save.run || finished ? '' : 'gold'}
							onClick={() => (finished || save.run ? set('new') : begin(0))}
						>
							Chơi mới
						</button>
						<button
							className="ti-medal settings"
							aria-label="Cài đặt"
							title="Cài đặt"
							onClick={() => {
								setBack('menu');
								set('settings');
							}}
						/>
					</div>
				</>
			)}
			{screen === 'play' && playing && (
				<>
					<Joystick input={input} />
					<div className="ti-hud">
						<button
							className="ti-medal chart"
							aria-label={'Bản đồ ' + finished + '/5'}
							title="Bản đồ (M)"
							onClick={() => pause('map')}
						>
							<b>{finished}/5</b>
						</button>
						<div className="ti-log">
							<div
								className="ti-seals"
								role="img"
								aria-label={playing.stage + ' trên 3 thử thách'}
							>
								{[0, 1, 2].map((n) => (
									<i
										key={n}
										className={
											(playing.solved?.includes(n) ?? n < playing.stage)
												? 'lit'
												: n === hud?.site
													? 'current'
													: ''
										}
									/>
								))}
							</div>
							<span
								key={playing.coins.length}
								className="ti-loot"
								aria-label={playing.coins.length + ' trên 3 xu'}
							>
								{playing.coins.length}/3
							</span>
						</div>
						<div className="ti-goal" aria-live="polite">
							{hud?.location && <small>{hud.location}</small>}
							<strong>{hud?.goal ?? 'Đang tải đảo…'}</strong>
							{hud?.progress && <span key={hud.progress}>{hud.progress}</span>}
							{hud?.carrying !== undefined && <span>Đang mang {hud.carrying}</span>}
						</div>
						<button
							className="ti-medal help"
							title="Gợi ý (H)"
							aria-label="Gợi ý"
							onClick={() => (input.hint = true)}
						/>
						<button
							className="ti-medal pause"
							title="Tạm dừng (Esc)"
							aria-label="Tạm dừng"
							onClick={() => pause()}
						/>
					</div>
					{hud?.hint && (
						<div key={hud.hint} className="ti-dialog" aria-live="polite">
							{hud.hint.replace(/^Vẹt • /, '')}
						</div>
					)}
					<div className="ti-foot">
						{(hud?.progress ||
							hud?.carrying !== undefined ||
							levels[i].puzzles[playing.stage]?.kind === 'push') && (
							<button
								className="ti-medal reset"
								title="Đặt lại câu đố (R)"
								aria-label="Đặt lại câu đố"
								onClick={() => (input.reset = true)}
							>
								<kbd>R</kbd>
							</button>
						)}
						{i >= 3 && (
							<button
								className="ti-medal dash"
								aria-label="Lướt"
								title="Lướt (Space)"
								onClick={() => (input.dash = true)}
								disabled={!!hud?.cooldown}
							>
								{hud?.cooldown || <kbd>Space</kbd>}
							</button>
						)}
						<button
							className="ti-medal hand"
							aria-label={hud?.action || 'Tương tác'}
							title={hud?.action || 'Tương tác'}
							disabled={!hud?.action}
							onClick={() => (input.act = true)}
						>
							<kbd>E</kbd>
						</button>
					</div>
				</>
			)}
			{screen !== 'play' && screen !== 'menu' && (
				<section
					className={screen === 'map' ? 'ti-card ti-atlas' : 'ti-card'}
					tabIndex={-1}
				>
					{screen === 'pause' && (
						<>
							<small>MÀN {pad(i)}</small>
							<h2>{levels[i].name}</h2>
							<p>{levels[i].skill}</p>
							<p>
								Di chuyển WASD / ↑↓←→ · Chạy Shift · Tương tác E · Gợi ý H · Đặt lại
								câu đố R · Bản đồ M
							</p>
							<button className="gold" onClick={resume}>
								Tiếp tục
							</button>
							<button onClick={() => set('map')}>Bản đồ</button>
							{playing && playing.stage < 3 && (
								<button
									onClick={() => {
										resume();
										input.reset = true;
									}}
								>
									Đặt lại câu đố
								</button>
							)}
							<button
								onClick={() => {
									setBack('pause');
									set('settings');
								}}
							>
								Cài đặt
							</button>
							<button onClick={() => menu('menu')}>Lưu và thoát</button>
						</>
					)}
					{screen === 'settings' && (
						<>
							<h2>Cài đặt</h2>
							{(
								[
									['music', 'Nhạc nền'],
									['ambient', 'Môi trường'],
									['sfx', 'Hiệu ứng'],
								] as const
							).map(([k, label]) => (
								<label key={k}>
									{label}
									<input
										type="range"
										min="0"
										max="100"
										value={opt[k]}
										onChange={(e) => change(k, +e.target.value)}
									/>
								</label>
							))}
							{(
								[
									['mute', 'Tắt tiếng'],
									['motion', 'Chuyển động'],
									['shake', 'Rung camera'],
								] as const
							).map(([k, label]) => (
								<label key={k}>
									{label}
									<input
										type="checkbox"
										checked={opt[k]}
										onChange={(e) => change(k, e.target.checked)}
									/>
								</label>
							))}
							<button onClick={() => set(back)}>Quay lại</button>
						</>
					)}
					{screen === 'new' && (
						<>
							<h2>Chơi lại từ đầu?</h2>
							<p>Toàn bộ sao, xu và mảnh bản đồ hiện tại sẽ bị xóa.</p>
							<button onClick={() => set('menu')}>Giữ tiến độ</button>
							<button
								onClick={() => {
									Object.assign(save, fresh(), { options: opt, run: undefined });
									begin(0);
								}}
							>
								Xóa và chơi mới
							</button>
						</>
					)}
					{screen === 'map' && (
						<>
							<small>
								{finished}/5 MẢNH · {save.coins.flat().length}/15 XU
							</small>
							<h2>Bản đồ kho báu</h2>
							<div className="ti-islands">
								<div className="ti-map">
									{levels.map((l, n) => (
										<button
											key={l.name}
											disabled={n > 0 && !save.stars[n - 1]}
											aria-pressed={n === island}
											onClick={() => selectIsland(n)}
										>
											<strong>{pad(n)}</strong> {l.name}{' '}
											<span>{stars(save.stars[n])}</span>
										</button>
									))}
								</div>
								<aside>
									<small>ĐẢO ĐANG CHỌN</small>
									<h3>{levels[island].name}</h3>
									<p>{levels[island].skill}</p>
									<strong>
										{stars(save.stars[island])} · {save.coins[island].length}/3
										xu
									</strong>
									<button
										className="gold"
										disabled={island > 0 && !save.stars[island - 1]}
										onClick={() =>
											playing?.level === island ? resume() : begin(island)
										}
									>
										{playing?.level === island ? 'Tiếp tục' : 'Vào đảo'}
									</button>
								</aside>
							</div>
							{finished === 5 && (
								<button
									className="gold"
									onClick={() => menu(save.ended ? 'ending' : 'dig')}
								>
									Kho báu
								</button>
							)}
							<button onClick={() => set(playing ? 'pause' : 'menu')}>
								Quay lại
							</button>
						</>
					)}
					{screen === 'complete' && (
						<>
							<small>ĐÃ TÌM THẤY MẢNH BẢN ĐỒ {pad(i)}</small>
							<h2>{levels[i].name}</h2>
							<IslandAchievements mask={save.stars[i]} />
							<button className="gold" onClick={() => begin(i + 1)}>
								Màn tiếp theo
							</button>
							<button onClick={() => begin(i)}>Chơi lại</button>
							<button onClick={() => set('map')}>Bản đồ</button>
							{playing && playing.stage < 3 && (
								<button
									onClick={() => {
										resume();
										input.reset = true;
									}}
								>
									Đặt lại câu đố
								</button>
							)}
						</>
					)}
					{screen === 'dig' && (
						<>
							<h2>Đã ghép đủ bản đồ!</h2>
							<p>Đào tại dấu X bên bờ biển.</p>
							<div className="ti-dig">
								{levels.map((l, n) => (
									<span
										key={l.name}
										style={{ backgroundPosition: n * 25 + '% center' }}
									/>
								))}
								<button
									aria-label="Đào kho báu"
									onClick={() => {
										save.ended = true;
										persist();
										set('ending');
									}}
								>
									X
								</button>
							</div>
						</>
					)}
					{screen === 'ending' && (
						<>
							<small>KHO BÁU HUYỀN THOẠI</small>
							<h2>Chinh phục đảo vàng!</h2>
							<div className="ti-chest" />
							<p>
								{save.stars.reduce((n, v) => n + stars(v).split('★').length - 1, 0)}
								/15 sao · {save.coins.flat().length}/15 xu
							</p>
							<button onClick={() => set('map')}>Khám phá lại</button>
							<button onClick={() => set('menu')}>Về menu</button>
						</>
					)}
					{screen === 'error' && (
						<>
							<h2>Chưa thể mở đảo</h2>
							<p>
								Kiểm tra kết nối hoặc khả năng hiển thị đồ họa rồi thử lại từ mốc đã
								lưu.
							</p>
							<button onClick={() => set('menu')}>Về menu</button>
						</>
					)}
				</section>
			)}
			{status === 'failed' && (
				<aside role="alert">
					Chưa đồng bộ.{' '}
					{temporary ? 'Không lưu được trên máy.' : 'Bản trên máy được giữ.'}{' '}
					<button onClick={() => window.location.reload()}>Tải lại để đồng bộ</button>
				</aside>
			)}
			{status === 'saving' && !temporary && <aside>Đang lưu…</aside>}
			{temporary && status !== 'failed' && (
				<aside>
					{version === undefined
						? 'Không thể lưu trên thiết bị. Tiến độ chỉ giữ trong phiên này.'
						: 'Không lưu được bản cục bộ.'}
				</aside>
			)}
		</main>
	);
}
