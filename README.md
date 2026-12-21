# ASTRIX

## SEVA AI

Citizen complaint tracking and supervisor review for ASTRIX. The live flow is sign-in → report or question → FAQ or ticket → supervisor review → verified closure. The browser demo is not included.

## Review path

1. **Citizen:** sign in → enter a report → submit. Agent 1 uses local NLP to classify category, urgency and a cautious tone signal in English, Tamil, Tanglish and Tamil–English mixed reports. It uses Unicode tokenization and weighted phrases, not an LLM. Negation is considered for common urgent and frustration phrases; unfamiliar wording can still reach staff as a General ticket.
2. **FAQ branch:** ask “How can I track my complaint?” Agent 2 shows the approved answer. No field ticket is opened.
3. **Complaint branch:** Agent 3 creates a persistent reference. The Supervisor queue shows category, priority and case history.
4. **Supervisor:** open the case → enter a note → **Start review**. Leave it open if unverified. Enter the repair evidence and choose **Verify & close** only after verification.
5. **Citizen:** the updated status and public note are shown in **My requests**. This build checks for new in-app updates every 12 seconds while visible; no external message or real city-service dispatch is sent.

The live support desk requires sign-in. Reports are not connected to a municipal dispatch service.

## Source and verification

This folder is self-contained and can be added as seva-ai/ to an existing GitHub repository. Run these from the folder (Node 22+ with node:sqlite support):

    node scripts/build.mjs
    node scripts/test.mjs
    node scripts/test-providers.mjs

The generated Cloudflare Worker entry is dist/server/index.js. Apply migrations in drizzle/ to the project's dedicated D1 DB through the host, not on every request. The private Sites deployment supplies verified identity in the default AUTH_PROVIDER=sites mode. Standalone hosts must not trust headers supplied by visitors; set AUTH_PROVIDER=firebase on a generic host before exposing the API. Do not include this site's project ID when deploying a different copy.

## Real Google sign-in

Enable **Google** in a new dedicated Firebase project, add a Web App and authorize the final host. Configure FIREBASE_PROJECT_ID, FIREBASE_WEB_API_KEY and FIREBASE_APP_ID from the web config. Set AUTH_PROVIDER=firebase only for the intentional cutover. Use two Google accounts: a citizen and a supervisor. After the supervisor has signed in once, place that account's Firebase UID in FIREBASE_STAFF_UIDS. Staff status is enforced by Firebase UID on the server. Do not send passwords, OTPs, private keys or service-account JSON. Private Sites may additionally require ChatGPT access.

The Firebase connector is wired in code but not active until real project configuration is received and tested. **Supabase Auth is not required.** The optional Supabase FAQ vector search is off by default; the review can use the built-in approved answers. Only enable it after reviewing the SQL in supabase/ and seeding an approved FAQ set via scripts/seed-approved-faq.mjs. API keys are configured only in server settings. No submitted complaint or reference is sent to the embedding service.

For Vercel hosting, see [Vercel deployment](DEPLOYMENT.md#vercel-deployment-same-workflow-separately-configured-data).

### Built-in support guide

The **FAQs** section has 10 English/Tamil entries built from the same curated catalog Agent 2 uses. The desk recognizes supported English, Tamil and Tanglish versions of common questions. Only complete matched questions with no location/reference get an instant answer; a specific report, a mixed question/report, or an unknown question opens a staff ticket. The extra topics do not need an external model or vector database.
