/**
 * Her five-petal flower (public/img/flower/flower1.png) as an SVG path in a 0 0 100 100 box:
 * round petals with deep notches between them, top petal pointing up.
 */
function polarPath(r: (phi: number) => number, steps = 240): string {
	const pts: string[] = [];
	for (let i = 0; i < steps; i++) {
		const phi = (i / steps) * Math.PI * 2 - Math.PI / 2;
		const rad = r(phi + Math.PI / 2);
		pts.push(`${(50 + rad * Math.cos(phi)).toFixed(2)} ${(50 + rad * Math.sin(phi)).toFixed(2)}`);
	}
	return `M${pts[0]} L${pts.slice(1).join(" L")} Z`;
}

export const FLOWER_PATH = polarPath((phi) => 31 + 18 * Math.pow(Math.abs(Math.cos((5 * phi) / 2)), 0.55));

/** Scalloped circle with n bumps, for the scallop shape and photo mask. */
export function scallopPath(n = 14, r = 44, bump = 5): string {
	return polarPath((phi) => r + bump * Math.abs(Math.cos((n * phi) / 2)) - bump / 2, 360);
}

export const SCALLOP_PATH = scallopPath();
export const HEART_PATH = "M50 88 C22 68 6 52 8 32 C10 16 24 8 36 10 C44 11 49 17 50 22 C51 17 56 11 64 10 C76 8 90 16 92 32 C94 52 78 68 50 88 Z";
export const BLOB_PATH = "M52 6 C70 4 90 16 94 36 C98 56 90 80 70 90 C50 98 26 94 14 78 C2 62 4 38 16 22 C26 10 38 7 52 6 Z";
export const ARCH_PATH = "M10 96 L10 46 C10 22 28 6 50 6 C72 6 90 22 90 46 L90 96 Z";
export const SQUIRCLE_PATH = "M50 4 C86 4 96 14 96 50 C96 86 86 96 50 96 C14 96 4 86 4 50 C4 14 14 4 50 4 Z";
export const STAR_PATH = (() => {
	const pts: string[] = [];
	for (let i = 0; i < 10; i++) {
		const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
		const r = i % 2 === 0 ? 46 : 21;
		pts.push(`${(50 + r * Math.cos(a)).toFixed(2)} ${(52 + r * Math.sin(a)).toFixed(2)}`);
	}
	return `M${pts.join(" L")} Z`;
})();
