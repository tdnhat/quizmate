import Phaser from 'phaser';
import { forestSites, levels, objective, rules, solution, type Options, type Run } from './island';
import type { Soundtrack } from './audio';
const T = 64,
	at = (i: number) => T * (i + 0.5);
const sites = [
	[5, 16, 'Nhà gỗ'],
	[6, 6, 'Rừng dừa'],
	[25, 16, 'Bệ đá'],
] as const;
type Point = { x: number; y: number };
const distance = Phaser.Math.Distance.BetweenPoints;
export interface Hud {
	goal: string;
	location?: string;
	site?: number;
	action: string;
	hint: string;
	progress: string;
	cooldown: number;
	carrying?: number;
}
export interface Controls {
	x: number;
	y: number;
	running: boolean;
	dash: boolean;
	act: boolean;
	reset: boolean;
	hint: boolean;
	paused: boolean;
}
export function controls(): Controls {
	return {
		x: 0,
		y: 0,
		running: false,
		dash: false,
		act: false,
		reset: false,
		hint: false,
		paused: false,
	};
}
export interface Session {
	practice?: {
		choices: { id: number; text: string }[];
		slots: number;
		draft: (ids: number[]) => void;
	};
	run: Run;
	options: Options;
	controls: Controls;
	audio: Soundtrack;
	save: () => void;
	finish: () => void;
	hud: (data: Hud) => void;
	error: () => void;
}
type Target = {
	chest: boolean;
	sprite: Phaser.GameObjects.Container;
	name: string;
	use: () => void;
};
type Guard = {
	sprite: Phaser.GameObjects.Image;
	home: Point;
	state: 'patrol' | 'notice' | 'chase' | 'search' | 'return';
	until: number;
	side: number;
	mark: Phaser.GameObjects.Text;
};
export class Island extends Phaser.Scene {
	private hero!: Phaser.Physics.Arcade.Sprite;
	private barriers!: Phaser.Physics.Arcade.StaticGroup;
	private gate?: Phaser.GameObjects.Rectangle;
	private obstacles = new Map<Phaser.GameObjects.Rectangle, Phaser.Geom.Rectangle>();
	private targets: Target[] = [];
	private pieces: Phaser.GameObjects.GameObject[] = [];
	private guards: Guard[] = [];
	private traps: Phaser.GameObjects.Arc[] = [];
	private keys!: Record<string, Phaser.Input.Keyboard.Key>;
	private selected: number[] = [];
	private held?: number;
	private carried?: Phaser.GameObjects.Container;
	private poseUntil = 0;
	private message = '';
	private expires = 0;
	private immune = 0;
	private dashUntil = 0;
	private ready = 0;
	private stepAt = 0;
	private face = 0;
	private walk = 0;
	private lastHud = '';
	private clock = 0;
	private heldArt!: Phaser.GameObjects.Image;
	private pointer!: Phaser.GameObjects.Text;
	private prompt!: Phaser.GameObjects.Text;
	private failed = false;
	private done = false;
	private pathLane?: number;
	constructor(private s: Session) {
		super('island');
	}
	private get run() {
		return this.s.run;
	}
	private get level() {
		return levels[this.run.level];
	}
	private zone = 0;
	private picks: number[][] = [[], [], []];
	private get forest() {
		return !this.s.practice && this.run.level === 1;
	}
	private get beach() {
		return !this.s.practice && this.run.level === 0;
	}
	private get puzzleIndex() {
		return this.beach && this.run.stage < 3 ? this.zone : this.run.stage;
	}
	private focusBeach() {
		if (this.run.stage === 3) return;
		let best = Infinity;
		sites.forEach(([x, y], i) => {
			if (this.run.solved?.includes(i)) return;
			const d = distance(this.hero, { x: at(x), y: at(y) });
			if (d < best) {
				this.zone = i;
				best = d;
			}
		});
		this.selected = this.picks[this.zone];
	}
	private beachLandscape() {
		this.run.solved ??= [0, 1, 2].slice(0, this.run.stage);
		this.add
			.image(at(15), at(11), 'river')
			.setAngle(90)
			.setDisplaySize(96, 29 * T)
			.setDepth(2);
		for (const col of [5, 25]) this.bridge(col);
		if (this.run.stage) this.bridge(15);
		else this.shortcut = this.block(at(15), at(11), 3 * T, T);
		for (const x of [13, 17]) this.prop(at(x), at(5) + 20, 4, 110);
		// Leave a straight approach to the western bridge.
		const hutX = at(2.5);
		// Broken timber hut on the western shore.
		const hut = this.add.graphics().setPosition(hutX, at(13)).setDepth(at(13));
		this.block(hutX, at(13), 144, 56);
		hut.fillStyle(0x543329).fillRoundedRect(-76, -72, 152, 99, 8);
		for (let i = 0; i < 7; i++)
			if (i !== 3)
				hut.fillStyle(i % 2 ? 0xba6737 : 0xde9551).fillRect(-71 + i * 21, -65, 17, 86);
		hut.fillStyle(0x693526).fillTriangle(-103, -48, 0, -134, 103, -48);
		hut.fillStyle(0xe57534).fillTriangle(-88, -56, 0, -128, 88, -56);
		for (let j = 0; j < 3; j++)
			hut.fillStyle(0xffb444).fillRoundedRect(-83 + j * 25, -65 - j * 21, 166 - j * 50, 8, 4);
		this.prop(hutX - T, at(13) + 30, 6, 68);
		this.prop(hutX + T, at(13) + 25, 5, 48);
		// Keep the interaction radius reachable from the front of each chest.
		for (const col of [15, 28]) this.block(at(col), at(3) - 12, 80, 88);
		for (const x of [20, 22, 24, 26]) this.prop(at(x), at(3), 1, 126);
	}
	private shortcut?: Phaser.GameObjects.Rectangle;
	private bridge(col: number) {
		const g = this.add.graphics().setDepth(4).setPosition(at(col), at(11));
		for (let j = -4; j <= 4; j++) {
			g.fillStyle(0x59301f).fillRoundedRect(-96, j * 16 - 8, 192, 17, 4);
			g.fillStyle(j % 2 ? 0xc17a3f : 0xe9a65b).fillRoundedRect(-94, j * 16 - 7, 188, 13, 3);
			for (const side of [-1, 1]) g.fillStyle(0x653722).fillCircle(side * 84, j * 16, 3);
		}
	}
	// Flood from the objective once per change of site or unlocked passage.
	private navigation?: { key: string; next: Int32Array; walls: Phaser.Geom.Rectangle[] };
	private islandDestination() {
		const site = forestSites[this.run.stage];
		const [col, row] = this.forest
			? site
				? [site.x, site.y]
				: [4, 5]
			: this.puzzle
				? sites[this.zone]
				: [15, 4];
		const width = this.cameras.main.getBounds().width / T;
		const goal = row * width + col;
		const key = this.run.stage + '-' + goal;
		const point = (id: number) => ({ x: at(id % width), y: at(Math.floor(id / width)) });
		if (this.navigation?.key !== key) {
			const height = this.cameras.main.getBounds().height / T;
			const next = new Int32Array(width * height).fill(-1);
			// Allow space for the player's feet when cutting corners.
			const walls = Array.from(this.obstacles.values(), (r) =>
				Phaser.Geom.Rectangle.Inflate(Phaser.Geom.Rectangle.Clone(r), 18, 19),
			);
			const queue = [goal];
			next[goal] = goal;
			for (let i = 0; i < queue.length; i++) {
				const id = queue[i];
				for (const n of [id - width, id + width, id - 1, id + 1]) {
					if (next[n] !== -1 || Math.abs((id % width) - (n % width)) > 1) continue;
					const { x, y } = point(n);
					if (walls.some((r) => r.contains(x, y))) continue;
					next[n] = id;
					queue.push(n);
				}
			}
			this.navigation = { key, next, walls };
		}
		const { next, walls } = this.navigation;
		const h = this.hero;
		let id = Math.floor(h.y / T) * width + Math.floor(h.x / T);
		if (next[id] === -1) return;
		// Aim at the furthest visible waypoint along the route, never through a wall.
		let waypoint = point(id);
		const ray = new Phaser.Geom.Line(h.x, h.y);
		while (id !== goal) {
			id = next[id];
			const candidate = point(id);
			ray.setTo(h.x, h.y, candidate.x, candidate.y);
			if (walls.some((r) => Phaser.Geom.Intersects.LineToRectangle(ray, r))) break;
			waypoint = candidate;
		}
		if (id === goal && distance(h, point(goal)) < (this.puzzle ? 180 : 60)) return;
		return waypoint;
	}
	private buildBeach() {
		if (this.run.stage > 0 && this.shortcut) {
			this.obstacles.delete(this.shortcut);
			this.shortcut.destroy();
			this.shortcut = undefined;
			this.bridge(15);
		}
		this.focusBeach();
		this.target(14, 17, 'Hỏi Vẹt', 12, () =>
			this.run.stage === 3
				? this.say('Qua cầu giữa rồi đi thẳng về phía bắc!')
				: this.run.stage
					? this.hint()
					: this.say(
							'Nhà gỗ phía tây, bệ đá phía đông, rừng bên kia sông. Giải một câu để mở cầu giữa!',
							6000,
						),
		);
		this.target(25, 9, 'Đọc dấu khắc', 11, () =>
			this.say('Từ cầu đông, đi về phía bắc rồi men theo hàng cây để tìm rương phụ.'),
		);
		this.target(
			28,
			3,
			this.run.coins.includes(2) ? 'Rương trống' : 'Mở rương phụ',
			this.run.coins.includes(2) ? 9 : 8,
			() => {
				if (this.run.coins.includes(2)) return this.say('Bạn đã lấy xu ở đây.');
				this.run.coins.push(2);
				this.s.audio.effect('get');
				this.sparkle(at(28), at(3));
				this.s.save();
				this.build();
				this.say('Tìm thấy xu bí mật!');
			},
		);
		if (this.run.stage === 3) return;
		this.gate = this.block(at(15), at(5), 3 * T, T);
		this.pieces.push(
			this.add
				.image(at(15), at(5), 'seal')
				.setDisplaySize(78, 195)
				.setAngle(90)
				.setDepth(at(5)),
		);
		sites.forEach(([x, y, name], i) => {
			const solved = this.run.solved?.includes(i);
			this.pieces.push(this.label(at(x), at(y) - 44, name + (solved ? ' ✓' : ''), 17));
			if (solved) return;
			const p = this.level.puzzles[i];
			p.values.forEach((value, k) => {
				const tile = this.target(
					x + (k % 2 ? 2 : -2),
					y + (k < 2 ? -1 : 1),
					i === 2 ? 'Chạm' : 'Nhặt',
					i === 2 ? 5 : 3,
					() => {
						this.zone = i;
						this.selected = this.picks[i];
						this.selected.push(value);
						this.s.audio.effect('get');
						this.sparkle(tile.x, tile.y);
						tile.setVisible(false);
						if (this.selected.length === solution(p).length) this.check();
					},
					value,
				);
				tile.setVisible(!this.picks[i].includes(value));
			});
		});
	}
	private get puzzle() {
		return this.level.puzzles[this.puzzleIndex];
	}
	private get origin() {
		return this.beach || this.forest ? 0 : this.run.stage * 13;
	}
	preload() {
		this.load.setPath('/treasure/');
		this.load.on('loaderror', () => {
			this.failed = true;
			this.s.error();
		});
		for (const key of ['props', 'player']) this.load.atlas(key, key + '.png', key + '.json');
		this.load.image('coast', 'land-' + this.run.level + '.webp');
		if (this.beach || this.level.puzzles.some((p) => p.kind === 'path'))
			this.load.image('river', 'river.webp');
		this.load.svg('seal', 'seal.svg');
		this.load.svg('gem', 'gem.svg');
		this.load.tilemapTiledJSON(
			'island',
			this.forest
				? 'forest.json'
				: this.beach
					? 'beach.json'
					: 'level-' + this.run.level + '.json',
		);
	}
	private prop(x: number, y: number, frame: number, size: number) {
		const img = this.add.image(x, y, 'props', String(frame)).setOrigin(0.5, 0.85).setDepth(y);
		img.setScale(size / Math.max(img.width, img.height));
		return img;
	}
	private label(x: number, y: number, text: string, size = 19) {
		return this.add
			.text(x, y, text, {
				fontFamily: 'Arial',
				fontSize: size + 'px',
				fontStyle: 'bold',
				color: '#fff6ca',
				stroke: '#34254a',
				strokeThickness: 5,
				align: 'center',
			})
			.setOrigin(0.5)
			.setDepth(1600);
	}
	private block(x: number, y: number, w: number, h: number) {
		const b = this.add.rectangle(x, y, w, h, 0, 0);
		this.barriers.add(b);
		this.obstacles.set(b, new Phaser.Geom.Rectangle(x - w / 2, y - h / 2, w, h));
		return b;
	}
	create() {
		if (this.failed) return;
		this.barriers = this.physics.add.staticGroup();
		const map = this.make.tilemap({ key: 'island' });
		const terrain = this.add.graphics();
		const width = map.widthInPixels,
			height = map.heightInPixels;
		this.cameras.main.setBackgroundColor(this.level.water);
		this.add.image(0, 0, 'coast').setOrigin(0).setDisplaySize(width, height).setDepth(-2);
		const tile = (col: number, row: number, layer: number) =>
			map.layers[layer].data[row][col].index;
		for (const side of [1, -1]) {
			const edge = side === 1 ? 0 : width;
			for (const [offset, color] of [
				[60, 0xffefbe],
				[54, 0x75dbcb],
				[43, Phaser.Display.Color.HexStringToColor(this.level.water).color],
			]) {
				terrain.fillStyle(color).beginPath().moveTo(edge, 0);
				for (let y = 0; y <= height; y += 4)
					terrain.lineTo(
						edge + side * (offset + Math.sin(y / 65) * 9 + Math.sin(y / 23) * 3),
						y,
					);
				terrain.lineTo(edge, height).closePath().fillPath();
			}
		}
		for (let j = 0; j < map.height; j++)
			for (let i = 0; i < map.width; i++) {
				const x = at(i),
					y = at(j);
				if (tile(i, j, 2) > 0) this.block(x, y, T, T);
				if (tile(i, j, 0) === 1) {
					if (i === 0 || i === map.width - 1) {
						if ([2, 4, 12, 13].includes(j))
							this.prop(
								x,
								y + 28,
								j === 12 ? 5 : this.level.tree,
								j === 4 ? 156 : 118,
							).setFlipX(j % 2 === 0);
					} else if (i % 3 === 0 && this.s.options.motion) {
						const foam = this.add
							.arc(x, y, 12, 25, 155, false, 0, 0)
							.setStrokeStyle(2, 0xe9ffff, 0.55);
						this.tweens.add({
							targets: foam,
							x: x + 11,
							alpha: 0.12,
							duration: 1300 + i * 12,
							yoyo: true,
							repeat: -1,
						});
					}
					continue;
				}
				if (tile(i, j, 1) > 0)
					this.prop(
						x,
						y,
						this.run.level === 0 ? 7 : this.run.level === 3 ? 3 : 6,
						27,
					).setDepth(1);
				const fg = tile(i, j, 3);
				if (fg > 0) {
					terrain.fillStyle(0x163542, 0.2).fillEllipse(x, y + 15, 70, 30);
					const tree = this.prop(
						x,
						y + 22,
						fg === 5 || (i % 13 === 0 && j % 3 === 1) ? 5 : this.level.tree,
						fg === 5 ? 81 : 108 + ((i * 7 + j * 17) % 38),
					);
					tree.setFlipX((j + i) % 2 === 0);
					this.prop(x - 26, y + 31, this.run.level === 3 ? 3 : 6, 48).setDepth(y + 23);
					if (this.s.options.motion && fg === 4 && this.run.level < 3)
						this.tweens.add({
							targets: tree,
							angle: 2,
							yoyo: true,
							repeat: -1,
							duration: 1440 + j * 65,
						});
				}
			}
		if (this.beach) this.beachLandscape();
		else if (this.forest) this.forestLandscape();
		else this.landscape();
		// Bake only the static coast and shadows. Split for older 2048px texture limits.
		for (let x = 0; x < width; x += 1536) {
			const key = 'shore-' + x;
			const slice = Math.min(1536, width - x);
			terrain.setScrollFactor(0).setPosition(-x, 0);
			terrain.generateTexture(key, slice, height);
			this.add.image(x, 0, key).setOrigin(0).setDepth(-1);
		}
		terrain.destroy();
		this.heldArt = this.add.image(0, 0, 'gem').setDisplaySize(34, 34).setVisible(false);
		this.pointer = this.label(0, 0, '➜', 22).setColor('#ffd652');
		this.prompt = this.label(0, 0, '', 16)
			.setColor('#ffeb9a')
			.setStroke('#402137', 6)
			.setShadow(0, 2, '#401a20', 2, true, true)
			.setPadding(10, 4)
			.setResolution(2);
		this.hero = this.physics.add
			.sprite(at(2), at(8), 'player', '1')
			.setOrigin(0.5, 0.82)
			.setDisplaySize(52, 88);
		this.hero.setSize(112, 95).setOffset(28, 188);
		this.physics.add.collider(this.hero, this.barriers);
		this.keys = this.input.keyboard!.addKeys(
			'W,A,S,D,UP,DOWN,LEFT,RIGHT,SHIFT,E,SPACE,R,H,ENTER',
			!this.s.practice,
		) as typeof this.keys;
		const camera = this.cameras.main;
		camera.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
		const resize = () =>
			camera.setZoom(
				Phaser.Math.Clamp(
					Math.min(this.scale.width / 680, this.scale.height / 617),
					this.scale.height > this.scale.width ? 0.94 : 0.52,
					1.65,
				),
			);
		resize();
		this.scale.on('resize', resize);
		this.events.once('shutdown', () => this.scale.off('resize', resize));
		this.respawn(false);
		camera.startFollow(
			this.hero,
			true,
			this.s.options.motion ? 0.16 : 1,
			this.s.options.motion ? 0.16 : 1,
		);
		const shadow = this.add.ellipse(0, 0, 46, 15, 0x143642, 0.22);
		this.events.on('postupdate', () =>
			shadow.setPosition(this.hero.x, this.hero.y + 5).setDepth(this.hero.y - 1),
		);
		for (let i = 0; i < 3; i++) {
			if (this.beach && i === 2) continue;
			const x = this.forest
					? at([2, 28, 28][i])
					: this.beach
						? at(i ? 2 : 28)
						: at(13 * i + [11, 4, 10][i]),
				y = this.forest
					? at([17, 12, 3][i])
					: this.beach
						? at(i ? 3 : 18)
						: at([13, 2, 2][i]);
			if (!this.s.practice && !this.run.coins.includes(i)) {
				const coin = this.prop(x, y, 10, 39);
				coin.setName('coin' + i);
				if (this.s.options.motion)
					this.tweens.add({
						targets: coin,
						y: y - 9,
						duration: 580,
						yoyo: true,
						repeat: -1,
					});
			}
			if (this.run.level >= 2) {
				const home = { x: at(i * 13 + 5), y: at(8) };
				this.guards.push({
					sprite: this.prop(home.x, home.y, this.run.level === 2 ? 13 : 14, 54),
					home,
					state: 'patrol',
					until: 0,
					side: 1,
					mark: this.label(home.x, home.y, ''),
				});
			}
			if (this.run.level >= 3)
				this.traps.push(
					this.add
						.circle(at(i * 13 + 11), at(8), 43, 0xd74c39, 0.28)
						.setStrokeStyle(3, 0xffdf75)
						.setDepth(3),
				);
		}
		this.build();
		if (this.run.stage === 0)
			this.say(this.s.practice ? 'Đi tới ngọc rồi nhấn E để nhặt.' : this.level.skill, 4800);
		else this.say('Tiếp tục • ' + this.level.name, 2100);
	}
	private forestGates = new Map<
		number,
		{ wall: Phaser.GameObjects.Rectangle; seal: Phaser.GameObjects.Image }
	>();
	private forestLandscape() {
		this.block(at(4), at(4) - 12, 80, 88);
		forestSites.forEach(({ x, y, name, gateX, gateY, horizontal }, i) => {
			this.label(at(x), at(y) - 86, name, 17);
			if (i < this.run.stage) return;
			const w = horizontal ? 3 * T : T,
				h = horizontal ? T : 3 * T;
			const wall = this.block(at(gateX), at(gateY), w, h);
			const seal = this.add
				.image(wall.x, wall.y, 'seal')
				.setDisplaySize(78, 195)
				.setAngle(horizontal ? 90 : 0)
				.setDepth(wall.y);
			this.forestGates.set(i, { wall, seal });
		});
	}
	private openForestGates() {
		for (const [i, { wall, seal }] of this.forestGates) {
			if (i >= this.run.stage) continue;
			this.obstacles.delete(wall);
			wall.destroy();
			seal.destroy();
			this.forestGates.delete(i);
		}
	}
	private buildForest() {
		const { x, y } = forestSites[this.run.stage];
		const p = this.puzzle;
		const push = p.kind === 'push';
		const count = solution(p).length;
		this.target(x - 1.6, y, 'Hỏi Vẹt', 12, () => this.hint());
		if (push)
			this.target(x, y, 'Kích hoạt', 4, () => {
				if (this.selected.length !== count)
					return this.say('Cần đủ ' + count + ' bệ sáng.');
				this.check();
			});
		p.values.forEach((n, i) => {
			const col = x + (i % 2 ? 2 : -2),
				row = y + (i < 2 ? -1 : 2);
			const plate = this.add
				.ellipse(at(col), at(row - (push ? 1 : 0)), 68, 32, 0x563e35)
				.setStrokeStyle(4, 0xffd97b)
				.setDepth(4);
			this.pieces.push(plate);
			const stone = this.target(
				col,
				row,
				push ? 'Đẩy / kéo' : 'Kích hoạt',
				5,
				() => {
					const pressed = this.selected.includes(n);
					if (!pressed && this.selected.length === count)
						return this.say('Kéo một đá về trước khi đẩy đá khác.');
					if (pressed) this.selected = this.selected.filter((v) => v !== n);
					else this.selected.push(n);
					plate
						.setFillStyle(pressed ? 0x563e35 : 0x18bc9a)
						.setStrokeStyle(4, pressed ? 0xffd97b : 0xbafff2);
					this.sparkle(stone.x, stone.y);
					this.s.audio.effect('get');
					if (!push) {
						stone.setVisible(false);
						if (this.selected.length === count) this.check();
						return;
					}
					const to = at(row - (pressed ? 0 : 1));
					this.tweens.killTweensOf(stone);
					this.tweens.add({
						targets: stone,
						y: to,
						duration: this.s.options.motion ? 195 : 0,
						ease: 'Sine.easeOut',
					});
					stone.setDepth(to);
					if (this.selected.length === count)
						this.say('Hai bệ đã sáng. Kích hoạt cột đá ở giữa.');
				},
				n,
			);
		});
	}
	private landscape() {
		for (let stage = 0; stage < 3; stage++) {
			const base = stage * 13;
			for (const row of [1, 14]) {
				for (let k = 0; k < 12; k++) {
					const x = at(base + k + 1),
						y = at(row) + Math.sin(x) * 12;
					if (k % 4 === 1) continue;
					const tall = k % 3 === 0;
					this.prop(
						x,
						y + 32,
						tall ? this.level.tree : this.run.level === 3 ? 3 : 6,
						tall ? 116 : 61,
					)
						.setDepth(2)
						.setFlipX(k % 2 === 0);
				}
			}
			this.prop(at(base + 2), at(10), 15, 64);
			for (const [col, row, frame, size] of [
				[1, 5, 6, 62],
				[2, 11, 6, 55],
				[11, 5, 6, 65],
				[10, 6, 7, 38],
				[6, 9, 7, 34],
				[12, 10, 5, 66],
			]) {
				if (frame === 7 && this.run.level !== 0) continue;
				this.prop(at(base + col), at(row), this.run.level === 3 ? 3 : frame, size).setDepth(
					1,
				);
			}
			for (const row of [2, 13]) {
				for (const col of [2, 6, 8, 12]) {
					const x = at(base + col),
						y = at(row);
					const frame = col === 6 ? this.level.tree : this.run.level === 0 ? 7 : 6;
					this.prop(x, y, frame, col === 6 ? 84 : 48).setDepth(2);
				}
			}
		}
		if (this.s.options.motion) {
			for (let n = 0; n < 42; n++) {
				const x = at(1 + ((n * 17) % 41)),
					y = at(2 + (n % 12));
				const dust = this.add.circle(x, y, (n % 2) + 2, 0xfff5b1, 0.6).setDepth(1100);
				this.tweens.add({
					targets: dust,
					x: x + 30,
					y: y - 43,
					alpha: 0.08,
					duration: 1800 + n * 47,
					repeat: -1,
					yoyo: true,
				});
			}
		}
	}
	private respawn(hit = true) {
		this.hero
			.setPosition(
				this.forest
					? at([15, 21, 15, 7][this.run.stage])
					: this.beach
						? at(15)
						: at(this.origin + 2),
				this.forest ? at([15, 15, 8, 5][this.run.stage]) : this.beach ? at(17) : at(8),
			)
			.setVelocity(0);
		this.immune = this.clock + 2200;
		this.dashUntil = 0;
		this.pathLane = undefined;
		if (hit) {
			this.s.audio.effect('fail');
			this.say('Quay lại cờ mốc. Các câu đã giải vẫn được giữ.');
			this.shake();
		}
	}
	private shake() {
		if (this.s.options.motion && this.s.options.shake) this.cameras.main.shake(140, 0.005);
	}
	private say(text: string, ms = 3700) {
		this.message = text;
		this.expires = this.clock + Math.max(ms, Math.min(8500, 900 + text.length * 52));
	}
	private sparkle(x: number, y: number) {
		if (!this.s.options.motion) return;
		for (let i = 0; i < 9; i++) {
			const star = this.add.star(x, y, 4, 3, 9, 0xfff89a).setDepth(2000);
			this.tweens.add({
				targets: star,
				x: x + 55 * Math.cos(i * 0.7),
				y: y + 55 * Math.sin(i * 0.7) - 20,
				alpha: 0,
				duration: 500,
				onComplete: () => star.destroy(),
			});
		}
	}
	private target(
		col: number,
		row: number,
		name: string,
		frame: number,
		use: () => void,
		value?: number,
	) {
		const x = at(this.origin + col),
			y = at(row);
		const art =
			value !== undefined && frame === 3
				? this.add.image(0, -26, 'gem').setDisplaySize(62, 62)
				: this.prop(0, 0, frame, value ? 75 : 72);
		if (frame === 12 && this.s.options.motion)
			this.tweens.add({ targets: art, y: -7, duration: 650, yoyo: true, repeat: -1 });
		const group = this.add.container(x, y, [art]).setDepth(y);
		if (value !== undefined) {
			const label = this.label(0, frame === 3 ? -25 : -19, String(value), 25);
			group.add(label);
			if (frame === 3 && this.s.options.motion)
				this.tweens.add({
					targets: [art, label],
					y: '-=6',
					duration: 850 + col * 18,
					yoyo: true,
					repeat: -1,
				});
		}
		this.targets.push({
			chest: frame === 8 || frame === 9,
			sprite: group,
			name: value ? name + ' ' + value : name,
			use,
		});
		this.pieces.push(group);
		return group;
	}
	private clearPuzzle() {
		this.pieces.forEach((p) => {
			if (p instanceof Phaser.GameObjects.Container) this.tweens.killTweensOf(p.list);
			this.tweens.killTweensOf(p);
			p.destroy();
		});
		this.pieces = [];
		this.targets = [];
		this.selected = [];
		this.held = undefined;
		this.carried = undefined;
		this.pathLane = undefined;
		if (this.gate) {
			this.obstacles.delete(this.gate);
			this.gate.destroy();
			this.gate = undefined;
		}
	}
	private buildPractice(practice: NonNullable<Session['practice']>) {
		const ids: number[] = [];
		practice.draft([]);
		practice.choices.forEach(({ id, text }, index) => {
			const gem = this.target(
				index % 2 ? 9 : 5,
				index < 2 ? 5 : 11,
				'Nhặt',
				3,
				() => {
					if (ids.length >= practice.slots) return;
					ids.push(id);
					gem.setVisible(false);
					this.sparkle(gem.x, gem.y);
					practice.draft([...ids]);
				},
				Number(text),
			);
		});
	}

	private build() {
		this.clearPuzzle();
		if (this.forest) this.openForestGates();
		if (this.run.stage === 3) {
			this.target(
				this.forest ? 4 : this.beach ? 15 : 2,
				this.forest ? 4 : this.beach ? 3 : 5,
				'Lấy mảnh bản đồ',
				8,
				() => {
					if (this.done) return;
					this.done = true;
					this.hero.setVelocity(0);
					const chest = this.targets[0].sprite.getAt(0) as Phaser.GameObjects.Image;
					chest.setFrame('9');
					this.s.audio.effect('win');
					this.sparkle(this.targets[0].sprite.x, this.targets[0].sprite.y);
					this.tweens.add({
						targets: this.hero,
						y: this.hero.y - 22,
						duration: 165,
						yoyo: true,
					});
					this.time.delayedCall(450, () => this.s.finish());
				},
			);
			if (this.beach) this.buildBeach();
			return;
		}
		if (this.forest) return this.buildForest();
		if (this.beach) return this.buildBeach();
		const p = this.puzzle,
			x = at(this.origin + 13);
		this.gate = this.block(x, at(7.5), 64, 256);
		const seal = this.add.image(x, at(7.5), 'seal').setDisplaySize(90, 260).setDepth(90);
		this.pieces.push(seal, this.prop(x, at(5) + 34, 4, 88), this.prop(x, at(10) + 22, 4, 92));
		if (this.s.options.motion)
			this.tweens.add({ targets: seal, alpha: 0.76, repeat: -1, yoyo: true, duration: 950 });
		if (this.s.practice) return this.buildPractice(this.s.practice);
		this.target(2.35, 6.5, 'Hỏi Vẹt', 12, () => this.hint());
		if (p.kind === 'path') {
			const center = at(this.origin + 8);
			const river = this.add
				.image(center, at(7.5), 'river')
				.setDisplaySize(T * 3.45, T * 15)
				.setDepth(3);
			const bridge = this.add.graphics().setDepth(4);
			this.pieces.push(river, bridge);
			p.values.forEach((n, i) => {
				const y = at(3 + 3 * i);
				bridge.fillStyle(0x281631, 0.42).fillRoundedRect(center - 118, y - 25, 236, 63, 6);
				for (const side of [-1, 1])
					bridge
						.fillStyle(0x5d311d)
						.fillRoundedRect(center - 122, y + side * 19, 244, 8, 4);
				for (let plank = 0; plank < 11; plank++) {
					const x = center - 115 + plank * 21,
						top = y - 29 + Math.sin(plank * 9) * 3;
					bridge.fillStyle(0x542b21).fillRoundedRect(x, top, 21, 61, 4);
					bridge
						.fillStyle(plank % 2 ? 0xbc6c37 : 0xe6994c)
						.fillRoundedRect(x + 1, top + 1, 18, 56, 3);
					bridge.fillStyle(0xffda82).fillRoundedRect(x + 3, top + 3, 14, 4, 2);
					for (const k of [10, 48])
						bridge.fillStyle(0x5a3527).fillCircle(x + 10, top + k, 2);
				}
				this.pieces.push(this.label(center - 79, y, String(n), 23).setResolution(2));
			});
			return;
		}
		if (p.kind === 'push' || p.kind === 'deliver') {
			this.pieces.push(
				this.label(
					at(this.origin + 11),
					at(6.65),
					p.kind === 'push' ? 'Kiểm tra' : 'Bàn thờ',
					16,
				),
			);
			this.target(11, 8, p.kind === 'push' ? 'Kích hoạt' : 'Đặt tinh thể', 4, () => {
				if (p.kind === 'deliver') {
					if (this.held === undefined) {
						this.say('Hãy mang một tinh thể tới đây.');
						return;
					}
					this.selected.push(this.held);
					this.held = undefined;
					this.carried = undefined;
				}
				if (this.selected.length !== solution(p).length) {
					this.say('Cần đủ ' + solution(p).length + ' vật.');
					return;
				}
				this.check();
			});
		}
		p.values.forEach((n, i) => {
			const col = i % 2 ? 9 : 5,
				row = i < 2 ? 5 : 11;
			if (p.kind === 'push')
				this.pieces.push(
					this.add
						.ellipse(at(this.origin + col), at(row - 1), 60, 29, 0x9e6c48)
						.setStrokeStyle(4, 0xffdf8b)
						.setDepth(4),
				);
			this.pieces.push(
				this.add
					.ellipse(at(this.origin + col), at(row) + 2, 69, 23, 0x4b2425, 0.23)
					.setDepth(3),
			);
			const obj = this.target(
				col,
				row,
				p.kind === 'push' ? 'Đẩy / kéo' : p.kind === 'sequence' ? 'Kích hoạt' : 'Nhặt',
				p.kind === 'push' ? 5 : 3,
				() => {
					if (p.kind === 'push') {
						if (this.selected.includes(n))
							this.selected = this.selected.filter((v) => v !== n);
						else this.selected.push(n);
						this.tweens.killTweensOf(obj);
						this.tweens.add({
							targets: obj,
							y: at(row) - (this.selected.includes(n) ? 64 : 0),
							duration: this.s.options.motion ? 195 : 0,
							ease: 'Sine.easeOut',
						});
						obj.setDepth(obj.y);
					} else {
						if (p.kind === 'deliver' && this.held !== undefined) {
							this.say('Đặt tinh thể đang mang lên bàn thờ trước.');
							return;
						}
						if (p.kind === 'collect' && !rules[p.rule][2](n)) {
							this.mistake();
							return;
						}
						obj.setVisible(false);
						if (p.kind === 'deliver') {
							this.held = n;
							this.carried = obj;
						} else this.selected.push(n);
					}
					this.sparkle(obj.x, obj.y);
					this.s.audio.effect('get');
					if (
						(p.kind === 'collect' || p.kind === 'sequence') &&
						this.selected.length === solution(p).length
					)
						this.check();
				},
				n,
			);
		});
	}
	private hint() {
		if (this.s.practice)
			return this.say('Nhặt đủ ngọc theo đề bài rồi xác nhận. R để chọn lại.');
		const p = this.puzzle;
		if (!p) return;
		const count = this.run.misses[this.puzzleIndex];
		this.say(
			'Vẹt • ' +
				(count >= 3
					? rules[p.rule][1] + ' Đáp án: ' + solution(p).join(', ')
					: rules[p.rule][1]),
			6200,
		);
	}
	private mistake() {
		const n = ++this.run.misses[this.puzzleIndex];
		this.s.save();
		this.s.audio.effect('fail');
		this.shake();
		this.say(
			n === 1
				? 'Chưa đúng. Hãy xem lại quy luật của cổng.'
				: rules[this.puzzle.rule][1] + (n >= 3 ? ' Hỏi Vẹt để xem lời giải.' : ''),
			5200,
		);
	}
	private check() {
		const p = this.puzzle;
		const answer = [...this.selected];
		if (p.kind !== 'sequence') answer.sort((a, b) => a - b);
		if (answer.join() !== solution(p).join()) {
			this.mistake();
			if (this.beach) this.picks[this.zone] = [];
			this.build();
			return;
		}
		this.sparkle(this.hero.x, this.hero.y);
		this.s.audio.effect('win');
		if (this.beach) this.run.solved?.push(this.zone);
		else if (this.s.options.motion) {
			for (const part of this.pieces)
				if (
					part instanceof Phaser.GameObjects.Image &&
					part.texture.key === 'props' &&
					part.x === at(this.origin + 13)
				) {
					const stone = this.prop(part.x, part.y, 4, 85);
					this.tweens.add({
						targets: stone,
						y: stone.y - 50,
						alpha: 0,
						duration: 380,
						onComplete: () => stone.destroy(),
					});
				}
		}
		this.run.stage++;
		this.s.save();
		this.build();
		if (this.forest)
			return this.say(
				[
					'',
					'Cổng phía đông đã mở!',
					'Đi qua cổng phía bắc tới Đền rêu.',
					'Kho báu phía tây đã mở!',
				][this.run.stage],
			);
		if (this.beach)
			return this.say(
				this.run.stage === 3
					? 'Cổng đá đã mở! Rương nằm ở phía bắc.'
					: this.run.stage === 1
						? 'Cầu giữa đã mở!'
						: 'Còn một thử thách nữa!',
			);
		this.say(
			this.run.stage === 3
				? 'Đã mở ba cổng! Tìm rương bên phải.'
				: 'Đã mở cổng! Đi sang phải tới thử thách tiếp theo.',
		);
	}
	private patrol(dt: number) {
		for (const g of this.guards) {
			const a = g.sprite,
				b = this.hero,
				d = distance(a, b);
			const line = new Phaser.Geom.Line(a.x, a.y, b.x, b.y);
			let sees = this.run.level >= 3 && d < 185 && this.clock > this.immune;
			if (sees)
				for (const obstacle of this.obstacles.values()) {
					if (Phaser.Geom.Intersects.LineToRectangle(line, obstacle)) {
						sees = false;
						break;
					}
				}
			if (sees && (g.state === 'patrol' || g.state === 'return' || g.state === 'search')) {
				g.state = 'notice';
				g.until = this.clock + 550;
				this.s.audio.effect('alarm');
			} else if (g.state === 'notice' && this.clock >= g.until) g.state = 'chase';
			else if (!sees && g.state === 'chase') {
				g.state = 'search';
				g.until = this.clock + 1000;
			} else if (g.state === 'search' && this.clock >= g.until) g.state = 'return';
			const target =
				g.state === 'chase'
					? b
					: g.state === 'return'
						? g.home
						: { x: g.home.x, y: g.home.y + g.side * 210 };
			const dist = distance(a, target);
			if (dist < 4) {
				if (g.state === 'return') g.state = 'patrol';
				else g.side *= -1;
			}
			if (dist > 0 && g.state !== 'notice' && g.state !== 'search') {
				const speed = (dt * (g.state === 'chase' ? 130 : 78)) / dist;
				a.x += (target.x - a.x) * speed;
				a.y += (target.y - a.y) * speed;
				a.setDepth(a.y).setFlipX(target.x < a.x);
			}
			g.mark
				.setPosition(a.x, a.y - 64)
				.setText(
					g.state === 'notice' || g.state === 'chase'
						? '!'
						: g.state === 'search'
							? '?'
							: '',
				);
			if (d < 36 && this.clock > this.immune && this.clock > this.dashUntil) this.respawn();
		}
		for (const trap of this.traps) {
			const t = this.clock % 3100;
			trap.setFillStyle(
				t > 2050 ? 0xdc3026 : 0xef9e37,
				t > 2050 ? 0.88 : t > 1450 ? 0.54 : 0.15,
			);
			if (
				t > 2050 &&
				distance(this.hero, trap) < 44 &&
				this.clock > this.immune &&
				this.clock > this.dashUntil
			)
				this.respawn();
		}
	}
	private crossing() {
		if (this.puzzle?.kind !== 'path') return;
		const offset = this.hero.x - at(this.origin + 8);
		if (offset < -96) {
			this.pathLane = undefined;
			return;
		}
		if (offset > 96) {
			if (this.pathLane !== undefined) {
				this.selected = [this.pathLane];
				this.check();
			}
			return;
		}
		const lane = Math.round((this.hero.y - at(3)) / (3 * T));
		if (lane < 0 || lane > 3 || Math.abs(this.hero.y - at(3 + lane * 3)) > 32) {
			this.respawn();
			return;
		}
		this.pathLane = this.puzzle.values[lane];
		if (!rules[this.puzzle.rule][2](this.pathLane)) {
			this.respawn();
			this.mistake();
		}
	}
	update(_time: number, delta: number) {
		if (!this.hero || this.failed || this.done) return;
		const c = this.s.controls,
			h = this.hero;
		if (c.paused) {
			h.setVelocity(0);
			return;
		}
		const dt = Math.min(delta, 50);
		this.clock += dt;
		const down = (k: string) => Number(this.keys[k].isDown);
		const pressed = (k: string) => Phaser.Input.Keyboard.JustDown(this.keys[k]);
		const dir = new Phaser.Math.Vector2(
			c.x + down('D') + down('RIGHT') - down('A') - down('LEFT'),
			c.y + down('S') + down('DOWN') - down('W') - down('UP'),
		);
		const moving = dir.lengthSq() > 0.03;
		const run = down('SHIFT') || c.running;
		if (moving) {
			dir.normalize();
			this.face = Math.abs(dir.x) > Math.abs(dir.y) ? (dir.x > 0 ? 2 : 1) : dir.y > 0 ? 0 : 3;
		}
		if (
			(pressed('SPACE') || c.dash) &&
			this.run.level >= 3 &&
			this.clock >= this.ready &&
			moving
		) {
			this.ready = this.clock + 1500;
			this.dashUntil = this.clock + 175;
			this.s.audio.effect('dash');
			this.sparkle(h.x, h.y);
		}
		c.dash = false;
		const speed = this.clock < this.dashUntil ? 540 : run ? 235 : 157;
		h.setVelocity(moving ? dir.x * speed : 0, moving ? dir.y * speed : 0);
		this.walk += dt * (run ? 1.5 : 1);
		const frame = moving ? [0, 1, 2, 1][Math.floor(this.walk / 130) % 4] : 1;
		h.setFrame(String(this.face * 3 + frame))
			.setDepth(h.y)
			.setAlpha(this.clock < this.immune ? 0.7 : 1);
		const pose = this.s.options.motion
			? this.clock < this.dashUntil
				? 14
				: this.clock < this.poseUntil
					? -9
					: this.clock < this.immune - 1700
						? Math.sin(this.clock / 45) * 9
						: 0
			: 0;
		h.setAngle(pose * (this.face === 1 ? -1 : 1));
		h.setDisplaySize(
			52,
			88 + (this.s.options.motion && !moving ? Math.sin(this.clock / 280) * 1.6 : 0),
		);
		if (moving && this.clock > this.stepAt) {
			this.s.audio.effect('step');
			this.stepAt = this.clock + (run ? 275 : 390);
		}
		this.crossing();
		this.patrol(dt / 1000);
		for (let i = 0; i < 3; i++) {
			if (this.run.coins.includes(i)) continue;
			const coin = this.children.getByName('coin' + i) as Phaser.GameObjects.Image | null;
			if (coin && distance(h, coin) < 45) {
				this.sparkle(coin.x, coin.y);
				this.tweens.killTweensOf(coin);
				coin.destroy();
				this.run.coins.push(i);
				this.s.audio.effect('get');
				this.s.save();
			}
		}
		if (this.beach) this.focusBeach();
		const nearest = this.targets
			.filter((t) => t.sprite.visible && distance(h, t.sprite) < 88)
			.sort((a, b) => distance(h, a.sprite) - distance(h, b.sprite))[0];
		if (pressed('E') || (!this.s.practice && pressed('ENTER')) || c.act) {
			if (nearest) {
				this.poseUntil = this.clock + 200;
				nearest.use();
			} else if (this.carried) {
				this.carried.setPosition(h.x, h.y).setVisible(true).setDepth(h.y);
				this.held = undefined;
				this.carried = undefined;
			}
		}
		c.act = false;
		if ((pressed('R') || c.reset) && this.puzzle) {
			if (this.beach) this.picks[this.zone] = [];
			this.build();
			if (!this.beach) this.respawn(false);
			this.say('Đã đặt lại thử thách.');
		}
		if (pressed('H') || c.hint) this.hint();
		c.reset = false;
		c.hint = false;
		const p = this.puzzle;
		this.heldArt
			.setVisible(this.held !== undefined)
			.setPosition(h.x, h.y - 88)
			.setDepth(h.y + 1);
		const candidates = this.targets.filter((t) => t.sprite.visible && t.name !== 'Hỏi Vẹt');
		const guide = candidates
			.filter((t) => {
				if (p?.kind === 'deliver')
					return (this.held !== undefined) === (t.name === 'Đặt tinh thể');
				if (p?.kind === 'push')
					return (
						(this.selected.length === solution(p).length) === (t.name === 'Kích hoạt')
					);
				return true;
			})
			.sort((a, b) => distance(h, a.sprite) - distance(h, b.sprite))[0];
		const destination =
			this.beach || this.forest
				? this.islandDestination()
				: p?.kind === 'path'
					? { x: at(this.origin + 7), y: at(7.5) }
					: guide?.sprite;
		this.pointer.setVisible(
			!!destination &&
				distance(h, destination) > (this.beach || this.forest ? 4 : 200) &&
				(p?.kind !== 'path' || h.x < at(this.origin + 5)),
		);
		if (destination) {
			const angle = Math.atan2(destination.y - h.y, destination.x - h.x);
			this.pointer
				.setPosition(h.x + Math.cos(angle) * 75, h.y + Math.sin(angle) * 75)
				.setRotation(angle);
		}
		const data: Hud = {
			goal: this.s.practice
				? 'Nhặt ngọc'
				: this.beach
					? p
						? objective(p)
						: 'Mở rương phía bắc'
					: p
						? objective(p)
						: this.forest
							? 'Mở rương phía tây'
							: 'Mở rương ở phía đông bắc',
			location: this.forest
				? forestSites[this.run.stage]?.name
				: this.beach && p
					? sites[this.zone][2]
					: undefined,
			site: p ? this.puzzleIndex : undefined,
			action: nearest?.name ?? (this.carried ? 'Đặt xuống' : ''),
			hint: this.clock < this.expires ? this.message : '',
			progress: this.selected.join(' · '),
			carrying: this.held,
			cooldown: Math.max(0, Math.ceil((this.ready - this.clock) / 100) / 10),
		};
		const camera = this.cameras.main;
		const above = this.held ? 125 : 102;
		const underHud = (h.y - camera.worldView.top - above) * camera.zoom < 150;
		this.prompt
			.setVisible(!!data.action)
			.setPosition(h.x, underHud || nearest?.chest ? h.y + 42 : h.y - above);
		if (this.prompt.text !== data.action) this.prompt.setText(data.action);
		const key = JSON.stringify(data);
		if (key !== this.lastHud) {
			this.s.hud(data);
			this.lastHud = key;
		}
	}
}
export function mount(parent: HTMLElement, session: Session) {
	return new Phaser.Game({
		type: Phaser.AUTO,
		parent,
		backgroundColor: '#123d4c',
		// React can detach a board before Phaser completes destruction on the next frame.
		scale: {
			mode: Phaser.Scale.RESIZE,
			width: '100%',
			height: '100%',
			min: { width: 1, height: 1 },
		},
		physics: { default: 'arcade', arcade: { debug: false } },
		audio: { noAudio: true },
		scene: [new Island(session)],
	});
}
