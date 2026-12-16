import { useState } from "react";
import { LOOKS, PICKER, stitch } from "./letters";

export function JournalPreview({ letter, onLetter }: { letter: string; onLetter: (letter: string) => void }) {
	const [look, setLook] = useState(0);
	const { name, cover, thread } = LOOKS[look];
	const paths = stitch(letter);

	return (
		<section className="cs-try">
			<div>
				<div className="cs-book">
					<svg viewBox="0 0 320 430" role="img" aria-label={`${name}, stitched with the letter ${letter}`}>
						<rect x="34" y="28" width="264" height="388" rx="14" fillOpacity=".16" />
						<rect x="28" y="18" width="264" height="388" rx="13" fill="#fff" />
						<path d="M22 12H274A14 14 0 0 1 288 26V386A14 14 0 0 1 274 400H22Z" fill={cover} />
						<path d="M22 12H38V400H22Z" fillOpacity=".14" />
						<path d="M39.5 12V400" stroke="#fff" strokeOpacity=".16" strokeWidth="1.5" />
						<g fill="none" stroke="#000" strokeLinecap="round">
							<path strokeOpacity=".5" strokeWidth="2.4" d={paths.holes} />
							<path strokeOpacity=".28" strokeWidth="3.1" d={paths.shadow} />
							<path strokeWidth="2.9" stroke={thread} d={paths.floss} />
						</g>
					</svg>
				</div>
				<div className="cs-pick">
					<h2>See your initial on a journal</h2>
					<div className="cs-letters">
						{PICKER.map((p) => (
							<button key={p.letter} type="button" aria-label={`Show letter ${p.letter}`} aria-pressed={p.letter === letter} onClick={() => onLetter(p.letter)}>
								<svg viewBox={p.viewBox} aria-hidden="true">
									<path fill="currentColor" d={p.d} />
								</svg>
							</button>
						))}
					</div>
					<div className="cs-row cs-covers">
						{LOOKS.map((l, i) => (
							<button key={l.name} type="button" aria-label={l.name} aria-pressed={i === look} style={{ background: l.cover }} onClick={() => setLook(i)}>
								<svg viewBox="0 0 28 28" aria-hidden="true">
									<path d="M7 7 21 21M21 7 7 21" stroke={l.thread} strokeWidth="4" strokeLinecap="round" />
								</svg>
							</button>
						))}
					</div>
				</div>
			</div>
		</section>
	);
}
