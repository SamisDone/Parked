# Parked

Parked is a small Windows desktop app for saving where you stopped working so you can pick it back up later.

When you have to put a task down, you park it: a title, a note on where you stopped, the next thing to do, and the files, folders and links you need. When you come back, everything is in one place.

Parked is local-first. It has no account, needs no internet connection, and never uploads anything. Your tasks are stored in a SQLite database on your computer.

## Features

- **Checkpoints.** Each task holds a title, a progress note ("Where did you stop?") and a next action ("What's next?").
- **Resources.** Attach files, folders and web links by picker, by pasting a link, or by dropping files onto the window. Parked stores only references; it never copies, moves or changes your files. A file that has moved is shown as not found, and you can point the task at its new location.
- **Statuses.** Tasks are parked, active or completed. Resume a parked task when you start on it again, park it when you stop, complete it when it is done, and reopen it if needed. Completed tasks stay in the archive until you delete them.
- **Search and sorting.** Search titles, notes, next actions, resource names and links as you type. Filter by active or parked, and sort by last update, creation date or title.
- **Desktop integration.** Parked stays in the system tray when you close the window. A global shortcut (Ctrl+Shift+P by default) brings it to the front from any app. It can start with Windows, and it reopens where you left the window.
- **Light, dark and system themes.**

## Keyboard shortcuts

| Shortcut         | Action                                          |
| ---------------- | ----------------------------------------------- |
| Ctrl + Shift + P | Open Parked from any app (change it in Settings) |
| Ctrl + N         | Park a new task                                 |
| Ctrl + F         | Search the current list                         |
| Ctrl + S         | Save the task you are creating or editing       |
| Esc              | Close a dialog or clear the search              |

## Where your data is

The database is `parked.db` in Parked's application data folder, usually `%APPDATA%\com.samisdone.parked`. Settings shows the exact location and can open the folder.

Deleting a task removes the task and its resource references. It never deletes the files or folders you attached.

## Building from source

Requirements:

- Node.js 20.19 or later
- Rust 1.90 or later
- The [Tauri prerequisites for Windows](https://tauri.app/start/prerequisites/), including Microsoft C++ Build Tools and WebView2

Install dependencies and run the app in development mode:

```sh
npm install
npx tauri dev
```

Build the installers (`src-tauri/target/release/bundle/`):

```sh
npx tauri build
```

## Checks

```sh
npm run lint
npx tsc -b
cd src-tauri
cargo clippy --all-targets -- -D warnings
cargo test
```

## Tech stack

Tauri 2, React, TypeScript, Tailwind CSS, shadcn/ui, Zustand and Lucide on the frontend; Rust and SQLite (through rusqlite) on the backend. All database access goes through Rust commands.
