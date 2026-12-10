import { FLOWER_PATH } from "../flowerPath";
import { Around, art, INK, line } from "./kit";

export const florals = [
	art("florals", "her-flower", "her flower", ["#FFB5C5", "#FEE18D"], "0 0 100 100", (c) => (
		<>
			<path d={FLOWER_PATH} fill={c[0]} />
			<circle cx="50" cy="51" r="17" fill={c[1]} />
		</>
	)),

	art("florals", "daisy", "daisy", ["#FFFFFF", "#F9D262"], "0 0 100 100", (c) => (
		<>
			<Around n={12}>
				<ellipse cx="50" cy="25" rx="8.5" ry="20" fill={c[0]} {...line(2)} />
			</Around>
			<circle cx="50" cy="50" r="13" fill={c[1]} {...line(2)} />
			<path d="M45 47 l.1 0 M53 46 l.1 0 M49 54 l.1 0" {...line(2.6)} />
		</>
	)),

	art("florals", "tulip", "tulip", ["#F7A1B5", "#9DB58A"], "0 0 80 120", (c) => (
		<>
			<path d="M40 62 Q43 90 39 116" fill="none" stroke={c[1]} strokeWidth="4.5" strokeLinecap="round" />
			<path d="M40 102 Q18 96 14 74 Q34 78 40 96 Z" fill={c[1]} {...line(1.8)} />
			<path d="M41 108 Q60 100 64 82 Q46 88 41 102 Z" fill={c[1]} {...line(1.8)} />
			<path d="M21 28 Q18 60 40 66 Q62 60 59 28 L50 41 L40 22 L30 41 Z" fill={c[0]} {...line(2.2)} />
			<path d="M31 40 Q33 54 40 60" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2.4" strokeLinecap="round" />
		</>
	)),

	art("florals", "cherry-blossom", "cherry blossom", ["#FBC7D4", "#E88AA6"], "0 0 100 100", (c) => (
		<>
			<Around n={5}>
				<path d="M50 50 C36 40 34 20 43 13 L50 20 L57 13 C66 20 64 40 50 50 Z" fill={c[0]} {...line(1.9)} />
			</Around>
			<Around n={5} offset={36}>
				<path d="M50 50 L50 36" stroke={c[1]} strokeWidth="1.6" strokeLinecap="round" />
			</Around>
			<circle cx="50" cy="50" r="5.5" fill={c[1]} />
		</>
	)),

	art("florals", "sprig", "little sprig", ["#9DB58A"], "0 0 60 120", (c) => (
		<>
			<path d="M30 116 Q25 70 32 8" fill="none" stroke={c[0]} strokeWidth="3" strokeLinecap="round" />
			{[
				[29, 96, -40],
				[30, 80, 220],
				[29, 64, -38],
				[31, 48, 218],
				[31, 32, -36],
				[32, 17, 216],
			].map(([x, y, r], i) => (
				<path key={i} transform={`translate(${x} ${y}) rotate(${r})`} d="M0 0 Q12 -9 24 0 Q12 9 0 0 Z" fill={c[0]} {...line(1.5)} />
			))}
			<ellipse cx="32" cy="7" rx="4" ry="6" fill={c[0]} {...line(1.5)} />
		</>
	)),

	art("florals", "rose", "rose", ["#F29BB0", "#8FAE7B"], "0 0 100 100", (c) => (
		<>
			<path d="M28 74 Q10 80 6 64 Q22 60 34 68 Z" fill={c[1]} {...line(1.8)} />
			<path d="M72 74 Q90 80 94 64 Q78 60 66 68 Z" fill={c[1]} {...line(1.8)} />
			<path d="M50 14 C74 12 86 30 82 50 C78 70 62 80 48 78 C30 76 16 64 18 44 C20 26 32 15 50 14 Z" fill={c[0]} {...line(2.2)} />
			<path d="M52 46 C48 44 46 49 50 52 C56 55 60 47 56 42 C50 36 40 42 42 52 C44 62 58 64 64 56 C70 46 64 32 52 30 C40 28 30 38 32 52" fill="none" {...line(2)} />
		</>
	)),

	art("florals", "forget-me-not", "forget-me-nots", ["#9FB8F0", "#FCE38A"], "0 0 110 90", (c) => (
		<>
			{[
				[34, 34, 1],
				[74, 30, 0.85],
				[56, 62, 0.95],
			].map(([x, y, s], i) => (
				<g key={i} transform={`translate(${x - 50 * s} ${y - 50 * s}) scale(${s})`}>
					<Around n={5}>
						<circle cx="50" cy="35" r="13" fill={c[0]} {...line(1.8)} />
					</Around>
					<circle cx="50" cy="50" r="7" fill={c[1]} {...line(1.5)} />
				</g>
			))}
		</>
	)),

	art("florals", "bouquet", "bouquet", ["#F7A1B5", "#FFE29A", "#9DB58A"], "0 0 100 120", (c) => (
		<>
			<path d="M50 112 L44 60 M50 112 L56 58 M50 112 L50 52" stroke={c[2]} strokeWidth="3" strokeLinecap="round" />
			<path d="M38 48 Q26 40 22 26 Q36 30 42 44 Z M62 46 Q76 38 80 24 Q66 28 58 42 Z" fill={c[2]} {...line(1.6)} />
			<circle cx="34" cy="38" r="14" fill={c[0]} {...line(2)} />
			<circle cx="66" cy="36" r="14" fill={c[1]} {...line(2)} />
			<circle cx="50" cy="22" r="15" fill={c[0]} {...line(2)} />
			<path d="M50 22 m-5 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 M34 38 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M66 36 m-4 0 a4 4 0 1 0 8 0" fill="none" stroke={INK} strokeWidth="1.4" />
			<path d="M28 62 L72 62 L58 116 L42 116 Z" fill="#FFF5EC" {...line(2.2)} />
			<path d="M42 82 Q50 76 58 82 M46 82 L40 94 M54 82 L60 94" fill="none" stroke={c[0]} strokeWidth="3" strokeLinecap="round" />
		</>
	)),
];
