import { art, INK, line } from "./kit";

export const sweets = [
	art("sweets", "cherries", "cherries", ["#E5566B", "#7FA46A"], "0 0 100 110", (c) => (
		<>
			<path d="M58 10 Q40 40 30 72 M58 10 Q68 44 72 78" fill="none" stroke={c[1]} strokeWidth="3" strokeLinecap="round" />
			<path d="M58 10 Q76 2 88 12 Q74 22 58 10 Z" fill={c[1]} {...line(1.8)} />
			<circle cx="30" cy="84" r="17" fill={c[0]} {...line(2.2)} />
			<circle cx="72" cy="88" r="17" fill={c[0]} {...line(2.2)} />
			<path d="M22 78 Q24 72 30 71 M64 82 Q66 76 72 75" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="3" strokeLinecap="round" />
		</>
	)),

	art("sweets", "strawberry", "strawberry", ["#F27A8A", "#8FB36F"], "0 0 100 110", (c) => (
		<>
			<path d="M50 102 C20 80 14 46 28 34 C38 26 62 26 72 34 C86 46 80 80 50 102 Z" fill={c[0]} {...line(2.4)} />
			{[
				[38, 48],
				[52, 44],
				[64, 50],
				[44, 62],
				[58, 64],
				[50, 78],
				[36, 76],
				[64, 76],
			].map(([x, y], i) => (
				<ellipse key={i} cx={x} cy={y} rx="1.6" ry="2.6" fill="#FFF1B8" />
			))}
			<path d="M50 34 L36 22 L46 26 L50 14 L54 26 L64 22 Z" fill={c[1]} {...line(2)} />
		</>
	)),

	art("sweets", "lemon", "lemon slice", ["#FFE07A", "#FFF8D6"], "0 0 100 100", (c) => (
		<>
			<circle cx="50" cy="50" r="44" fill={c[0]} {...line(2.4)} />
			<circle cx="50" cy="50" r="36" fill={c[1]} />
			{Array.from({ length: 8 }, (_, i) => (
				<path
					key={i}
					transform={`rotate(${i * 45} 50 50)`}
					d="M50 47 L44 19 Q50 16 56 19 Z"
					fill={c[0]}
					stroke={c[0]}
					strokeWidth="3"
					strokeLinejoin="round"
				/>
			))}
			<circle cx="50" cy="50" r="3" fill={c[1]} />
		</>
	)),

	art("sweets", "iced-coffee", "iced coffee", ["#C8A27C", "#F7A8BC"], "0 0 80 120", (c) => (
		<>
			<path d="M46 4 L40 40" stroke={c[1]} strokeWidth="5" strokeLinecap="round" />
			<path d="M12 30 L68 30 L60 114 L20 114 Z" fill="#FFFFFF" fillOpacity=".7" {...line(2.4)} />
			<path d="M15 56 L65 56 L60 112 L20 112 Z" fill={c[0]} />
			<rect x="22" y="40" width="14" height="14" rx="3" fill="#EAF6FF" {...line(1.6)} transform="rotate(-10 29 47)" />
			<rect x="40" y="44" width="14" height="14" rx="3" fill="#EAF6FF" {...line(1.6)} transform="rotate(12 47 51)" />
			<path d="M12 30 L68 30 L60 114 L20 114 Z" fill="none" {...line(2.4)} />
			<path d="M8 30 L72 30" {...line(3)} />
		</>
	)),

	art("sweets", "teacup", "tea cup", ["#FFFFFF", "#F7A8BC"], "0 0 120 100", (c) => (
		<>
			<path d="M44 10 Q38 18 44 26 Q50 34 44 40 M60 8 Q54 16 60 24 Q66 32 60 38" fill="none" {...line(2)} />
			<ellipse cx="58" cy="88" rx="46" ry="9" fill={c[0]} {...line(2.2)} />
			<path d="M88 52 C104 50 104 72 86 70" fill="none" {...line(3)} />
			<path d="M22 46 L94 46 C92 72 80 84 58 84 C36 84 24 72 22 46 Z" fill={c[0]} {...line(2.4)} />
			<path d="M58 70 C50 64 48 58 52 55 C55 53 58 56 58 58 C58 56 61 53 64 55 C68 58 66 64 58 70 Z" fill={c[1]} />
		</>
	)),

	art("sweets", "macaron", "macaron", ["#F9B9C9", "#FFF3E6"], "0 0 100 80", (c) => (
		<>
			<path d="M10 34 C10 12 90 12 90 34 Z" fill={c[0]} {...line(2.2)} />
			<path d="M8 34 Q50 42 92 34 L92 44 Q50 52 8 44 Z" fill={c[1]} {...line(2)} />
			<path d="M10 44 C10 70 90 70 90 44 Z" fill={c[0]} {...line(2.2)} />
			<path d="M14 34 Q22 30 30 34 Q38 30 46 34 Q54 30 62 34 Q70 30 78 34 Q86 30 90 34" fill="none" stroke={INK} strokeWidth="1.2" />
		</>
	)),

	art("sweets", "cake", "cake slice", ["#FFF3E6", "#F7A8BC"], "0 0 110 100", (c) => (
		<>
			<path d="M10 52 L84 30 L100 52 L100 90 L10 90 Z" fill={c[0]} {...line(2.4)} />
			<path d="M10 52 L84 30 L100 52 Z" fill={c[1]} {...line(2.2)} />
			<path d="M10 52 L100 52 L100 60 Q92 66 86 60 Q78 68 70 60 Q62 68 54 60 Q46 68 38 60 Q30 68 22 60 Q16 66 10 60 Z" fill={c[1]} {...line(2)} />
			<path d="M10 74 L100 74" stroke={c[1]} strokeWidth="4" />
			<circle cx="80" cy="26" r="9" fill="#E5566B" {...line(2)} />
			<path d="M80 17 Q84 8 92 6" fill="none" {...line(2)} />
		</>
	)),

	art("sweets", "peach", "peach", ["#FFC3A0", "#8FB36F"], "0 0 100 100", (c) => (
		<>
			<path d="M50 24 C76 14 96 36 90 60 C84 84 62 94 50 90 C38 94 16 84 10 60 C4 36 24 14 50 24 Z" fill={c[0]} {...line(2.4)} />
			<path d="M50 26 C44 44 44 66 50 88" fill="none" {...line(1.8)} />
			<path d="M52 22 Q66 4 84 10 Q72 26 52 22 Z" fill={c[1]} {...line(2)} />
			<ellipse cx="70" cy="46" rx="8" ry="5" fill="#fff" opacity=".45" transform="rotate(-30 70 46)" />
		</>
	)),
];
