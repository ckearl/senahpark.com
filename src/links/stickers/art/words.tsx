import { HEART_PATH } from "../flowerPath";
import { art, line } from "./kit";

/** Word stickers use Caveat; the public page loads it whenever one is placed. */
export const HAND = "'Caveat', 'Homemade Apple', cursive";
const word = (text: string, color: string, size: number, x: number, y: number, rotate = -6) => (
	<text x={x} y={y} textAnchor="middle" fontFamily={HAND} fontWeight="700" fontSize={size} fill={color} transform={`rotate(${rotate} ${x} ${y})`}>
		{text}
	</text>
);

export const words = [
	art("words", "word-xo", "xo", ["#E26D92"], "0 0 100 60", (c) => word("xo", c[0], 56, 50, 46)),

	art("words", "word-new", "new!", ["#E26D92", "#FFE29A"], "0 0 100 100", (c) => (
		<>
			<path
				d={`M${Array.from({ length: 24 }, (_, i) => {
					const a = (i / 24) * Math.PI * 2;
					const r = i % 2 ? 38 : 47;
					return `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`;
				}).join(" L")} Z`}
				fill={c[1]}
				{...line(2)}
			/>
			{word("new!", c[0], 34, 50, 60, -10)}
		</>
	)),

	art("words", "word-fav", "fav", ["#E26D92", "#FCE4EC"], "0 0 100 100", (c) => (
		<>
			<path d={HEART_PATH} fill={c[1]} {...line(2.4)} />
			{word("fav", c[0], 36, 50, 56, -4)}
		</>
	)),

	art("words", "word-sale", "on sale", ["#E26D92", "#FFF3E6"], "0 0 130 70", (c) => (
		<>
			<path d="M30 8 L120 8 Q126 8 126 14 L126 56 Q126 62 120 62 L30 62 L6 35 Z" fill={c[1]} {...line(2.2)} />
			<circle cx="26" cy="35" r="5" fill="#fff" {...line(1.8)} />
			<path d="M21 35 Q8 30 4 20" fill="none" {...line(1.6)} />
			{word("on sale", c[0], 32, 78, 45, -3)}
		</>
	)),

	art("words", "word-code", "♡ code", ["#E26D92"], "0 0 150 60", (c) => (
		<>
			<path d="M4 18 L22 18 L16 30 L22 42 L4 42 Z M146 18 L128 18 L134 30 L128 42 L146 42 Z" fill={c[0]} opacity=".7" {...line(1.6)} />
			<path d="M18 10 L132 10 L132 50 L18 50 Z" fill={c[0]} {...line(2)} />
			{word("♡ code", "#FFFFFF", 30, 75, 40, 0)}
		</>
	)),

	art("words", "arrow-curvy", "curvy arrow", ["#E26D92"], "0 0 120 80", (c) => (
		<>
			<path d="M8 20 C30 70 60 70 64 46 C68 26 44 26 48 46 C52 66 86 70 108 52" fill="none" stroke={c[0]} strokeWidth="3.4" strokeLinecap="round" />
			<path d="M96 46 L110 51 L100 62" fill="none" stroke={c[0]} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
		</>
	)),

	art("words", "underline-squiggle", "squiggle underline", ["#E26D92"], "0 0 160 30", (c) => (
		<path d="M6 18 Q16 6 26 18 T46 18 T66 18 T86 18 T106 18 T126 18 T146 18 T156 14" fill="none" stroke={c[0]} strokeWidth="3.6" strokeLinecap="round" />
	)),

	art("words", "circle-scribble", "circle it", ["#E26D92"], "0 0 160 80", (c) => (
		<path
			d="M120 14 C90 2 30 4 14 26 C0 46 40 72 86 72 C130 72 156 56 150 36 C144 16 100 8 60 12 C40 14 24 20 20 26"
			fill="none"
			stroke={c[0]}
			strokeWidth="3"
			strokeLinecap="round"
		/>
	)),
];


