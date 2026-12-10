import { HEART_PATH } from "../flowerPath";
import { art, INK, line } from "./kit";

export const coquette = [
	art("coquette", "bow", "satin bow", ["#F7A8BC"], "0 0 120 100", (c) => (
		<>
			<path d="M56 46 L38 92 L47 86 L54 96 L61 50 Z" fill={c[0]} {...line(2.2)} />
			<path d="M64 46 L82 92 L73 86 L66 96 L59 50 Z" fill={c[0]} {...line(2.2)} />
			<path d="M60 40 C42 8 8 10 12 36 C16 60 44 56 60 44 Z" fill={c[0]} {...line(2.4)} />
			<path d="M60 40 C78 8 112 10 108 36 C104 60 76 56 60 44 Z" fill={c[0]} {...line(2.4)} />
			<path d="M22 30 C26 20 38 20 46 30 M98 30 C94 20 82 20 74 30" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="3" strokeLinecap="round" />
			<rect x="52" y="34" width="16" height="16" rx="6" fill={c[0]} {...line(2.4)} />
		</>
	)),

	art("coquette", "ribbon", "ribbon curl", ["#F7A8BC"], "0 0 120 80", (c) => (
		<>
			<path d="M6 60 C26 20 46 70 62 40 C74 18 92 24 90 40 C88 54 70 52 76 36 C82 22 102 16 114 30" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
			<path d="M6 60 C26 20 46 70 62 40 C74 18 92 24 90 40 C88 54 70 52 76 36 C82 22 102 16 114 30" fill="none" stroke={c[0]} strokeWidth="5.5" strokeLinecap="round" />
		</>
	)),

	art("coquette", "pearls", "pearl strand", ["#FFF8F0", "#CDB7A4"], "0 0 140 70", (c) => (
		<>
			{Array.from({ length: 13 }, (_, i) => {
				const t = i / 12;
				const x = 8 + t * 124;
				const y = 12 + Math.sin(t * Math.PI) * 44;
				return (
					<g key={i}>
						<circle cx={x} cy={y} r="6.2" fill={c[0]} stroke={c[1]} strokeWidth="2" />
						<path d={`M${x - 4} ${y + 2.5} A5 5 0 0 0 ${x + 4} ${y + 2.5}`} fill="none" stroke={c[1]} strokeOpacity=".5" strokeWidth="1.6" />
						<circle cx={x - 2} cy={y - 2} r="1.6" fill="#fff" />
					</g>
				);
			})}
		</>
	)),

	art("coquette", "heart-locket", "heart locket", ["#F2C46D", "#F7A8BC"], "0 0 100 120", (c) => (
		<>
			{Array.from({ length: 7 }, (_, i) => (
				<circle key={i} cx={50 + (i - 3) * 6.5} cy={8 + Math.abs(i - 3) * -1 + 6} r="2.6" fill="none" stroke={c[0]} strokeWidth="1.8" />
			))}
			<path d="M50 16 L50 30" stroke={c[0]} strokeWidth="2.4" />
			<g transform="translate(14 26) scale(.72)">
				<path d={HEART_PATH} fill={c[0]} {...line(3)} />
				<g transform="translate(25 22) scale(.5)">
					<path d={HEART_PATH} fill={c[1]} />
				</g>
			</g>
		</>
	)),

	art("coquette", "lace-corner", "lace corner", ["#FFFFFF"], "0 0 100 100", (c) => (
		<>
			<path
				d={`M0 0 L96 0 ${Array.from({ length: 8 }, (_, i) => {
					const a1 = ((i + 1) / 8) * (Math.PI / 2);
					const x1 = 96 * Math.cos(a1);
					const y1 = 96 * Math.sin(a1);
					return `A10 10 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
				}).join(" ")} Z`}
				fill={c[0]}
				{...line(1.8)}
			/>
			{Array.from({ length: 7 }, (_, i) => {
				const a = ((i + 0.5) / 7) * (Math.PI / 2);
				return <circle key={i} cx={74 * Math.cos(a)} cy={74 * Math.sin(a)} r="4.5" fill="none" stroke={INK} strokeWidth="1.4" />;
			})}
			<path d="M0 52 A52 52 0 0 0 52 0" fill="none" stroke={INK} strokeWidth="1.4" strokeDasharray="2 4" strokeLinecap="round" />
		</>
	)),

	art("coquette", "heart", "heart", ["#F48FB1"], "0 0 100 100", (c) => (
		<>
			<path d={HEART_PATH} fill={c[0]} {...line(2.6)} />
			<path d="M24 30 C26 22 32 19 38 20" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="4" strokeLinecap="round" />
		</>
	)),
];
