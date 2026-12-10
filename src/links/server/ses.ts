import "server-only";
import { SendEmailCommand, SESv2Client } from "@aws-sdk/client-sesv2";
import { env } from "./env";

let client: SESv2Client | null = null;

export async function sendSignInEmail(to: string, url: string): Promise<void> {
	client ??= new SESv2Client({ region: env().region });
	const html = `<!doctype html>
<html><body style="margin:0;padding:32px 16px;background:#FBE3E8;font-family:-apple-system,Helvetica,Arial,sans-serif;color:#4A3B40">
  <div style="max-width:420px;margin:0 auto;background:#FFFAF7;border-radius:24px;padding:32px 28px;text-align:center">
    <div style="font-size:40px;line-height:1">🌸</div>
    <h1 style="font-size:22px;margin:16px 0 8px;font-weight:600">hi senah ♡</h1>
    <p style="font-size:15px;line-height:1.5;margin:0 0 24px">here's your link to the studio.</p>
    <a href="${url}" style="display:inline-block;background:#F283B6;color:#fff;text-decoration:none;font-weight:600;padding:14px 28px;border-radius:999px">open the studio</a>
    <p style="font-size:12px;color:#8a7a80;margin:24px 0 0">this link works once and expires in 15 minutes.<br>didn't ask for it? you can ignore this email.</p>
  </div>
</body></html>`;
	const text = `hi senah ♡\n\nhere's your link to the studio:\n${url}\n\nthis link works once and expires in 15 minutes.`;
	await client.send(
		new SendEmailCommand({
			FromEmailAddress: `senah's studio <${env().fromEmail}>`,
			Destination: { ToAddresses: [to] },
			Content: {
				Simple: {
					Subject: { Data: "✿ your link to the studio", Charset: "UTF-8" },
					Body: { Html: { Data: html, Charset: "UTF-8" }, Text: { Data: text, Charset: "UTF-8" } },
				},
			},
		}),
	);
}
