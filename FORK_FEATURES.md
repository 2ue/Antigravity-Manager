# 2ue account onboarding

In Add account, the JSON / RT tab supports file selection (.json/.txt), pasted JSON and one-refresh-token-per-line text. JSON objects, arrays, exported accounts collections and nested token objects recognize refresh_token / refreshToken. Invalid JSON never falls back to regex extraction. Inputs are limited to 100 distinct accounts and 2 MiB. Credentials are passed to the existing add-account service, which refreshes access, resolves identity and persists through the native account store. Manual OAuth remains unchanged. No extra login layer is added.

Headless API: POST /api/accounts/batch-import with the existing native admin credential and JSON {"format":"json|text","content":"file contents"}. Existing {"entries":[...]} and bare-array inputs remain compatible. The normal per-account import result and token-manager reload are retained. Browser imports do not upload files to third-party sites.

Source: 2ue/Antigravity-Manager, branch fork-main. Container: ghcr.io/2ue/antigravity-manager. main is the upstream mirror. GitHub Actions build both frontend and backend from this source; Docker Hub is disabled by default.
