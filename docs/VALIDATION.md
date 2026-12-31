# Validation — Download Portal v2.0

## Passed in the build environment

- Node.js syntax checks for JavaScript modules and local preview server.
- 12 automated tests: public-key configuration, input validation, installer URL validation, real API request structure with mocked responses, wrong/unverified code rejection, failed registration rejection, rate/network errors, typing demo and tab interactions, unconfigured status, no early registration/download, successful ordered flow, and verified DB retry.
- The registration controller test confirms automatic link activation occurs exactly once, only after the verified registration API returns true. A failed registration leaves the link without an href.
- Local preview server returned HTTP 200 for all three pages, JavaScript modules, stylesheet and logo.
- HTML static checks passed for unique IDs, all referenced local resources, and label/input associations.
- Site links and version/installer details match the supplied release screenshot and existing app documentation.

## Not live tested yet

- No Supabase project values or SMTP configuration were supplied. Therefore live OTP sending, database execution/SQL privilege validation and end-to-end real verification remain pending.
- The available Chromium executable did not have its browser binary installed in this environment. Visual browser rendering, mobile viewport inspection, browser accessibility, native download prompts and full browser automation remain pending. The provided automated tests use mocked browser/controller objects and mocked HTTP responses.
- The live GitHub asset URL and app URL were constructed using the supplied screenshot and project details; the actual download and live website have not been requested or independently verified.
- Initial backend settings and retention decisions remain with the project owner. The new portal is separate from the existing offline app and neither rebuilds nor changes its executable.

## Release condition

Use README.md to configure and deploy, then perform the acceptance checklist with real project keys and a verified SMTP sender before sharing the portal publicly. A direct public GitHub asset is not a strictly private download; the portal only controls its own registration workflow.
