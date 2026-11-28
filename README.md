<h1 align="center">Parked</h1>

<p align="center">
  <strong>Park it. Pick it back up.</strong><br>
  A small Windows app that remembers where you stopped, so unfinished work is waiting for you exactly as you left it.
</p>

<p align="center">
  <img alt="Windows 10 and 11" src="https://img.shields.io/badge/Windows-10%20%7C%2011-1c1915?style=flat-square">
  <img alt="Local-first, works offline" src="https://img.shields.io/badge/local--first-works%20offline-1c1915?style=flat-square">
  <img alt="No account" src="https://img.shields.io/badge/account-not%20needed-1c1915?style=flat-square">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-1c1915?style=flat-square"></a>
  <img alt="Built with Tauri 2 and Rust" src="https://img.shields.io/badge/Tauri%202-Rust%20%2B%20React-005fb8?style=flat-square&labelColor=1c1915">
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/media/home-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="docs/media/home-light.png">
    <img alt="Parked's task list in the Windows 11 style: a navigation pane with a Park a task button, and a list of task cards, each showing the title, the next action, its status and when it was last updated, with a Resume button." src="docs/media/home-dark.png" width="880">
  </picture>
</p>

<p align="center">
  <a href="#why-parked">Why</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#features">Features</a> ·
  <a href="#install">Install</a> ·
  <a href="#keyboard-shortcuts">Shortcuts</a> ·
  <a href="#your-data">Your data</a> ·
  <a href="#under-the-hood">Under the hood</a> ·
  <a href="#development">Development</a> ·
  <a href="#license">License</a>
</p>

---

## Why Parked

You rarely finish work in one sitting. A meeting starts, a class ends, another project needs you, or it is simply the end of the day. Stopping is easy. **Starting again is the expensive part:** you have to remember what you were doing, find the files and pages you had open, work out what you had already ruled out, and decide what to do next.

Most people patch this together with sticky notes, a Notepad file, forty browser tabs, or a message to themselves. Task managers and project tools ask for more structure than a quick interruption deserves.

Parked does one thing: it captures your **stopping point**. That means a short note on where you are, the very next thing to do, and the files, folders and links you need. When you come back, everything is on one page and one click away.

> **Restarting, not managing.** Parked is not a to-do list, a project manager or a note-taking app. Every feature exists to help you park work quickly and pick it back up without starting over.

## How it works

1. **Park it.** Press <kbd>Ctrl</kbd> <kbd>N</kbd> (or <kbd>Ctrl</kbd> <kbd>Shift</kbd> <kbd>P</kbd> from any app). Give the task a title, write where you stopped and what's next, and drop in the files you were using. Saving takes seconds.
2. **Walk away.** Parked waits in the system tray. Your checkpoint is saved on your own computer.
3. **Pick it back up.** Open the task, read your own note to yourself, and press **Resume**. Your files, folders and links open straight from the task.

<p align="center">
  <img alt="Parking a task: Ctrl+N opens the form, a title, progress note and next action are typed, a link is added, two items are dragged in from File Explorer, and Ctrl+S saves the checkpoint to the top of the list." src="docs/media/park-a-task.gif" width="880">
</p>

## Features

### A checkpoint in under 30 seconds

Every task is a small checkpoint with exactly three things to fill in, and only the title is required:

| Field | What it is for |
| --- | --- |
| **Task title** | What you were working on |
| **Where did you stop?** | What is done, what you tried, what you found out |
| **What's next?** | The first thing to do when you come back |

Attach **files, folders and web links** with the buttons, by pasting a link, or by dragging items from File Explorer onto the window. If you try to leave a form with unsaved changes, Parked asks before throwing them away.

<p align="center">
  <img alt="The Park a task form with a title, a progress note, a next action, and an Excel file and a folder attached as resources." src="docs/media/create.png" width="720">
</p>

### Resume with everything in place

The task page puts your progress note, your next action and every attached resource on one screen. **Open** launches a file in its usual app, a folder in File Explorer and a link in your browser. **Show in File Explorer** takes you to a file's folder.

Files move. When one is no longer where it was, Parked does not quietly drop it. The resource is marked **Not found**, and **Locate** lets you point it to the new location.

<p align="center">
  <img alt="Resuming a task: Resume opens the task page, Locate re-links a file that was moved, a document is opened, and Complete moves the task to the Completed archive." src="docs/media/resume.gif" width="880">
</p>

<details>
<summary><strong>See the full task page</strong></summary>
<br>
<p align="center">
  <img alt="The task page for a thesis proposal: its status, creation date and last update, the Where I stopped note, the Next action marked with an accent edge, and four resources, one of them marked Not found with a Locate button. Resume, Complete, Edit and Delete buttons are at the bottom." src="docs/media/details.png" width="720">
</p>
</details>

### Three states, no ceremony

A task is **parked**, **active** or **completed**. That is the whole workflow:

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Parked: Park a task
    Parked --> Active: Resume
    Active --> Parked: Park
    Parked --> Completed: Complete
    Active --> Completed: Complete
    Completed --> Parked: Reopen
```

An active task is marked in your accent color, so what you are working on now stands out from what is waiting. Completed tasks move to their own archive and stay there until you delete them. Nothing is completed or deleted automatically.

### Find anything as you type

Search looks through titles, progress notes, next actions, resource names and links, and updates with every key you press. Every word you type has to match, case never matters, and tasks with your words in the title come first. Filter by **Active** or **Parked**, and sort by last update, creation date or title.

<p align="center">
  <img alt="Searching: Ctrl+F focuses the search, typing 'refresh' and then 'docx' narrows the list as you type, the Active filter is applied, and the list is sorted alphabetically." src="docs/media/search.gif" width="880">
</p>

### An archive of finished work

<p align="center">
  <img alt="The Completed archive listing three finished tasks, each with its completion date." src="docs/media/completed.png" width="720">
</p>

Completed tasks keep everything they had. You can search them, open them and **Reopen** one if it turns out not to be finished.

### Always one shortcut away

- **System tray.** Closing the window keeps Parked running in the tray. Left-click the icon to open it, or right-click for **Open Parked**, **Park a task**, **Show parked tasks** and **Exit Parked**.
- **Global shortcut.** <kbd>Ctrl</kbd> <kbd>Shift</kbd> <kbd>P</kbd> brings Parked to the front from any app. You can record a different combination in Settings. If Windows or another app already uses it, Parked tells you and keeps the old one.
- **Start with Windows.** Optional and off by default. When it is on, Parked starts quietly in the tray.
- **Picks up where you left it.** The window reopens at the size and position you left it, and starting Parked a second time brings the running copy forward instead of opening another.
- **Light, dark or system theme.**

<p align="center">
  <img alt="The Settings screen: startup and tray options, the global shortcut, the theme picker and the data folder." src="docs/media/settings.png" width="720">
</p>

### A short first launch

The first time Parked opens, it takes you through three short screens: what Parked is for, your global shortcut (which you can change right there), and whether Parked should start with Windows. The answer defaults to **No**. There is no account to create and no tutorial to sit through.

<p align="center">
  <img alt="First launch: the welcome screen, the shortcut screen where Ctrl+Alt+K is recorded as the new shortcut, the start-with-Windows question answered No, and the empty task list." src="docs/media/onboarding.gif" width="880">
</p>

### What Parked deliberately does not do

Parked stays small on purpose. It does **not** track your activity, capture screenshots or browser tabs, scan your drives, sync to a cloud, need an account, send notifications you did not ask for, or move, copy or delete your files. It is not trying to replace Trello, Notion or Linear.

## Install

Parked runs on **Windows 10 and 11** (64-bit).

1. Open the [latest release](https://github.com/SamisDone/Parked/releases/latest) and download one of the installers. Either one gives you the same app:

   | Installer | File | Choose it if |
   | --- | --- | --- |
   | Setup program | `Parked_0.1.0_x64-setup.exe` | You just want to install Parked. It installs for your account only, without administrator rights. |
   | Windows Installer package | `Parked_0.1.0_x64_en-US.msi` | You deploy software with MSI tooling, or prefer a per-machine install. |

2. Run it. Windows will most likely show a blue **"Windows protected your PC"** screen. Click **More info**, then **Run anyway**.

   This is not a malware warning. SmartScreen shows it for any app that is not code-signed with a paid certificate and has not yet been downloaded by many people, and Parked's installers are not signed yet. If you want to be sure your download is the real one, compare its SHA-256 checksum with the one in the release notes (in PowerShell: `Get-FileHash .\Parked_0.1.0_x64-setup.exe`). The full source code is in this repository.

3. Parked needs Microsoft Edge WebView2, which Windows 11 and up-to-date Windows 10 already include. If it is missing, the installer downloads it, which needs an internet connection that one time. Parked itself never goes online.

The first launch walks you through three short screens, then you are ready to park your first task.

**Updating:** install the newer version over the old one. Your tasks and settings are kept, and the database is upgraded in place.

**Uninstalling:** use **Settings → Apps → Installed apps** in Windows. Your tasks stay in `%APPDATA%\com.samisdone.parked` in case you reinstall, unless you tick the option to delete the application data while uninstalling. You can also delete that folder yourself.

v0.1.0 is a pre-release. If something does not work the way it should, please [open an issue](https://github.com/SamisDone/Parked/issues).

To build the installers yourself instead, follow [Development](#development); they are written to `src-tauri/target/release/bundle/`.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| <kbd>Ctrl</kbd> <kbd>Shift</kbd> <kbd>P</kbd> | Bring Parked to the front from any app (change it in Settings) |
| <kbd>Ctrl</kbd> <kbd>N</kbd> | Park a new task |
| <kbd>Ctrl</kbd> <kbd>F</kbd> | Search the current list |
| <kbd>Ctrl</kbd> <kbd>S</kbd> | Save the task you are creating or editing |
| <kbd>Esc</kbd> | Close a dialog, or clear the search |

Shortcuts inside the window only act on what you can see. <kbd>Ctrl</kbd> <kbd>N</kbd> does nothing while a form is open, so it never throws away what you are typing.

## Your data

**Everything stays on your computer.** Parked has no account, no server and no telemetry, and it works without an internet connection. It never fetches the web pages you attach. Links open in your own browser.

- Tasks and settings live in one SQLite database, `parked.db`, in `%APPDATA%\com.samisdone.parked`. **Settings → Data → Open folder** takes you there.
- Parked stores **references** to your files and folders, never copies. It never moves, renames, changes or deletes them.
- Deleting a task removes the task and its references. The files and folders you attached are not touched. **Delete all tasks** in Settings works the same way and keeps your settings.
- The database schema is versioned. Updates migrate it in place, and an older Parked refuses to open a database written by a newer one rather than risk damaging it.

## Under the hood

Parked is a [Tauri 2](https://tauri.app) app: a React interface in the system WebView, backed by a Rust core. The interface never touches the database. Every read and write goes through a typed Rust command that validates it first.

```mermaid
flowchart LR
    subgraph UI["Interface · React + TypeScript"]
        Screens["Screens<br/>Tasks · Task · Completed · Settings · Onboarding"]
    end
    subgraph Core["Core · Rust"]
        Commands["Tauri commands<br/>validation"]
        Tasks["Tasks and search"]
        Resources["Resources<br/>paths and links"]
        Desktop["Tray · global shortcut<br/>startup · window state"]
    end
    DB[("SQLite<br/>parked.db")]
    OS["Windows<br/>File Explorer · default apps · browser"]

    Screens -- "invoke()" --> Commands
    Commands --> Tasks --> DB
    Commands --> Resources --> DB
    Resources -- "open / reveal" --> OS
    Desktop -- "tray actions" --> Screens
```

| Layer | Technology |
| --- | --- |
| Desktop runtime | Tauri 2, with the dialog, opener, global shortcut, autostart and single-instance plugins |
| Interface | React 19, TypeScript (strict), Tailwind CSS 4, Radix primitives styled after WinUI 3, Zustand |
| Core | Rust, SQLite through rusqlite (bundled) |
| Look | Windows 11 Fluent design: Segoe UI Variable and Segoe Fluent Icons from Windows itself, with Segoe UI and Segoe MDL2 Assets on Windows 10. No fonts are bundled. |

<details>
<summary><strong>Project layout</strong></summary>

```text
src/                      React interface
  screens/                Home, task details, create, edit, completed, settings, onboarding
  components/             Task card, task form, resources, shortcut recorder, ui/ primitives
  hooks/  store/  lib/    Shortcuts and file drop, navigation and list state, the typed command API
src-tauri/
  src/
    lib.rs                App setup: plugins, tray, shortcut, window
    commands.rs           Every command the interface can call
    tasks.rs              Tasks, statuses, search and sorting
    resources.rs          Files, folders, links, availability and relinking
    settings.rs           Preferences, onboarding and window state
    desktop.rs            Tray, global shortcut, close and minimize behavior
    db.rs                 Connection, migrations and schema checks
  migrations/             Versioned SQL migrations
docs/PRD.md               The product spec Parked is built from
```

</details>

## Development

**Requirements:** Node.js 20.19 or later, Rust 1.90 or later, and the [Tauri prerequisites for Windows](https://tauri.app/start/prerequisites/) (Microsoft C++ Build Tools and WebView2).

```sh
npm install          # install the frontend dependencies
npx tauri dev        # run Parked with hot reload
npx tauri build      # build both installers into src-tauri/target/release/bundle/
```

Run every check before sending a change:

```sh
npm run lint                                   # oxlint
npx tsc -b                                     # TypeScript, strict
cd src-tauri
cargo clippy --all-targets -- -D warnings      # Rust lints, warnings are errors
cargo test                                     # database, validation, search and status tests
```

The product spec in [docs/PRD.md](docs/PRD.md) is the source of truth for what Parked does and, just as importantly, what it leaves out.

## License

Parked is released under the [MIT License](LICENSE).

---

<p align="center"><sub>Screenshots and recordings show Parked's interface with demo tasks.</sub></p>
