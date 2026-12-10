import { STAR_PATH } from "../flowerPath";
import { art, INK, line } from "./kit";

const SPARKLE = "M50 4 C54 38 62 46 96 50 C62 54 54 62 50 96 C46 62 38 54 4 50 C38 46 46 38 50 4 Z";

export const sky = [
	art("sky", "sparkle", "sparkle", ["#FFD86B"], "0 0 100 100", (c) => <path d={SPARKLE} fill={c[0]} {...line(2.2)} />),

	art("sky", "star4", "twinkles", ["#FFE08A"], "0 0 100 100", (c) => (
		<>
			<path d={SPARKLE} fill={c[0]} transform="translate(26 26) scale(.6)" {...line(3.4)} />
			<path d={SPARKLE} fill={c[0]} transform="translate(4 6) scale(.26)" {...line(7)} />
			<path d={SPARKLE} fill={c[0]} transform="translate(70 70) scale(.22)" {...line(8)} />
		</>
	)),

	art("sky", "star", "star", ["#FFD86B"], "0 0 100 100", (c) => (
		<>
			<path d={STAR_PATH} fill={c[0]} {...line(2.4)} />
			<path d="M43 52 l.1 0 M57 52 l.1 0" {...line(3.4)} />
			<path d="M46 59 Q50 63 54 59" fill="none" {...line(2)} />
		</>
	)),

	art("sky", "moon", "moon", ["#FFE7A3"], "0 0 100 100", (c) => (
		<>
			<path d="M62 8 C34 10 14 32 16 58 C18 82 42 98 66 92 C78 89 88 80 92 70 C64 80 40 64 40 40 C40 26 48 14 62 8 Z" fill={c[0]} {...line(2.4)} />
			<circle cx="32" cy="58" r="4" fill="none" stroke={INK} strokeWidth="1.4" />
			<circle cx="46" cy="76" r="2.6" fill="none" stroke={INK} strokeWidth="1.4" />
		</>
	)),

	art("sky", "sun", "sun", ["#FFD36E"], "0 0 100 100", (c) => (
		<>
			{Array.from({ length: 10 }, (_, i) => (
				<path key={i} transform={`rotate(${i * 36} 50 50)`} d="M50 6 L50 18" stroke={c[0]} strokeWidth="6" strokeLinecap="round" />
			))}
			<circle cx="50" cy="50" r="24" fill={c[0]} {...line(2.4)} />
			<path d="M42 47 l.1 0 M58 47 l.1 0" {...line(3.4)} />
			<path d="M44 55 Q50 61 56 55" fill="none" {...line(2)} />
			<circle cx="37" cy="55" r="3.4" fill="#F7A8BC" opacity=".8" />
			<circle cx="63" cy="55" r="3.4" fill="#F7A8BC" opacity=".8" />
		</>
	)),

	art("sky", "cloud", "cloud", ["#FFFFFF"], "0 0 120 80", (c) => (
		<>
			<path d="M24 70 C8 70 4 52 16 46 C12 30 32 22 42 32 C46 14 74 10 80 30 C94 22 112 34 104 50 C118 56 112 72 98 70 Z" fill={c[0]} {...line(2.4)} />
			<path d="M52 50 l.1 0 M68 50 l.1 0" {...line(3.4)} />
			<path d="M56 57 Q60 61 64 57" fill="none" {...line(2)} />
			<circle cx="46" cy="57" r="3.2" fill="#F7A8BC" opacity=".7" />
			<circle cx="74" cy="57" r="3.2" fill="#F7A8BC" opacity=".7" />
		</>
	)),

	art("sky", "rainbow", "rainbow", ["#F7A8BC", "#FFE08A", "#A8D8C8", "#A7BEF0"], "0 0 120 80", (c) => (
		<>
			{[0, 1, 2, 3].map((i) => (
				<path key={i} d={`M${14 + i * 9} 66 A${46 - i * 9} ${46 - i * 9} 0 0 1 ${106 - i * 9} 66`} fill="none" stroke={c[i] ?? c[0]} strokeWidth="9" />
			))}
			<path d="M4 72 C0 62 10 56 16 60 C20 52 32 56 30 64 C36 66 34 74 28 74 L8 74 Z" fill="#fff" {...line(2)} />
			<path d="M92 72 C88 62 98 56 104 60 C108 52 120 56 118 64 C124 66 122 74 116 74 L96 74 Z" fill="#fff" {...line(2)} />
		</>
	)),
];
