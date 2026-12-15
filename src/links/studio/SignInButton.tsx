"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";
import "./studio.css";

/** A button, not an auto-redirect, so email link scanners that pre-open URLs don't use up the one-time token. */
export function SignInButton({ token }: { token: string }) {
	const router = useRouter();
	const [state, setState] = useState<"ready" | "busy" | "expired">(token ? "ready" : "expired");
	return (
		<main className="st-center">
			<div className="st-card">
				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src="/links/flower-1.png" alt="" width={64} height={62} />
				{state === "expired" ? (
					<>
						<h1>that link expired — want a new one?</h1>
						<Link className="st-btn st-btn--primary" href="/links/studio" style={{ textDecoration: "none" }}>
							send a new link
						</Link>
					</>
				) : (
					<>
						<h1>welcome back ♡</h1>
						<button
							type="button"
							className="st-btn st-btn--primary"
							disabled={state === "busy"}
							onClick={async () => {
								setState("busy");
								if (await api.verify(token)) router.replace("/links/studio");
								else setState("expired");
							}}
						>
							{state === "busy" ? "opening…" : "tap to sign in"}
						</button>
					</>
				)}
			</div>
		</main>
	);
}
