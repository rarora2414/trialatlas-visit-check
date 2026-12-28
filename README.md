# TrialAtlas Visit Check

HL7 Break the Code · Fall 2026 · Classroom app v0.1

## Launch instructions

1. Open the [Visit Check entry page](https://rarora2414.github.io/trialatlas-visit-check/index.html).
2. Under **Connect a practice chart**, copy the launch address shown by the app. You can also copy this [launch address](https://rarora2414.github.io/trialatlas-visit-check/launch.html).
3. In the same browser session, open the [SMART Health IT practice launcher](https://launch.smarthealthit.org/). Select **Provider EHR Launch**, **FHIR R4** and authorization enabled. Paste the Visit Check launch address. Choose a fictional patient with a dated weight in kilograms. Follow any prompts.
4. After authorization, the browser returns to the [Visit Check entry page](https://rarora2414.github.io/trialatlas-visit-check/index.html). Check that it shows **SMART practice chart**, the selected fictional patient, a dated weight in kg and an empty draft marked **Missing**.
5. Enter the displayed weight to check **Match**, then enter a different positive weight to see **Review**. Enter a reason, apply the chart weight to the draft, and check that the chart remains unchanged. Select another measurement to clear the draft and history. Select **End session** when finished.

After End session, a new launch in the same browser tab asks you to choose **Start a new practice visit** before signing in again.

Use the public SMART settings in Requirement 3 if the launcher asks for them. **Try fictional visit** is an offline rehearsal. The credential demonstration needs the SMART practice launch.

The [demo source](https://github.com/rarora2414/trialatlas-visit-check/tree/4c7afec21f0b5ee9251770c82aa43569aff09007) is pinned to the filmed release. The later End session fix keeps browser history and late replies from reopening a closed visit.

## Requirement 1: Working app and clear purpose

A study coordinator can copy the wrong weight into a study draft even when the number looks valid. Visit Check compares one dated weight from a read-only chart with the draft. A mismatch requires a reason before correction. The coursework notes describe a starter with a patient summary and QR sharing. Visit Check adds a separate coordinator workflow for comparison, reasoned correction and temporary history.

## Requirement 2: FHIR data retrieval and use

The app connects to the SMART Health IT practice sandbox (FHIR R4). In [app/app.js](app/app.js), `client.patient.read()` reads the selected **Patient**, and the app checks that the returned ID matches the authorized patient. Then `client.request()` asks for **Observation** using `patient`, body-weight code `29463-7`, and `_count=100`. The Observation’s subject must refer to that Patient. The app also checks for a valid measurement date, a positive UCUM kilogram value, and final, amended, or corrected status. It shows the dated weight and record ID for comparison. The selected Observation supplies the displayed number and unit. Changing the measurement clears earlier draft work.

## Requirement 3: SMART workflow and settings

| Mandatory SMART row | What this app does and what to show |
| --- | --- |
| Launch type | **Provider EHR Launch, FHIR R4.** The SMART Health IT launcher opens the app’s `launch.html` with `iss` and an EHR launch context. The launcher’s patient selection supplies the context used for the chart. |
| FHIR server base URL (iss) | The R4 practice launcher supplies the FHIR base URL in `iss`. The app accepts the configured SMART Health IT origin `https://launch.smarthealthit.org` and uses the FHIR base path supplied at launch. fhirclient looks for `.well-known/smart-configuration` at that base, with FHIR metadata as its fallback. Show the actual sandbox configuration from the launcher. |
| Client ID | `trialatlas-visit-check` publicly identifies this app. It is neither a client secret nor the temporary access token. This public browser app uses no client secret. |
| Scopes | `launch` requests the EHR launch context. `patient/Patient.read` asks to read the selected patient record, and `patient/Observation.read` asks to read that patient’s measurements. The sandbox decides what it grants and may grant less than requested. The app proceeds only when the authorized patient and needed reads are available. |
| Redirect URI | The library resolves the configured relative `index.html` next to `launch.html`. The configured public return address is [https://rarora2414.github.io/trialatlas-visit-check/index.html](https://rarora2414.github.io/trialatlas-visit-check/index.html). The complete return address, including scheme, host, and path, must match the launcher or client registration. |
| Starting authorization — FHIR.oauth2.authorize() | In [app/app.js](app/app.js), `start()` checks the launch parameters and origin, creates state for this session, and calls `FHIR.oauth2.authorize()` with the public client ID, scopes, return address, and required PKCE. The library discovers the SMART endpoints and redirects the browser to the authorization server. |
| Completing authorization — FHIR.oauth2.ready() | On return, the app checks for a code and matching state. `FHIR.oauth2.ready()` exchanges the code for a temporary access token when needed and prepares the authorized client. The app checks for a token, the practice server, and the authorized patient. It then reads Patient and Observation through that client. |

The bundled SDK is fhirclient 3.0.2. Show the actual code in `app/app.js` and explain how the launcher, redirects, authorization code, token, patient context and FHIR calls connect. Keep all temporary values off screen. [SDK reference](https://docs.smarthealthit.org/client-js/api.html) · [Bundled license](app/vendor/LICENSE)

## Requirement 4: Accurate and understandable information

The chart shows the dated measurement with its returned precision and in kg. The app compares the entered weight to that same returned value. A blank or invalid draft shows **Missing**. A different positive value shows **Review** and needs a reason before correction. An empty page of matching observations and a failed request get different messages. Neither can establish that the full chart has no weight. The app reads one results page, skips ineligible measurements, and never changes the chart.

## Requirement 5: Responsible development

Only use fictional patients from the practice sandbox. The bundle disables the fhirclient debug messages that could print temporary sign-in details. Keep access tokens, temporary codes, passwords, and secrets out of the repository, recording, screenshots and submitted links. The SMART library uses browser session storage during authorization. **End session** clears local draft and app authorization state. The practice site manages its own sign-in session. The draft history is temporary and the app makes read requests only. It supports the classroom comparison and does not maintain a clinical record.

Requirement 6: Not applicable

## Recording

Record your screen and microphone in OBS Studio. Show and explain Requirements 1–5 in your own words, including all seven SMART rows in the actual code. Aim for 6–8 minutes, with a strict maximum of 10:00. Check that the finished YouTube link plays for a signed-out reviewer.

**AI assistance.** OpenAI Codex drafted the app, tests and guide. Codex also helped review and revise these launch directions, the README and the bundled debug change. The supplied Fall guidance permits starter code, libraries and AI tools and requires the student to understand and explain the resulting app. The student gives their own explanation and reports their actual contribution and assistance.
