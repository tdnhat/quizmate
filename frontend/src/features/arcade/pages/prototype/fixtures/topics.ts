import type { Sample, Topic } from '../../../models/challenge.model';

function recall(
	id: string,
	prompt: string,
	choices: string[],
	answer: number[],
	explanation: string,
): Sample {
	return {
		id,
		game: 'recall',
		prompt,
		choices,
		slots: answer.length,
		accepted: [answer],
		explanation,
	};
}

function odd(
	id: string,
	prompt: string,
	choices: string[],
	answer: number,
	explanation: string,
): Sample {
	return { id, game: 'odd', prompt, choices, slots: 1, accepted: [[answer]], explanation };
}

function build(
	id: string,
	prompt: string,
	choices: string[],
	accepted: number[][],
	explanation: string,
): Sample {
	return { id, game: 'build', prompt, choices, slots: accepted[0].length, accepted, explanation };
}

function repair(
	id: string,
	steps: string[],
	choices: string[],
	step: number,
	fix: number,
	explanation: string,
): Sample {
	return {
		id,
		game: 'repair',
		prompt: 'Which step needs correcting?',
		steps,
		choices,
		slots: 2,
		accepted: [[step, fix]],
		explanation,
	};
}

export const topics: Topic[] = [
	{
		name: 'Fractions',
		grade: 6,
		subject: 'Mathematics',
		description: 'Compare, simplify and add fractions with different denominators.',
		challenges: [
			recall(
				'f1',
				'Which number is the denominator of 3/7?',
				['3', '7', '4'],
				[1],
				'The denominator is the bottom number. It tells you the whole is split into seven equal parts.',
			),
			odd(
				'f2',
				'Which fraction is not equal to 1/2?',
				['2/4', '3/6', '4/6', '5/10'],
				2,
				'Divide both parts of 4/6 by two to get 2/3. Each other fraction simplifies to 1/2.',
			),
			build(
				'f3',
				'Build a sum equal to 5/6.',
				['1/2', '+', '1/3', '1/6', '−'],
				[
					[0, 1, 2],
					[2, 1, 0],
				],
				'Use sixths as a common unit. Three sixths plus two sixths gives five sixths.',
			),
			repair(
				'f4',
				['1/2 + 1/3', '= 2/5'],
				['= 3/6 + 2/6', '= 2/6 + 1/6', '= 1/5 + 1/5'],
				1,
				0,
				'Convert both fractions to sixths before adding. Adding the denominators changes the size of the parts.',
			),
			recall(
				'f5',
				'Reduce 8/12. Fill the numerator, then the denominator.',
				['4', '2', '6', '3'],
				[1, 3],
				'Divide both 8 and 12 by their greatest common divisor, 4, to get 2/3.',
			),
			odd(
				'f6',
				'Which fraction is greater than 1?',
				['3/5', '5/4', '4/7', '7/9'],
				1,
				'Five quarters contain one whole and another quarter. The other numerators are smaller than their denominators.',
			),
			build(
				'f7',
				'Order the fractions from smallest to largest.',
				['3/4', '1/2', '1/4'],
				[[2, 1, 0]],
				'In quarters the fractions are 1/4, 2/4 and 3/4.',
			),
			repair(
				'f8',
				['3/8 + 2/8 = 5/16', '3/8 − 2/8 = 1/8'],
				['= 1/8', '= 5/8', '= 6/8'],
				0,
				1,
				'Both terms count eighths, so the sum still counts eighths. Add 3 and 2 to get 5.',
			),
		],
	},
	{
		name: 'Prime numbers',
		grade: 6,
		subject: 'Mathematics',
		description: 'Recognise prime numbers and break composite numbers into factors.',
		challenges: [
			recall(
				'p1',
				'How many positive divisors does a prime number have?',
				['1', '2', '3'],
				[1],
				'A prime has exactly two positive divisors, 1 and itself.',
			),
			odd(
				'p2',
				'Which number is not prime?',
				['7', '11', '9', '13'],
				2,
				'9 is divisible by 3 as well as by 1 and 9.',
			),
			build(
				'p3',
				'Use two prime factors to build 21.',
				['7', '+', '3', '×', '5'],
				[
					[0, 3, 2],
					[2, 3, 0],
				],
				'21 divided by 3 is 7. Both 3 and 7 are prime.',
			),
			repair(
				'p4',
				['1 is prime.', '2 is prime.', '3 is prime.'],
				['1 is composite.', '1 is neither prime nor composite.'],
				0,
				1,
				'The only positive divisor of 1 is 1. A prime needs two and a composite number needs more than two.',
			),
			recall(
				'p5',
				'Which is the only even prime?',
				['4', '2', '6'],
				[1],
				'Every even number greater than 2 also has 2 as a proper divisor.',
			),
			odd(
				'p6',
				'Which number has exactly two positive divisors?',
				['15', '25', '17', '27'],
				2,
				'17 is prime. The others are divisible by 3 or 5.',
			),
			build(
				'p7',
				'Arrange the first three primes in increasing order.',
				['1', '5', '2', '3'],
				[[2, 3, 1]],
				'Start at 2. Skip 4 because it is divisible by 2.',
			),
			repair(
				'p8',
				['30 = 2 × 15', '30 = 2 × 3 × 7'],
				['30 = 2 × 3 × 3', '30 = 2 × 3 × 5'],
				1,
				1,
				'Split 15 into 3 × 5. The three prime factors multiply to 30.',
			),
		],
	},
	{
		name: 'Địa lý Việt Nam',
		grade: 5,
		subject: 'Geography',
		description: 'Explore Việt Nam’s cities, rivers and neighbouring countries.',
		challenges: [
			recall(
				'v1',
				'Thủ đô của Việt Nam là thành phố nào?',
				['Huế', 'Hà Nội', 'Đà Nẵng'],
				[1],
				'Hà Nội là thủ đô của Việt Nam, nằm bên sông Hồng.',
			),
			odd(
				'v2',
				'Địa danh nào không phải là tên sông?',
				['Sông Hồng', 'Sông Đà', 'Hồ Tây', 'Sông Hương'],
				2,
				'Hồ Tây là một hồ nước ngọt ở Hà Nội.',
			),
			build(
				'v3',
				'Xếp các thành phố từ Bắc vào Nam.',
				['Đà Nẵng', 'Cần Thơ', 'Hà Nội'],
				[[2, 0, 1]],
				'Hà Nội ở miền Bắc, Đà Nẵng ở miền Trung và Cần Thơ ở miền Nam.',
			),
			repair(
				'v4',
				['Hà Nội ở miền Bắc.', 'Huế ở miền Nam.'],
				['Huế ở miền Bắc.', 'Huế ở miền Trung.'],
				1,
				1,
				'Huế nằm ở miền Trung, phía bắc Đà Nẵng.',
			),
			recall(
				'v5',
				'Biển nào nằm phía đông Việt Nam?',
				['Biển Đỏ', 'Biển Đông', 'Biển Đen'],
				[1],
				'Bờ biển phía đông của Việt Nam tiếp giáp Biển Đông.',
			),
			odd(
				'v6',
				'Nước nào không có biên giới đất liền với Việt Nam?',
				['Lào', 'Thái Lan', 'Campuchia', 'Trung Quốc'],
				1,
				'Việt Nam có biên giới đất liền với Trung Quốc, Lào và Campuchia.',
			),
			build(
				'v7',
				'Ghép tên đồng bằng ở miền Nam theo đúng thứ tự.',
				['Cửu', 'Đồng bằng', 'Long', 'sông', 'Hồng'],
				[[1, 3, 0, 2]],
				'Đồng bằng sông Cửu Long nằm ở hạ lưu sông Mê Công.',
			),
			repair(
				'v8',
				['Sông Hương chảy qua Hà Nội.', 'Sông Hàn chảy qua Đà Nẵng.'],
				['Sông Hương chảy qua Huế.', 'Sông Hương chảy qua Cần Thơ.'],
				0,
				0,
				'Sông Hương chảy qua trung tâm thành phố Huế.',
			),
		],
	},
];
