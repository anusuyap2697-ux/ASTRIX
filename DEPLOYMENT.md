# Deploy the ASTRIX SEVA AI workflow

This package is the ASTRIX main snapshot supplied by the owner, with the SEVA AI web app added at the repository root. The snapshot contained only README.md, so its original deployed source and hosting configuration could not be inspected. No production site was changed.

## Build and test

Run from the repository root with Node.js 22+:

    npm run build
    npm test
    node scripts/test-providers.mjs

No npm application dependencies are needed. The deployable Worker is dist/server/index.js. A static-only host cannot run the authenticated API or store cases.

## Configure the existing host before deployment

Confirm the existing website URL and host. If it already runs a Cloudflare Worker, use its existing Worker identity and domain; do not deploy a second Worker to replace the live site by accident. If it runs static hosting, keep the current deployment and choose an appropriate Worker/API hosting integration first.

For a dedicated Cloudflare Workers deployment, copy wrangler.example.jsonc to wrangler.jsonc. Supply your own Worker name, dedicated DB name/ID, and Firebase Web App config. The exported identity mode fails closed unless Firebase is configured. Never set SEVA_TRUST_SITES_IDENTITY=true on a generic/public host: that opt-in is only for a private ChatGPT Site whose trusted gateway supplies the identity headers.

1. In the dedicated SEVA AI Firebase project, enable Google, copy the Web App config, and add the final hostname to Authentication → Settings → Authorized domains.
2. Create/use the dedicated D1 database. Confirm that the DB identity belongs to SEVA AI and inspect existing migrations before applying anything. For a new database, run the supplied initial D1 migration using the configured Wrangler CLI: `wrangler d1 migrations apply DB --remote`. Do not replay it into an unrelated existing dataset.
3. Set FIREBASE_STAFF_UIDS after the approved supervisor has signed into this Firebase project once; use the Firebase Authentication Users UID. An unlisted Google user is a citizen, not a supervisor.
4. Build, deploy via the authorized deployment account, and test with two accounts: as citizen submit a legitimate test issue; as supervisor start review, record evidence and close; as citizen verify the updated timeline and that a second citizen cannot access the case. Do not publicize or make the old repository public as part of this.
5. Leave Supabase retrieval off until project access, approved FAQs, and secure server configuration are available. Do not paste keys into Git or chat.

## Status and rollback

The private preview and the intended ASTRIX deployment are separate. This archive does not migrate existing tickets. Back up and reconcile records before changing an existing live database or switching from site identities to Firebase UIDs. A deployment should be rolled back through the existing host, preserving the database. There is no demo mode or simulated complaint button in the application.
