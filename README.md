# Constituency Connect · v3.3.0

Komla Labs field reporting and education quiz pilot. Use synthetic data until live acceptance, security, retention and capacity reviews are complete. Public home at /, local staff demo at /#Ops, private sign-in at /#Login and quiz at /#Quiz. The demo never syncs.

## 1. Connect the private workspace

1. In the [Stackwire dashboard](https://stackwire-web.vercel.app/dashboard) select **electioncontrol-staging** for pilot tests. Locate the project API keys. Copy the service key and anonymous key from that same project. Use the original secure copy if masked. Do not rotate shared keys casually. Keep pilot and real data in separate projects.
2. In [Election Control settings](https://vercel.com/komlalabs-1740s-projects/electioncontrol/settings/environment-variables) add each variable below separately. Choose **Production** only and keep secrets sensitive. No quotation marks, public prefixes or secrets in Git, screenshots or chat.
   - STACKWIRE_SERVICE_KEY holds the service key.
   - STACKWIRE_ANON_KEY holds the anonymous key.
   - OPERATIONS_OWNER_KEY is a new random 64-character hexadecimal password. Generate and save it in a password manager. Alternatively run `openssl rand -hex 32` locally. This is your owner sign-in key.
   - Keep the existing BLOB_READ_WRITE_TOKEN. Confirm the connected Blob store is private.
3. After saving changes use Deployments → latest production build → Redeploy. Open [private sign-in](https://electioncontrol.vercel.app/#Login) and enter only the owner key. The first successful setup creates cc_records_v1 with service-only access. An existing legacy operations/v1.json blocks initialization until migrated. Preserve it.
4. Open Team and create individual staff accounts. Copy each generated key once and share through a secure channel. Only the owner can provision, disable or rotate keys. Check an Agent can schedule a visit and a Candidate can see it. An Accountant should review a test expense. Staff use keys, quiz players use email codes.

## 2. Enable email codes

In [Resend](https://resend.com/domains) verify a sending domain and create a sending API key. Under **stackwire-api** in [Vercel](https://vercel.com/komlalabs-1740s-projects/stackwire-api/settings/environment-variables) set RESEND_API_KEY and RESEND_FROM_EMAIL (a sender on that domain) if missing. Check for project-specific overrides and other tenants before changing shared defaults. Redeploy stackwire-api. In Stackwire authentication enable email OTP with Resend for the pilot project. Disable development delivery for real tests.

At [Quiz](https://electioncontrol.vercel.app/#Quiz) use Quiz studio, select Open to all, save 10–50 questions, then expand Owner · Publish saved draft. Enter the owner key and publish. Publishing replaces the current round. Verify a code in a controlled inbox, play and check a second browser. Ranking uses best correct count, fewer attempts, then cumulative server time including network delays. Starting a retry takes the previous entry off the board until submission. An expired attempt costs the full time allowance. Only the top 50 aliases are shown. Email verification does not establish age, residence or unique voter identity. Practice, roster checks and draft editing remain local. No prize payouts are automated.

## 3. Optional restricted Drive archive

1. In [Google Cloud](https://console.cloud.google.com/) create or select a dedicated project. Enable Google Drive API. Configure Google Auth Platform branding, audience and data access. Add the Drive owner as a test user for external testing. Request only https://www.googleapis.com/auth/drive.file.
2. Create an OAuth client of type Web application. Set the authorized redirect URI to https://developers.google.com/oauthplayground exactly. Save its ID and secret.
3. In [OAuth Playground](https://developers.google.com/oauthplayground/) use the settings gear, select your own OAuth credentials and offline access, and enter the client ID and secret. Authorize the drive.file scope as the folder owner. Exchange the authorization code for tokens. Save the refresh token privately. If absent, request consent again. External testing tokens may expire quickly. Finish the appropriate production consent configuration before relying on archiving.
4. In Playground Step 3 use POST to https://www.googleapis.com/drive/v3/files with Content-Type application/json and this request body to create a private app-accessible folder.

```json
{"name":"Election Evidence","mimeType":"application/vnd.google-apps.folder"}
```

5. In **electioncontrol** Production add GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN and GOOGLE_DRIVE_FOLDER_ID (the returned id, not the URL). Redeploy and sign in again.
6. Capture a synthetic site photo and verify a stamped copy in the private folder. Check the Evidence screen for pending archives and retry as owner. Originals stay in private Blob. Non-chat visit attachments are eligible for Drive. Chat files stay in Blob. One folder is used, with agent and visit identifiers in filenames. No per-agent folders or background Drive retry worker. Check for orphaned uploads after conflicts.

## 4. Verify and operate

[Status](https://electioncontrol.vercel.app/api/status) reports the Stackwire health version. Project checks the service-only policy after provisioning. Workspace also checks presence of owner and Blob settings. Drive settings indicates presence only. Verify real writes, code delivery and Drive files separately.

On a trusted test device sign in online, disconnect, schedule a visit and reconnect. Verify the queue clears and the active dashboard updates within a polling interval (20 seconds plus network time). Queued operations are stored unencrypted in IndexedDB. Keep the session open or reopen and sign in as the same account. Server rejections need review. Never clear site data while pending. No closed-app sync guarantee. GPS and timestamps are device claims. The team channel is shared. Finance entries only record payments.

This pilot uses a revision-checked compressed operations record (950,000 base64 characters maximum) and separate quiz player records. Media limit 3 MB per request with additional encoding limits. Before large-scale use split operations into transactional tables, load test, review provider quotas and rate limits, verify backups and restores, and establish appropriate privacy and eligibility controls. Do not upload voter rolls or identity documents to this pilot.

## Development

Run npm ci, npm test and npm run build. For integration testing use Node 24 and a built Stackwire v0.9.5 checkout alongside this repository at ../stackwire. Run `env -i PATH="$PATH" HOME="$HOME" NODE_ENV=test node integration.mjs` from a clean checkout. It uses an isolated in-memory API, test inbox and simulated Blob and Drive. No live keys required.
