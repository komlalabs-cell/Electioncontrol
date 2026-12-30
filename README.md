# Constituency Connect · v3.4.0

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

At [Quiz](https://electioncontrol.vercel.app/#Quiz) use Quiz studio, select Open to all, save 10–50 questions, then expand Owner · Publish saved draft. Enter the owner key and publish. Publishing replaces the current round. Verify a code in a controlled inbox, play and check a second browser. New rounds rank by correct answers, then lowest adjusted time, then earliest winning attempt number. The adjusted time is the server elapsed time in milliseconds multiplied by 1 + 0.15 × (attempt number − 1), rounded to the nearest millisecond. The best result remains visible when a player retries. A timed-out run counts as an attempt without replacing the best result. Network and server delays are included. Previously published rounds retain their old rules. Practice uses a separate local scoreboard. Email verification does not establish age or residence.

## 3. Storage

Google Drive is excluded. Attach a private Vercel Blob store. Private agent photos, camera originals and audio use the media prefix. Quiz artwork is uploaded separately at publication and served through a cacheable public route in a different prefix. Only publish artwork intended for public viewing. Use JPEG, PNG or WebP up to 100 KB per illustration and export vector art to one of these formats. Quiz drafts use IndexedDB. Never clear site data with pending uploads.

Staff changes append revision-ordered records to cc_records_v1. The old workspace record stays intact as a baseline. Concurrent writers use unique sequence numbers, bounded retries and local offline replay. Once journal writes begin, an older deployment will not see them. Do not roll back to a legacy writer without a migration. Snapshots in server memory are disposable. A cold worker rebuilds state by replaying committed updates. Plan compaction, retention and response pagination before high-volume long-term use.

## 4. Verify and operate

[Status](https://electioncontrol.vercel.app/api/status) reports the application release and backend version. Project checks service-only access after provisioning. Workspace checks required settings. Verify a real sign-in and a private upload separately.

Use two trusted browsers with synthetic staff. Schedule a visit while offline, reconnect and check that the queue clears. A visible candidate dashboard refreshes every 20 seconds when idle. Queued data is unencrypted in IndexedDB. Reopen and sign in with the same account to resume. Camera and GPS values are device claims. Staff chat is shared. Finance entries record expenses without transferring money.

## Reproducible checks

Run npm ci, npm test and npm run build. For the isolated integration and load checks use Node 24 with a built Stackwire v0.9.6 checkout at ../stackwire. No production credentials are required.

```sh
env -i PATH="$PATH" HOME="$HOME" NODE_ENV=test node integration.mjs
env -i PATH="$PATH" HOME="$HOME" NODE_ENV=test node load-test.mjs
```

The integration test exercises test-inbox OTP, roles, quiz, uploads with a Blob double, 100 agents, expenses and journal replay. The load test bulk-seeds 50,000 synthetic users and sessions in PGlite and computes 150,000 attempt outcomes for 50,000 ranked rows. It starts 1,000 concurrent calls then submits 1,000 completed runs through the local handlers and Fastify injection. It checks the top 50 before and after, plus total row count. It does not benchmark Vercel, hosted PostgreSQL, real email delivery or file transfer. In-memory tests bypass the production IP throttle. Use authorised staging tests and a recovery rehearsal before public launch.
