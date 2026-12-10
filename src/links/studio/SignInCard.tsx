"use client";

import { useState } from "react";
import { api } from "./api";
import "./studio.css";

export function SignInCard() {
	const [email, setEmail] = useState("");
	const [sent, setSent] = useState(false);
	const [busy, setBusy] = useState(false);
	return (
		<main className="st-center">
			<form
				className="st-card st-signin"
				onSubmit={async (e) => {
					e.preventDefault();
					setBusy(true);
					await api.requestSignIn(email.trim()).catch(() => undefined);
					setBusy(false);
					setSent(true);
				}}
			>
				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src="/links/flower-1.png" alt="" width={64} height={62} />
				{sent ? (
					<>
						<h1>check your inbox</h1>
						<p>we sent a sign-in link to {email.trim()}. it works once, for 15 minutes.</p>
						<button type="button" className="st-link" onClick={() => setSent(false)}>
							use a different email
						</button>
					</>
				) : (
					<>
						<h1>hi senah ♡ — where should we send your sign-in link?</h1>
						<label className="st-field">
							<span>email</span>
							<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
						</label>
						<button className="st-btn st-btn--primary" disabled={busy}>
							{busy ? "sending…" : "send my link"}
						</button>
					</>
				)}
			</form>
		</main>
	);
}
