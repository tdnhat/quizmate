const covers: [RegExp, string][] = [
	[/toán|math/i, 'math'],
	[/anh|english/i, 'english'],
	[/sinh học|biology/i, 'biology'],
	[/tin học|công nghệ|comput/i, 'computing'],
	[/lịch sử|history/i, 'history'],
	[/địa lí|địa lý|tự nhiên/i, 'nature'],
	[/vật l|hóa|hoá|khoa học/i, 'science'],
];

export function subjectCover(name = '') {
	const image = covers.find(([pattern]) => pattern.test(name))?.[1] ?? 'study';
	return '/light-cyan/' + image + '.png';
}
