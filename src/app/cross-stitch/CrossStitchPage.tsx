"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { JournalPreview } from "./JournalPreview";
import { FILE_LABELS, NAME_MAX, SOURCES, type DownloadRecord } from "./downloads";
import { isLetter } from "./letters";
import { FILES } from "./settings";

type FileChoice = keyof typeof FILES;

const TUTORIAL_URL = "https://www.tiktok.com/@senahpomaikai/video/7718882769606069518";
const BUTTON_TEXT = { pdf: "Download PDF", excel: "Download Excel", both: "Download both (.zip)" };
const DONE_TEXT = {
	pdf: "Your PDF is downloading. Happy stitching!",
	excel: "Your Excel file is downloading. Happy stitching!",
	both: "Your .zip file is downloading. Open it to find the PDF and the Excel file. Happy stitching!",
};

/** Reads the boxes themselves: browsers restore them when you leave and come back, without telling React. */
function readForm(form: HTMLFormElement) {
	const data = new FormData(form);
	const pdf = data.has("pdf");
	const excel = data.has("excel");
	const file: FileChoice | null = pdf && excel ? "both" : excel ? "excel" : pdf ? "pdf" : null;
	return { file, source: String(data.get("source") ?? ""), name: String(data.get("first-name") ?? "").trim() };
}

function download(href: string) {
	const a = document.createElement("a");
	a.href = href;
	a.download = href.split("/").pop()!;
	document.body.append(a);
	a.click();
	a.remove();
}

/** Best-effort: the download never waits on it. Shows up in the links studio under "downloads". */
function record(data: DownloadRecord) {
	fetch("/api/cross-stitch/download", {
		method: "POST",
		keepalive: true,
		headers: { "content-type": "application/json" },
		body: JSON.stringify(data),
	}).catch(() => {});
}

function WatchLink({ children }: { children: ReactNode }) {
	return (
		<a className="cs-watch" href={TUTORIAL_URL}>
			<svg viewBox="0 0 32 32" aria-hidden="true">
				<circle cx="16" cy="16" r="16" fill="#8a1735" />
				<path d="M13 10.5 22 16 13 21.5Z" fill="#fff" />
			</svg>
			{children}
		</a>
	);
}

export function CrossStitchPage() {
	const [file, setFile] = useState<FileChoice | null>("pdf");
	const [letter, setLetter] = useState("S");
	const [fileError, setFileError] = useState(false);
	const [sourceError, setSourceError] = useState(false);
	const [sent, setSent] = useState<{ file: FileChoice; name: string }>({ file: "pdf", name: "" });
	const [done, setDone] = useState(false);
	const formRef = useRef<HTMLFormElement>(null);
	const sideRef = useRef<HTMLDivElement>(null);
	const thanksRef = useRef<HTMLHeadingElement>(null);

	useEffect(() => setFile(readForm(formRef.current!).file), []);

	useEffect(() => {
		if (!done) return;
		thanksRef.current?.focus({ preventScroll: true });
		// "instant" because the site's root layout turns on smooth scrolling
		sideRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
	}, [done]);

	function onFile(e: ChangeEvent<HTMLInputElement>) {
		const { file } = readForm(e.target.form!);
		setFile(file);
		if (file) setFileError(false);
	}

	function onName(e: ChangeEvent<HTMLInputElement>) {
		const initial = e.target.value.trim().charAt(0).toUpperCase();
		if (isLetter(initial)) setLetter(initial);
	}

	function onSubmit(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();
		const { file, source, name } = readForm(e.currentTarget);
		setFileError(!file);
		setSourceError(!source);
		if (!file || !source) return;

		download(FILES[file]);
		record({ file: FILE_LABELS[file], source, name });
		setSent({ file, name });
		setDone(true);
	}

	return (
		<>
			<header>
				<Link className="cs-name" href="/" aria-label="senah">
					senah ⋆✴︎˚｡⋆
				</Link>
				<nav>
					<a href="https://www.tiktok.com/@senahpomaikai" aria-label="senah on TikTok">
						<Image src="/cross-stitch/tiktok.svg" alt="" width={24} height={24} />
					</a>
					<a href="https://www.instagram.com/senahpark_/" aria-label="senah on Instagram">
						<Image src="/cross-stitch/instagram.svg" alt="" width={24} height={24} />
					</a>
				</nav>
			</header>

			<main>
				<div className="cs-photo">
					<Image
						src="/cross-stitch/journals.jpg"
						alt="Seven journals in different colors on white linen, each with a cross-stitched script initial in the bottom corner"
						fill
						priority
						sizes="(min-width: 680px) 50vw, 100vw"
					/>
				</div>
				<div className="cs-side" ref={sideRef}>
					<form className="cs-col" ref={formRef} noValidate hidden={done} onSubmit={onSubmit}>
						<div className="cs-top">
							<h1>
								Free <span style={{ whiteSpace: "nowrap" }}>cross-stitch</span> alphabet pattern download
							</h1>
							<p>sharing the alphabet template I designed for my cross-stitch initial journals. hope you enjoy!!</p>
							<WatchLink>Watch the tutorial</WatchLink>
						</div>

						<fieldset>
							<legend>Select file(s) to download:</legend>
							<div className="cs-row">
								<label className="cs-card">
									<input type="checkbox" name="pdf" defaultChecked onChange={onFile} />
									<span>
										<b>PDF</b>
										<span>All 26 letters, ready to print</span>
									</span>
								</label>
								<label className="cs-card">
									<input type="checkbox" name="excel" onChange={onFile} />
									<span>
										<b>Excel</b>
										<span>Edit the letters or make your own</span>
									</span>
								</label>
							</div>
							<p className="cs-err" role="alert" hidden={!fileError}>
								Pick at least one to download.
							</p>
						</fieldset>

						<fieldset>
							<legend>How did you find this?</legend>
							<div className="cs-row">
								{SOURCES.map((s) => (
									<label key={s} className="cs-pill">
										<input type="radio" name="source" value={s} onChange={() => setSourceError(false)} />
										{s}
									</label>
								))}
							</div>
							<p className="cs-err" role="alert" hidden={!sourceError}>
								Pick one to get your template.
							</p>
						</fieldset>

						<div>
							<label className="cs-lab" htmlFor="first-name">
								First name <span>(optional)</span>
							</label>
							<input className="cs-input" id="first-name" name="first-name" type="text" autoComplete="given-name" maxLength={NAME_MAX} onChange={onName} />
						</div>

						<button className="cs-btn" type="submit">
							{file ? BUTTON_TEXT[file] : "Download"}
						</button>
					</form>

					<div className="cs-col" hidden={!done}>
						<div className="cs-top">
							<h1 ref={thanksRef} tabIndex={-1}>
								{sent.name ? `Thank you, ${sent.name}!` : "Thank you!"}
							</h1>
							<p>{DONE_TEXT[sent.file]}</p>
							<WatchLink>Watch the tutorial here</WatchLink>
						</div>
						<div className="cs-tip">
							<p>If you&apos;d like to give me a thank you, you can leave a tip here:</p>
							<div>
								<a className="cs-btn" href="https://venmo.com/senah">
									Venmo
								</a>
								<a className="cs-btn cs-alt" href="https://paypal.me/senahpark">
									PayPal
								</a>
							</div>
						</div>
						<p className="cs-help">
							<strong>Download not working?</strong> <a href={FILES[sent.file]}>Tap here to try again</a>, or open this page in Safari or Chrome.
						</p>
						<button className="cs-back" type="button" onClick={() => setDone(false)}>
							Back to the templates
						</button>
					</div>
				</div>
			</main>

			<JournalPreview letter={letter} onLetter={setLetter} />
		</>
	);
}
