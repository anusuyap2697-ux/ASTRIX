# SEVA AI

**Smart Citizen Complaint Resolution and Supervisor Review**  
Hackathon project report · Software-only prototype · 21 December 2026

## 1. Abstract

SEVA AI is a software-only civic complaint and support portal. Citizens sign in, submit a question or report, and see the answer or a tracking reference. The server applies rule-based triage to detect the report category, a language hint and priority. It answers a supported general question from approved FAQ wording; unresolved reports become persistent tickets for an authorized supervisor. The system does not claim a field repair is completed until staff records the verification. The private pilot uses a web interface, a Worker API and D1 case storage.

## 2. Problem and objectives

When citizen queries and complaints arrive through different channels, common answers are repeated, details are lost, and open issues can be mistaken for resolved ones. SEVA AI aims to capture consistent information, route questions and actionable reports differently, show the current status to the citizen, and prevent closure without supervisor evidence. It is a workflow prototype, not an official municipal dispatch service.

## 3. Users and responsibilities

Citizens submit a complaint or support question, add an area or landmark when relevant, and track their own requests. Supervisors see the ticket queue, review unresolved issues, post notes and close a ticket only when a resolution is verified. The server determines supervisor access; the client cannot grant a role.

## 4. Workflow

Sign in → Enter question or complaint → Categorize language hint, topic and priority → Check approved FAQ. If there is a safe match, show the approved answer and save an Answered record without a field ticket. Otherwise, create a ticket and show its reference in My requests. A supervisor opens the ticket, starts review, and posts a status update. If evidence is insufficient the case remains open; if the outcome is verified, staff records a note and closes the case. The citizen sees the updated history in the portal.

## 5. Architecture and modules

The browser runs a responsive HTML/CSS/JavaScript interface. A Cloudflare Worker provides authenticated API routes and performs input validation, FAQ matching and ticket transitions. D1 stores the case and timeline. The hosted pilot obtains verified identity from its private ChatGPT Sites gateway. Firebase Google sign-in and Supabase vector FAQ retrieval have adapters in the source, but are not enabled in the live pilot. No mobile app is part of this release.

## 6. Data and security

A case stores a generated reference, identity owner, complaint text, optional area, category, priority, status, timeline and timestamps. A per-owner request key prevents duplicate submissions on retry; a version number prevents stale staff actions from overwriting a newer state. Case lists are filtered to the signed-in owner unless the server authorizes the supervisor queue. Writes are validated and restricted to same-origin requests. No passwords, OTPs, payment details or other sensitive personal data should be entered in the complaint form.

## 7. Example scenario

A citizen reports that the streetlight near a bus stop is not working. It is categorized as a streetlight issue and assigned rule-based priority. The report is not a generic FAQ and is saved as an open case with a unique reference. A supervisor starts review and leaves the issue open until the repair is confirmed. The verified note appears in the citizen’s case timeline once the supervisor closes it.

## 8. Testing and status

Automated backend checks passed for authentication guards, owner isolation, same-origin writes, FAQ vs ticket routing, duplicate request handling, supervisor authorization, stale-update prevention and evidence-required closure. Provider adapters passed mock-response tests. The live-only version was published, with sample-fill controls and simulated workflow removed. End-to-end verification with the owner’s real signed-in account is still pending. No live Firebase or Supabase test is claimed.

## 9. Limitations and next steps

The pilot uses rule-based text classification, not a trained language or sentiment model. The app checks for new in-portal updates periodically; it does not send SMS, email or push messages. It does not dispatch a municipal team or autonomously verify a physical repair. Next: verify two real sign-ins (citizen and supervisor), connect the dedicated Firebase Web App, confirm authorized access to the SEVA AI Supabase project, and test approved FAQ retrieval with real project configuration.

## 10. Deployment and repository

Repository: anusuyap2697-ux/ASTRIX. The private preview and any production hosting are independent of the repository. The review package can be added as the seva-ai/ folder without replacing existing repository files. The supplied ASTRIX main snapshot contained only its README. The completed code was assembled into that snapshot. See DEPLOYMENT.md to configure an authorized host.
