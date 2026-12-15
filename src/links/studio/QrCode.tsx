"use client";

import { useMemo, useRef } from "react";
import QRCode from "qrcode";
import { FLOWER_PATH } from "../stickers/flowerPath";
import { contrastRatio } from "../theme/color";
import { shortUrl } from "../short";

const QUIET = 4; // modules of white border scanners need
const FALLBACK_INK = "#4a3b40";

/** Her short link as a QR code, in her page's colors with her flower in the middle. */
export function QrCode({ name, colors }: { name: string; colors: { text: string; accent: string } }) {
	const ref = useRef<SVGSVGElement>(null);
	const ink = contrastRatio(colors.text, "#ffffff") >= 4.5 ? colors.text : FALLBACK_INK;

	const { size, path } = useMemo(() => {
		// level H survives the flower covering the middle
		const { modules } = QRCode.create(shortUrl(name), { errorCorrectionLevel: "H" });
		const n = modules.size;
		const hole = Math.ceil(n * 0.22) | 1;
		const lo = (n - hole) / 2;
		let d = "";
		for (let r = 0; r < n; r++) {
			for (let c = 0; c < n; c++) {
				if (!modules.get(r, c)) continue;
				if (r >= lo && r < lo + hole && c >= lo && c < lo + hole) continue;
				d += `M${c + QUIET} ${r + QUIET}h1v1h-1z`;
			}
		}
		return { size: n + QUIET * 2, path: d };
	}, [name]);

	const mid = size / 2;
	const flower = size * 0.2;

	function download() {
		const svg = ref.current;
		if (!svg) return;
		const src = new XMLSerializer().serializeToString(svg);
		const img = new Image();
		img.onload = () => {
			const canvas = document.createElement("canvas");
			canvas.width = canvas.height = 1024;
			const g = canvas.getContext("2d");
			if (!g) return;
			g.drawImage(img, 0, 0, 1024, 1024);
			canvas.toBlob((blob) => {
				if (!blob) return;
				const a = document.createElement("a");
				a.href = URL.createObjectURL(blob);
				a.download = `senahpark-${name}.png`;
				a.click();
				setTimeout(() => URL.revokeObjectURL(a.href), 1000);
			}, "image/png");
		};
		img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(src)}`;
	}

	return (
		<div className="st-qr">
			<svg
				ref={ref}
				xmlns="http://www.w3.org/2000/svg"
				viewBox={`0 0 ${size} ${size}`}
				width="240"
				height="240"
				role="img"
				aria-label={`qr senahpark.com/${name}`}
				shapeRendering="crispEdges"
			>
				<rect width={size} height={size} fill="#ffffff" />
				<path d={path} fill={ink} />
				<g data-flower transform={`translate(${mid - flower / 2} ${mid - flower / 2}) scale(${flower / 100})`} shapeRendering="auto">
					<path d={FLOWER_PATH} fill={colors.accent} />
					<circle cx="50" cy="50" r="13" fill="#ffffff" />
				</g>
			</svg>
			<b>senahpark.com/{name}</b>
			<button type="button" className="st-btn st-btn--primary" onClick={download}>
				download
			</button>
		</div>
	);
}
