# Chorelendar

Calendar and to-do app for chores. One Expo (React Native) codebase runs on iPhone and,
through its web build inside Electron, on Windows (and later Mac and web).

## How changes are made
- Every change starts on a new branch from an up-to-date `main` (`git switch main && git pull && git switch -c <type>/<short-name>`).
- Open a pull request into `main`. It can only merge once the **Check** workflow passes. Merges are squash-only.
- Never push to `main` directly or force-push it. GitHub blocks both.
- Every merge into `main` (except Markdown-only changes) runs **Release**, which publishes the next version
  (`0.1.<run number>`) to GitHub releases. Installed Windows apps pick it up automatically.
- Don't edit `version` in package.json: the release workflow sets it.

## Layout
- `src/model.ts`: chores, repeats and date rules, with no UI code. Tests in `src/model.test.ts`.
- `src/*.tsx`: screens. `*.web.ts(x)` files are the Windows/web versions of a file (dragging, date inputs).
- `electron/main.cjs`: the desktop window and automatic updates.
- `.github/workflows/`: `check.yml` (pull requests) and `release.yml` (merges into main).

## Commands
- `npm test`: logic tests. `npx tsc`: type check.
- `npm run windows`: run the desktop app from source.
- `npm run iphone`: start Expo, then scan the QR code with Expo Go.
- `npm run installer`: build the Windows installer into `release/` without publishing.

Chores are stored on each device (AsyncStorage). In Electron that's localStorage for the
`app://chorelendar` origin, so don't change that address or users lose their chores.
