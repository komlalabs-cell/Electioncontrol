# Constituency Connect · v3.1.1

Komla Labs — mobile field reporting and accounts pilot.

Run npm ci, npm test and npm run build. Serve dist/ on localhost or HTTPS. Vercel also serves api/ops.js. No data or keys belong in Git.

The default workspace uses synthetic local demo data and IndexedDB. Use Admin to preview roles. The demo is visible to everyone but records are local to the browser. Reset clears the local app records. Do not enter real personal information. Use Menu to open the independent practice quiz (#Quiz), JSON editor and QR code. Scores and quiz content are local only.

## Private pilot setup

Attach a dedicated private Vercel Blob store with BLOB_READ_WRITE_TOKEN and configure OPERATIONS_OWNER_KEY in Vercel production settings as a long random string (at least 32 alphanumeric characters). Redeploy. Open Admin → Private sign-in. The initial private workspace is empty. Add staff in Team, give each their access key privately, assign a visit, and use separate accounts to enter and approve payments. Refresh for changes. Keys are held in page memory until reload. Suspend or rotate in Team to revoke access. Changing the owner key requires a new deployment. Avoid sharing devices.

## Boundaries

This is a pilot. Private operations store a versioned-by-ETag JSON document plus private media. Conflicting writes require refresh and retry. Files are capped at 3 MB, pictures are resized and re-encoded. Camera source, GPS and client timestamp are claims, not proof of authenticity. Site maps load OSM tiles and may expose the area viewed to the tile service. Only share test data. The staff message channel is workspace-wide. Advances record payments and do not transfer funds. Manual refresh, no background uploads, continuous GPS, Drive, OTP, automated compliance filing or public competition backend. Before real use provide managed identity, tested backups, retention controls, transactional storage, security and load testing.

## 3.2.0
Public home is /, staff demo /#Ops, private /#Login, local quiz /#Quiz. Updates manages public profile and posts. Owner access setup above is still needed. Optional Drive archive uses production-only GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN (authorized writer), GOOGLE_DRIVE_FOLDER_ID. Use an isolated restricted folder. Only stamped visit copies are sent. Check Settings for failed archives. Review access, quotas, retention and storage before rollout.

Private sessions queue failed network writes for evidence, notes, expenses, messages and visits in IndexedDB. Use a trusted device. Reopen and sign back in with the same account if closed. Queued data is unencrypted locally. Network errors retry while open, server rejections require review. Concurrent changes can cause conflicts. Demo data never syncs.
