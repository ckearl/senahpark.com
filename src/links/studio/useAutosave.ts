"use client";

import { useEffect, useRef, useState } from "react";
import type { PageDoc } from "../schema";

export type SaveResult = { ok: true; rev: number } | { ok: false; conflict: true; rev: number };
export type SaveFn = (doc: PageDoc, rev: number) => Promise<SaveResult>;
export type SaveStatus = "idle" | "saving" | "saved" | "conflict" | "error";

export const AUTOSAVE_DEBOUNCE_MS = 1000;
const BACKOFF = [2000, 4000, 8000];

/**
 * Saves `doc` ~1s after it stops changing. One request at a time (the newest doc waits its turn);
 * stops on conflict until the caller reloads (pass a new `initialRev`); retries network errors with backoff;
 * flushes when the tab is hidden.
 */
export function useAutosave(
	doc: PageDoc,
	initialRev: number,
	save: SaveFn,
	opts: { paused?: boolean; resetKey?: number } = {},
): { status: SaveStatus; rev: number } {
	const { paused = false, resetKey = 0 } = opts;
	const [status, setStatus] = useState<SaveStatus>("idle");
	const [rev, setRev] = useState(initialRev);

	const r = useRef({
		rev: initialRev,
		saved: doc,
		pending: null as PageDoc | null,
		inFlight: false,
		conflict: false,
		attempt: 0,
		timer: null as ReturnType<typeof setTimeout> | null,
		save,
		paused,
	});
	r.current.save = save;
	r.current.paused = paused;

	// caller reloaded after a conflict (new rev): start fresh from this doc
	useEffect(() => {
		const s = r.current;
		s.rev = initialRev;
		s.saved = doc;
		s.pending = null;
		s.conflict = false;
		s.attempt = 0;
		if (s.timer) clearTimeout(s.timer);
		s.timer = null;
		setRev(initialRev);
		setStatus("idle");
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [initialRev, resetKey]);

	const flushRef = useRef<() => Promise<void>>(async () => {});
	flushRef.current = async () => {
		const s = r.current;
		if (s.timer) {
			clearTimeout(s.timer);
			s.timer = null;
		}
		if (s.inFlight || s.conflict || s.paused || !s.pending) return;
		const doc = s.pending;
		s.pending = null;
		s.inFlight = true;
		setStatus("saving");
		try {
			const res = await s.save(doc, s.rev);
			s.inFlight = false;
			if (!res.ok) {
				s.conflict = true;
				setStatus("conflict");
				return;
			}
			s.rev = res.rev;
			s.saved = doc;
			s.attempt = 0;
			setRev(res.rev);
			if (s.pending) schedule(AUTOSAVE_DEBOUNCE_MS);
			else setStatus("saved");
		} catch {
			s.inFlight = false;
			s.pending ??= doc;
			setStatus("error");
			schedule(BACKOFF[Math.min(s.attempt++, BACKOFF.length - 1)]);
		}
	};

	function schedule(ms: number) {
		const s = r.current;
		if (s.timer) clearTimeout(s.timer);
		s.timer = setTimeout(() => void flushRef.current(), ms);
	}

	useEffect(() => {
		const s = r.current;
		if (doc === s.saved || s.conflict) return;
		s.pending = doc;
		if (!s.inFlight && !s.paused) schedule(AUTOSAVE_DEBOUNCE_MS);
		 
	}, [doc]);

	// resume after a pause
	useEffect(() => {
		const s = r.current;
		if (!paused && s.pending && !s.inFlight) schedule(AUTOSAVE_DEBOUNCE_MS);
		 
	}, [paused]);

	useEffect(() => {
		const onHide = () => document.visibilityState === "hidden" && void flushRef.current();
		document.addEventListener("visibilitychange", onHide);
		const s = r.current;
		return () => {
			document.removeEventListener("visibilitychange", onHide);
			if (s.timer) clearTimeout(s.timer);
		};
	}, []);

	return { status, rev };
}
