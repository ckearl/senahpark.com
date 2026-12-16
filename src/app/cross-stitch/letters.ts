/** Each letter: width | one hex number per row of squares. */
const FONT: Record<string, string> = {
	A: "16|7,1a,24,4c,88,118,3f0,6230,8430,8832,701c",
	B: "14|7c,18a,211,233,62,64,c2,18c3,2183,2326,1e1c",
	C: "10|e,31,61,c6,180,180,300,310,210,220,1c0",
	D: "14|1f6,208,414,432,262,62,c2,c2,1d84,2308,1cf0",
	E: "11|8e,131,a6,7c,20,f8,300,670,698,618,330,1c0",
	F: "17|fe1,307e,409c,4080,2320,fc0,1600,c400,10c00,11800,f000",
	G: "11|e,31,41,c6,c0,e2,7c,20c,418,430,3c0",
	H: "17|1e66,23c9,4091,41a6,2328,3f0,640,c640,10c40,11824,f018",
	I: "14|f7,13c,8,18,30,30,60,c0,c0,1d80,2300,1ce0",
	J: "14|77,8c,108,118,b0,30,60,18c0,24c0,2180,2300,1c00",
	K: "18|3cce,4791,4121,341,642,780,c80,18d80,21980,230c8,1e070",
	L: "15|e,d1,131,6e,c0,c0,180,180,3b00,4600,390c,f0",
	M: "23|387,d1a,1224,264c,4488,8d18,10a10,311a30,421c30,441832,38101c",
	N: "24|70e,1a31,2441,4c86,8900,11a00,21400,623400,843800,883000,702000",
	O: "14|d8,324,625,c1e,1808,1808,3010,2010,2020,10c0,f00",
	P: "15|fc,10a,211,231,161,62,dc,18c0,2180,2300,1c00",
	Q: "13|78,184,302,606,c04,c04,1808,1188,1050,860,791,e",
	R: "15|fc,30a,411,433,62,7c,c8,c8,3188,4318,461d,3c0e",
	S: "16|20e,411,421,366,30d8,48c0,8980,9180,8300,4600,3c00",
	T: "17|fe1,307e,409c,4080,2300,300,600,c600,10c00,11800,f000",
	U: "12|703,83,86,184,30c,308,618,e18,830,8d2,70c",
	V: "14|1c06,2609,611,622,c40,c80,1900,1a00,1200,1400,800",
	W: "21|e020e,130611,30e21,31626,62c40,64c80,c9900,d1a00,91200,a1400,40800",
	X: "16|e1e,1131,1161,8c6,1c0,180,380,6310,8688,8c88,7870",
	Y: "13|702,885,118c,1388,718,618,230,9e0,1060,10c0,980,700",
	Z: "15|fe1,307e,401c,4020,2040,80,102,201,1c01,3f06,43f8",
};

export const LOOKS = [
	{ name: "Burgundy cover, pink thread", cover: "#4a201e", thread: "#e3a9b4" },
	{ name: "Yellow cover, rose thread", cover: "#ecd592", thread: "#b8566b" },
	{ name: "Red cover, gold thread", cover: "#c9361c", thread: "#efc567" },
	{ name: "Blue cover, raspberry thread", cover: "#5f9fd2", thread: "#a3123c" },
	{ name: "Gray cover, light blue thread", cover: "#8f8587", thread: "#b4d3ee" },
	{ name: "Black cover, raspberry thread", cover: "#25272b", thread: "#b3154a" },
];

type Chart = { w: number; h: number; squares: [col: number, row: number][] };

function chart(code: string): Chart {
	const [width, rows] = code.split("|");
	const w = Number(width);
	const lines = rows.split(",");
	const squares: Chart["squares"] = [];
	lines.forEach((hex, r) => {
		for (let c = 0; c < w; c++) if ((parseInt(hex, 16) >> (w - 1 - c)) & 1) squares.push([c, r]);
	});
	return { w, h: lines.length, squares };
}

const CHARTS = new Map(Object.entries(FONT).map(([letter, code]) => [letter, chart(code)]));

export const isLetter = (letter: string) => CHARTS.has(letter);

/** The small filled-square letters on the picker buttons. */
export const PICKER = [...CHARTS].map(([letter, { w, h, squares }]) => ({
	letter,
	viewBox: `0 0 ${w} ${h}`,
	d: squares.map(([c, r]) => `M${c} ${r}h.94v.94h-.94z`).join(""),
}));

const SIZE = 8;

/** Paths for a letter stitched into the bottom right corner of the journal. */
export function stitch(letter: string) {
	const { w, h, squares } = CHARTS.get(letter)!;
	const x0 = 268 - w * SIZE;
	const y0 = 378 - h * SIZE;
	const crosses = (shift: number) =>
		squares.map(([c, r]) => `M${x0 + c * SIZE + 0.8 + shift} ${y0 + r * SIZE + 0.8 + shift}l6.4 6.4m0-6.4l-6.4 6.4`).join("");
	const corners = [[0, 0], [SIZE, 0], [0, SIZE], [SIZE, SIZE]];
	return {
		floss: crosses(0),
		shadow: crosses(0.9),
		holes: squares.flatMap(([c, r]) => corners.map(([a, b]) => `M${x0 + c * SIZE + a} ${y0 + r * SIZE + b}h.01`)).join(""),
	};
}
