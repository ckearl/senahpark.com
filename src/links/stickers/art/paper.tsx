import { useId } from "react";
import { HEART_PATH } from "../flowerPath";
import { art, INK, line } from "./kit";

const TAPE = "M4 6 L10 2 L16 7 L22 3 L28 7 L156 4 L152 10 L157 16 L151 22 L156 28 L150 34 L156 38 L28 37 L22 33 L16 38 L10 34 L4 38 L8 30 L3 24 L8 18 L3 12 Z";

function PatternTape({ fill, children }: { fill: string; children: (id: string) => React.ReactNode }) {
	const id = useId().replace(/:/g, "");
	return (
		<>
			<defs>{children(id)}</defs>
			<path d={TAPE} fill={fill} opacity=".9" />
			<path d={TAPE} fill={`url(#${id})`} opacity=".9" />
		</>
	);
}

export const paper = [
	art("paper", "tape-plain", "washi tape", ["#F7D6DE"], "0 0 160 40", (c) => (
		<>
			<path d={TAPE} fill={c[0]} opacity=".88" />
			<path d="M30 12 L140 11" stroke="#fff" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" />
		</>
	)),

	art("paper", "tape-gingham", "gingham tape", ["#F7A8BC"], "0 0 160 40", (c) => (
		<PatternTape fill="#FFF6F4">
			{(id) => (
				<pattern id={id} width="12" height="12" patternUnits="userSpaceOnUse">
					<rect width="6" height="12" fill={c[0]} opacity=".55" />
					<rect width="12" height="6" fill={c[0]} opacity=".55" />
				</pattern>
			)}
		</PatternTape>
	)),

	art("paper", "tape-dots", "polka-dot tape", ["#FFE29A", "#FFFFFF"], "0 0 160 40", (c) => (
		<PatternTape fill={c[0]}>
			{(id) => (
				<pattern id={id} width="14" height="14" patternUnits="userSpaceOnUse">
					<circle cx="4" cy="4" r="2.6" fill={c[1]} />
					<circle cx="11" cy="11" r="2.6" fill={c[1]} />
				</pattern>
			)}
		</PatternTape>
	)),

	art("paper", "tape-floral", "flower tape", ["#E3EBD5", "#F7A8BC"], "0 0 160 40", (c) => (
		<>
			<path d={TAPE} fill={c[0]} opacity=".92" />
			{[24, 58, 92, 126].map((x, i) => (
				<g key={x} transform={`translate(${x} ${i % 2 ? 24 : 16})`}>
					{[0, 72, 144, 216, 288].map((r) => (
						<circle key={r} cx={Math.cos((r * Math.PI) / 180) * 4.5} cy={Math.sin((r * Math.PI) / 180) * 4.5} r="3.6" fill={c[1]} />
					))}
					<circle r="2.4" fill="#FFE29A" />
				</g>
			))}
		</>
	)),

	art("paper", "paperclip", "paper clip", ["#B9C2CC"], "0 0 40 100", (c) => (
		<path d="M28 30 L28 78 C28 92 10 92 10 78 L10 18 C10 6 32 6 32 18 L32 74 C32 82 20 82 20 74 L20 30" fill="none" stroke={c[0]} strokeWidth="4" strokeLinecap="round" />
	)),

	art("paper", "pushpin", "push pin", ["#F48FB1"], "0 0 60 90", (c) => (
		<>
			<path d="M30 52 L30 86" stroke="#9AA3AD" strokeWidth="3" strokeLinecap="round" />
			<path d="M14 50 L46 50 L40 30 L20 30 Z" fill={c[0]} {...line(2)} />
			<circle cx="30" cy="22" r="17" fill={c[0]} {...line(2.2)} />
			<circle cx="24" cy="16" r="4.5" fill="#fff" opacity=".7" />
		</>
	)),

	art("paper", "torn-paper", "torn paper", ["#FFFDF7"], "0 0 140 90", (c) => (
		<>
			<path d="M8 10 L132 6 L130 70 L122 74 L116 68 L108 76 L100 70 L92 78 L84 70 L76 76 L68 70 L60 78 L52 70 L44 76 L36 70 L28 78 L20 70 L12 76 L6 70 Z" fill="#000" opacity=".06" transform="translate(3 4)" />
			<path d="M8 10 L132 6 L130 70 L122 74 L116 68 L108 76 L100 70 L92 78 L84 70 L76 76 L68 70 L60 78 L52 70 L44 76 L36 70 L28 78 L20 70 L12 76 L6 70 Z" fill={c[0]} stroke="#E8DED2" strokeWidth="1.5" strokeLinejoin="round" />
			{[24, 38, 52].map((y) => (
				<path key={y} d={`M18 ${y} L120 ${y - 1}`} stroke="#BFD3EA" strokeWidth="1" />
			))}
		</>
	)),

	art("paper", "stamp", "postage stamp", ["#FFFFFF", "#F7A8BC"], "0 0 80 96", (c) => (
		<>
			<rect x="4" y="4" width="72" height="88" fill={c[0]} />
			<rect x="4" y="4" width="72" height="88" fill="none" stroke="#F3ECE6" strokeWidth="7" strokeDasharray="0 9" strokeLinecap="round" />
			<rect x="14" y="14" width="52" height="60" fill={c[1]} {...line(1.6)} />
			<g transform="translate(22 24) scale(.36)">
				<path d={HEART_PATH} fill="#fff" />
			</g>
			<text x="40" y="86" textAnchor="middle" fontSize="8" fill={INK} fontFamily="ui-serif, Georgia, serif">
				xo · 1¢
			</text>
		</>
	)),
];
