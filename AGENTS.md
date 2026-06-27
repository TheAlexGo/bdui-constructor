# Repository Guidelines

## Project Structure & Module Organization
- `src/` holds the React + TypeScript application code (`App.tsx`, `main.tsx`).
- `public/` is for static assets copied as-is by Vite.
- `index.html` is the Vite HTML entry point.
- Configuration lives at `vite.config.ts`, `tsconfig*.json`, and `eslint.config.js`.

## Build, Test, and Development Commands
- `npm run dev` starts the Vite dev server with HMR.
- `npm run build` type-checks (`tsc -b`) and produces a production build in `dist/`.
- `npm run preview` serves the production build locally for smoke checks.
- `npm run lint` runs ESLint across the repo.

## Coding Style & Naming Conventions
- TypeScript + React (ESM). Use 2-space indentation and no semicolons, matching `src/`.
- Prefer named exports for utilities and default exports for top-level components (e.g., `App`).
- Component files use `PascalCase.tsx`; hooks use `useX.ts` (e.g., `useTheme.ts`).
- Linting uses `@antfu/eslint-config` with React enabled; resolve lint errors before PR.
- Decompose all functionality as much as possible. Create simple and reusable components based on the single responsibility principle.
- Use the FSD approach. Don't put everything in one file; create folders and files if necessary. The file structure should be clear and understandable.
- Don't use React's namespace. No dotted references. If you need something from React, import it.
- All styles must be declared as tailwind selectors or in the `.module.css` file. Inline styles are not allowed where they are absolutely necessary.
- Document everything you can in Russian. Every interface field and every method should be described in detail to avoid unnecessary questions.

## Testing Guidelines
- No testing framework is configured yet. If adding tests, place them under `src/` and align with the chosen runner (e.g., `App.test.tsx`).
- Include minimal coverage for new logic, and document the runner and command in this file.
- Run `coderabbit --prompt-only`, let it run as long as it needs and fix any issues.
- Run `tsc --noEmit -p tsconfig.app.json`, let it run as long as it needs and fix any issues.
- Run `eslint --fix`, let it run as long as it needs and fix any issues.

## Commit & Pull Request Guidelines
- No Git history is present in this repo to infer conventions. Use short, imperative commit messages (e.g., “Add layout panel”).
- PRs should describe the change, link relevant issues, and include screenshots for UI changes.
- Keep PRs focused; prefer small, reviewable diffs.

## Configuration Tips
- If you add environment variables, document them in `README.md` and avoid committing secrets.
- Keep `tsconfig*.json` and `vite.config.ts` updates minimal and justified.
