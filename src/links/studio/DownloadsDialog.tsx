"use client";

import { useEffect, useState } from "react";
import type { Download } from "@/app/cross-stitch/downloads";
import { api } from "./api";
import { useStudio } from "./context";
import { useEscape } from "./useEscape";

/** Excel dates have no time zone: write the wall-clock time she'd see here, not UTC. */
const localTime = (at: string) => {
	const d = new Date(at);
	return new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
};

const day = (at: string) => {
	const d = new Date(at);
	const year = d.getFullYear() === new Date().getFullYear() ? undefined : "numeric";
	return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year });
};

/** Who downloaded the cross-stitch pattern, how they found it, and which file. */
export function DownloadsDialog({ onClose }: { onClose(): void }) {
	const { notify } = useStudio();
	useEscape(onClose);
	const [rows, setRows] = useState<Download[] | null>(null);
	const [exporting, setExporting] = useState(false);

	useEffect(() => {
		api.listDownloads().then(
			(r) => setRows(r.downloads),
			() => (setRows([]), notify("couldn't load downloads")),
		);
	}, [notify]);

	async function exportExcel() {
		if (!rows?.length) return;
		setExporting(true);
		try {
			const { default: writeXlsxFile } = await import("write-excel-file/browser");
			const bold = { fontWeight: "bold" } as const;
			await writeXlsxFile(
				[
					[
						{ value: "date", ...bold },
						{ value: "name", ...bold },
						{ value: "found via", ...bold },
						{ value: "file", ...bold },
					],
					...rows.map((r) => [{ value: localTime(r.at), format: "yyyy-mm-dd hh:mm" }, r.name, r.source, r.file]),
				],
				{ columns: [{ width: 18 }, { width: 24 }, { width: 14 }, { width: 8 }] },
			).toFile(`cross-stitch-downloads-${new Date().toLocaleDateString("en-CA")}.xlsx`);
		} catch {
			notify("couldn't export");
		} finally {
			setExporting(false);
		}
	}

	return (
		<div className="st-dialog-backdrop" onClick={onClose}>
			<div className="st-dialog st-downloads" role="dialog" aria-label="downloads" onClick={(e) => e.stopPropagation()}>
				<h2>downloads</h2>
				<div className="st-downloads-head">
					<b>{rows ? rows.length : "…"}</b>
					<button type="button" className="st-btn st-btn--primary" disabled={!rows?.length || exporting} onClick={exportExcel}>
						{exporting ? "exporting…" : "export to excel"}
					</button>
				</div>
				{rows?.length ? (
					<div className="st-downloads-scroll">
						<table className="st-downloads-table">
							<thead>
								<tr>
									<th>date</th>
									<th>name</th>
									<th>found via</th>
									<th>file</th>
								</tr>
							</thead>
							<tbody>
								{rows.map((r, i) => (
									<tr key={`${r.at}${i}`}>
										<td>{day(r.at)}</td>
										<td>{r.name || "—"}</td>
										<td>{r.source}</td>
										<td>{r.file}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				) : null}
				<button type="button" className="st-link" onClick={onClose}>
					close
				</button>
			</div>
		</div>
	);
}
