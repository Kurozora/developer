# Contributing to Kurozora Developer Docs

Thank you for your interest in contributing to the [Kurozora Developer](https://developer.kurozora.app) documentation site!

For broader ecosystem contribution guidelines, see [docs/contributing.md](docs/contributing.md) or visit [developer.kurozora.app/contributing](https://developer.kurozora.app/contributing).

## Prerequisites

- [Node.js](https://nodejs.org/) 20 or later
- npm (bundled with Node.js)

## Local Setup

1. Fork this repository and clone your fork locally.
2. Install dependencies:

   ```bash
   npm ci
   ```

3. Start the local VitePress dev server:

   ```bash
   npm run docs:dev
   ```

4. Build the production site locally to verify there are no broken links or build errors:

   ```bash
   npm run docs:build
   ```

5. Preview the production build (optional):

   ```bash
   npm run docs:preview
   ```

## Commit Messages

Please follow [Conventional Commits](https://www.conventionalcommits.org/) for commit messages (for example: `docs: clarify pagination cursor behavior`, `fix: update Swift SDK install snippet`, `chore: clean up workflow config`).

## Pull Request Guidelines

- Create a focused branch from `master` for each change.
- Keep pull requests concise and scoped to a single topic or fix.
- Verify that `npm run docs:build` succeeds locally without warnings or dead-link errors before opening a PR.
- Include a clear description of what changed and why.
