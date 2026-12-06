# Repository Guidelines

## Project Structure & Module Organization

`src/app` contains the Next.js application shell and styles; `src/components` contains the interface; `src/lib` contains browser-side storage logic; `public` contains the local PDF.js worker. Keep tests and additional assets in clearly named directories.

## Build, Test, and Development Commands

Install dependencies with `npm ci`. Run locally with `npm run dev`, check types with `npm run typecheck`, run tests with `npm test`, build with `npm run build`, and serve a production build with `npm run start`. Run relevant checks locally before submitting changes.

## Coding Style & Naming Conventions

Follow the conventions of the language and tooling introduced by the project. Use consistent indentation and descriptive names; avoid abbreviations that obscure intent. Add a formatter and linter configuration when the first code is introduced, and run them before requesting review. Keep changes focused and remove unused code and imports.

## Testing Guidelines

Tests use the Node.js test runner; run `npm test`. Name tests for the behavior they verify and include relevant edge cases. No coverage threshold is currently defined.

## Commit & Pull Request Guidelines

There is no Git history from which to infer a commit convention. Write concise, imperative commit subjects that describe the change, such as `Add document navigation`. Keep commits focused. Pull requests should explain the problem and approach, link relevant issues, and summarize the checks performed. Include screenshots or recordings for visible interface changes and call out configuration or migration steps.

## Security & Configuration

Do not commit credentials, private keys, or local secrets. Document required environment variables and provide a safe example configuration when configuration is introduced.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
