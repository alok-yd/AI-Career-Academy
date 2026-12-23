# Coding room and Judge0 setup

The Coding Practice Room uses Monaco Editor for the VS Code-style editing surface, Gemini for hints/reviews/live code observations and Judge0 for sandboxed compilation and execution.

## Configure the compiler

Set these values in the server environment (for Render, use the service's Environment settings). Never use NEXT_PUBLIC_ variables for compiler credentials.

- JUDGE0_API_URL: base URL of a Judge0 CE-compatible API, without a trailing slash. Example: https://ce.judge0.com for a quick integration test, or your managed/self-hosted endpoint for production.
- JUDGE0_AUTH_TOKEN: optional Judge0 authentication token.
- JUDGE0_AUTH_HEADER: optional custom auth header name; defaults to X-Auth-Token.
- JUDGE0_RAPIDAPI_KEY and JUDGE0_RAPIDAPI_HOST: set these when using a RapidAPI-hosted Judge0 endpoint.

The app fetches the active language catalogue from the configured Judge0 instance, so the language picker follows the installed compiler image rather than a hard-coded claim that every language runtime exists.

## Runtime controls

Each run is sent server-to-server to Judge0. The app applies a 2-second CPU limit, 5-second wall-clock limit, 128 MB memory limit, 1 MB file-size limit and disables network access for submissions. It limits each learner to 60 code-run / DSA submissions per UTC day. Judge0 credentials are never sent to the browser.

DSA problems use visible examples plus server-held hidden tests. Generated tests are saved in the top-level _privateCodingProblems collection and explicit Firestore rules deny browser read/write access. Only the authenticated server route reads these tests and evaluates the source through Judge0. Test outputs and expected values for hidden cases are not returned to the client.

## AI features

The live coach waits until the learner pauses typing, then requests a concise Gemini code review. It is debounced and rate-limited in the browser to avoid sending a request for every keystroke. Manual review, hints and Gemini-generated DSA problems use the existing server-side Gemini configuration (GEMINI_API_KEY and GEMINI_MODEL).

## Important deployment notes

- A Judge0 endpoint is an external compiler service. Merely adding the UI does not provision or operate a Judge0 instance.
- For production, use a managed plan or host Judge0 in infrastructure you control, and monitor its queue, availability, quotas and costs.
- The public Judge0 demo endpoint is suitable for integration testing, not a service-level guarantee for a commercial learning platform.
- Before production launch, complete load testing, abuse/rate-limit review, privacy review and browser testing for Monaco's worker loading and the chosen Judge0 provider.
