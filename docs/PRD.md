# PARKED

## Product Requirements Document (PRD)

**Version:** 1.0  
**Status:** Draft — MVP Specification  
**Product type:** Desktop productivity utility  
**Target platform:** Windows 10/11 (initial release)  
**Architecture:** Local-first, offline-capable  
**Target audience:** Developers, students, freelancers and independent workers  
**Working tagline:** Park it. Pick it back up.

---

# 1. Executive Summary

Parked is a lightweight desktop application designed to help people resume unfinished work without having to reconstruct their context from scratch.

People frequently interrupt their work, switch between projects, take breaks, or finish their day while leaving tasks unfinished. When they return, they often need to remember what they were doing, find the files they were using, revisit websites, understand previous decisions, and determine their next action.

Existing productivity tools focus heavily on task tracking, project management, scheduling, documentation, and workspace restoration.

Parked focuses on a smaller problem:

**Helping people capture the exact stopping point of unfinished work and return to it with minimal friction.**

Users create a checkpoint containing:

- What they were working on.
- What they accomplished.
- What remains to be done.
- The next action they should take.
- Relevant files, folders, URLs and notes.

When they return, Parked presents their saved context in a clear, actionable format.

Parked is not intended to replace project management software, file managers, calendars, note-taking apps or workspace restoration tools.

It is a small desktop utility that makes stopping and resuming work easier.

---

# 2. Product Vision

Create the simplest possible way to preserve the context of unfinished work.

Users should be able to stop working on something without worrying that they will forget where they left off.

When they return, they should immediately understand:

- What the task is.
- Where they stopped.
- What they need next.
- Which resources they need to open.

## Vision statement

Parked gives unfinished work a reliable stopping point.

## Core product principle

**Optimize for restarting, not managing.**

Every feature should help users capture, retrieve or resume work.

Features that primarily introduce project administration, scheduling, collaboration or complex automation should not be included unless they directly support this principle.

---

# 3. Problem Statement

## 3.1 The problem

People regularly stop working on tasks before they are finished.

This happens because of:

- Meetings.
- Classes.
- Work interruptions.
- Switching projects.
- Breaks.
- End-of-day shutdown.
- Unexpected responsibilities.
- Changes in priorities.

When returning to an unfinished task, users must reconstruct their previous context.

This may involve:

- Opening previously used files.
- Searching through folders.
- Finding browser tabs.
- Reading notes.
- Recalling previous decisions.
- Repeating investigations.
- Figuring out what they intended to do next.

This reconstruction creates unnecessary friction.

## 3.2 Existing alternatives

Users currently rely on combinations of:

- Sticky notes.
- Notepad files.
- Browser bookmarks.
- Open browser tabs.
- Desktop folders.
- Task managers.
- Project management applications.
- Messaging themselves.
- Screenshots.
- Memory.

These approaches are fragmented or often require more structure than the user needs for a simple interruption.

## 3.3 The opportunity

Parked provides a unified, lightweight checkpoint for unfinished work.

Rather than creating a complete project management system, it captures enough information to make resuming a task straightforward.

---

# 4. Product Goals

## 4.1 Primary goals

1. Allow users to create a checkpoint in under 30 seconds for a typical task.
2. Make unfinished tasks easy to locate.
3. Preserve the context required to resume work.
4. Provide quick access to attached resources.
5. Make checkpoint creation and editing frictionless.
6. Operate entirely offline.
7. Avoid mandatory accounts, subscriptions and cloud services.
8. Remain lightweight and unobtrusive.

## 4.2 Secondary goals

- Help users reduce context-reconstruction time.
- Encourage a simple end-of-work routine.
- Help users organize temporary work without introducing a full project management system.
- Provide a useful archive of completed work.
- Enable users to manage multiple active tasks.

## 4.3 Non-goals

Parked will not attempt to:

- Replace Trello, Notion, Linear or similar tools.
- Manage large projects.
- Track deadlines or schedules in the MVP.
- Automatically monitor user activity.
- Automatically track applications.
- Automatically capture browser tabs.
- Restore complete desktop layouts.
- Manage teams.
- Synchronize data between devices.
- Provide AI-generated summaries.
- Manage Git repositories.
- Track productivity scores.
- Monitor users.
- Create invoices.
- Provide calendar integration.
- Automatically move or delete original files.

---

# 5. Target Users

## 5.1 Primary persona: Developer / Solo Builder

### Profile

A developer working on multiple projects, often independently.

### Typical workflow

- Works on a feature.
- Investigates a bug.
- Switches to another project.
- Reads documentation.
- Stops working.
- Returns later.

### Pain points

- Forgetting the exact next step.
- Losing useful investigation notes.
- Searching for files and references.
- Reopening the wrong project.
- Reconstructing decisions.

### Parked value

A checkpoint records the current state and the next action.

---

## 5.2 Secondary persona: Student

### Profile

A student handling several assignments, subjects, examinations and academic projects.

### Typical workflow

- Reads lecture slides.
- Works on an assignment.
- Collects reference files.
- Switches subjects.
- Returns to an assignment days later.

### Pain points

- Scattered academic resources.
- Forgotten progress.
- Repeated searches.
- Unclear stopping points.

### Parked value

A student can save an assignment checkpoint and return to the exact next step.

---

## 5.3 Secondary persona: Freelancer

### Profile

A freelancer managing multiple clients and deliverables.

### Typical workflow

- Works on one client project.
- Switches to another.
- Reviews documents.
- Pauses work.
- Returns later.

### Pain points

- Switching between client contexts.
- Remembering pending actions.
- Finding the correct documents.
- Losing temporary notes.

### Parked value

Each task can have its own checkpoint and resources.

---

## 5.4 Secondary persona: Researcher

### Profile

A person working on long-running research tasks.

### Typical workflow

- Reads papers.
- Collects references.
- Analyzes data.
- Writes.
- Stops and resumes.

### Pain points

- Remembering previous decisions.
- Locating references.
- Losing research context.
- Forgetting the next experiment or analysis.

### Parked value

A checkpoint captures the current research state and next action.

---

# 6. User Stories

## 6.1 Checkpoint creation

- As a user, I want to create a checkpoint so that I can preserve where I stopped working.
- As a user, I want to save a next action so that I know what to do when I return.
- As a user, I want to attach files so that I don't have to search for them later.
- As a user, I want to attach links so that I can revisit references.
- As a user, I want to save checkpoints quickly so that the app doesn't interrupt my workflow.

## 6.2 Checkpoint retrieval

- As a user, I want to see my parked tasks so that I can choose what to resume.
- As a user, I want to search tasks so that I can locate a checkpoint quickly.
- As a user, I want to sort tasks so that I can find recently parked work.
- As a user, I want to filter active and completed tasks.

## 6.3 Resuming

- As a user, I want to view my previous progress so that I understand where I stopped.
- As a user, I want the next action to be visible so that I can begin immediately.
- As a user, I want to open attached files and links directly.
- As a user, I want to mark a checkpoint as active when I resume it.

## 6.4 Editing

- As a user, I want to edit a checkpoint so that I can update my progress.
- As a user, I want to add resources later.
- As a user, I want to update the next action.
- As a user, I want to change the task title.

## 6.5 Completion

- As a user, I want to mark a task complete.
- As a user, I want to retain completed checkpoints.
- As a user, I want to reopen a completed task if necessary.
- As a user, I want to remove checkpoints I no longer need.

---

# 7. Product Scope

## 7.1 MVP features

The MVP must include:

1. Task creation.
2. Task editing.
3. Task deletion.
4. Task status management.
5. Progress notes.
6. Next action.
7. File attachments.
8. Folder attachments.
9. URL attachments.
10. Resource management.
11. Task list.
12. Search.
13. Sorting.
14. Resume workflow.
15. Completion archive.
16. SQLite persistence.
17. Local-first operation.
18. System tray.
19. Configurable keyboard shortcut.
20. Application settings.

## 7.2 Post-MVP features

Potential future features:

- Task templates.
- Reminder notifications.
- Advanced resource previews.
- OCR.
- Browser extension.
- Clipboard integration.
- Workspace restoration.
- Export and import.
- Cross-device synchronization.
- Custom task categories.
- Advanced filtering.
- Markdown support.
- Multiple-window support.
- Task history.
- Timeline of checkpoints.

These features are not part of the initial release.

---

# 8. Application Structure

Parked should have a small and straightforward application structure.

## 8.1 Primary screens

1. Home / Task List.
2. Create Task.
3. Task Details.
4. Edit Task.
5. Completed Tasks.
6. Settings.

No additional primary screens should be introduced without a clear requirement.

---

# 9. Screen Specifications

## 9.1 Home Screen

### Purpose

Provide a central overview of all unfinished tasks.

### Layout

The home screen should contain:

- Application header.
- Search field.
- Create task button.
- Active task list.
- Completed tasks access.
- Settings access.
- Optional task filters.

### Header

The header should display:

- Application logo.
- Application name.
- Search.
- Create checkpoint button.

### Task list

Each task card should contain:

- Task title.
- Status.
- Last updated time.
- Next action preview.
- Resource count.
- Resume button.
- Context menu.

### Example

```text
PARKED

Search tasks...

[ + Park a task ]

ACTIVE

Website redesign
Last updated 2 hours ago

Next: Fix mobile navigation overflow.

3 resources

[Resume] [•••]


Bug investigation
Last updated yesterday

Next: Test token expiry handling.

5 resources

[Resume] [•••]


THESIS PROPOSAL
Last updated 3 days ago

Next: Revise methodology.

4 resources

[Resume] [•••]
```

### Empty state

When there are no tasks:

- Display a simple illustration or icon.
- Explain the concept.
- Display a primary CTA.

Suggested copy:

**Nothing parked yet.**

Save where you stopped working so you can pick it back up later.

[Park your first task]

### Functional requirements

- FR-001: Display all non-completed tasks.
- FR-002: Display task title.
- FR-003: Display last updated time.
- FR-004: Display next action preview.
- FR-005: Display resource count.
- FR-006: Allow users to create a checkpoint.
- FR-007: Allow users to resume a task.
- FR-008: Allow users to open task details.
- FR-009: Allow users to search tasks.
- FR-010: Allow users to access completed tasks.
- FR-011: Allow users to access settings.
- FR-012: Allow users to sort tasks.

---

## 9.2 Create Task Screen

### Purpose

Allow users to create a checkpoint quickly.

### Required fields

- Task title.

### Optional fields

- Progress note.
- Next action.
- Resources.

### Layout

```text
Park a task

Task title
[____________________________]

Where did you stop?
[____________________________]
[____________________________]

What's next?
[____________________________]
[____________________________]

Resources
[ Add files ]
[ Add folder ]
[ Add link ]

[ Cancel ] [ Save checkpoint ]
```

### Task title

- Required.
- Maximum 200 characters.
- Trim leading and trailing whitespace.
- Must not be empty.

### Progress note

- Optional.
- Multiline.
- Maximum 10,000 characters.

### Next action

- Optional.
- Multiline.
- Maximum 5,000 characters.

### Resources

Users may attach resources before or after saving.

### Save behavior

When the user saves:

1. Validate the title.
2. Create the task.
3. Create resource records if supplied.
4. Set the task status to `parked`.
5. Set creation and modification timestamps.
6. Navigate to the task details screen or home screen, according to the selected UX.
7. Display confirmation.

### Functional requirements

- FR-013: Create a task with a title.
- FR-014: Save a progress note.
- FR-015: Save a next action.
- FR-016: Attach resources.
- FR-017: Validate the title.
- FR-018: Persist the task locally.
- FR-019: Cancel task creation.
- FR-020: Prevent accidental loss of entered information when the form is dismissed.

---

## 9.3 Task Details Screen

### Purpose

Display the complete context of an unfinished task.

### Layout

```text
← Back

Website redesign

Status: Parked
Last updated: 2 hours ago

WHERE I STOPPED

Finished the homepage layout.
The responsive navigation still needs work.

NEXT ACTION

Fix the mobile navigation overflow.

RESOURCES

[Folder] Website project
[File] Design brief.pdf
[Link] Figma reference

[Edit] [Resume task] [Complete]
```

### Sections

#### Task header

Display:

- Title.
- Status.
- Created date.
- Updated date.
- Edit button.
- Context menu.

#### Progress

Display the saved progress note.

#### Next action

Display the saved next action.

If no next action exists, display:

"No next action saved."

Provide an edit CTA.

#### Resources

Display attached resources.

Each resource should have:

- Icon.
- Name.
- Type.
- Optional metadata.
- Open action.
- Context menu.

#### Actions

- Edit.
- Resume.
- Complete.
- Delete.

### Functional requirements

- FR-021: Display task details.
- FR-022: Display progress note.
- FR-023: Display next action.
- FR-024: Display resources.
- FR-025: Open resources.
- FR-026: Edit task.
- FR-027: Resume task.
- FR-028: Complete task.
- FR-029: Delete task.
- FR-030: Display unavailable resources.

---

## 9.4 Edit Task Screen

### Purpose

Allow users to update a saved checkpoint.

### Editable fields

- Title.
- Progress note.
- Next action.
- Resources.

### Behavior

- Changes should be saved when the user explicitly clicks Save.
- Cancel should discard unsaved changes.
- The application should warn before discarding substantial unsaved changes.
- Updating the task should refresh its modification timestamp.
- Resource changes should be persisted.

### Functional requirements

- FR-031: Edit title.
- FR-032: Edit progress note.
- FR-033: Edit next action.
- FR-034: Add resources.
- FR-035: Remove resources.
- FR-036: Save changes.
- FR-037: Cancel changes.
- FR-038: Update modification timestamp.

---

## 9.5 Completed Tasks

### Purpose

Provide an archive of completed work.

### Layout

```text
COMPLETED

Search completed tasks...

Website redesign
Completed November 28

Portfolio redesign
Completed November 24

Assignment 3
Completed November 19
```

### Functional requirements

- FR-039: Display completed tasks.
- FR-040: Search completed tasks.
- FR-041: Open completed task details.
- FR-042: Reopen completed tasks.
- FR-043: Permanently delete completed tasks.
- FR-044: Display completion date.

Completed tasks should remain stored until the user explicitly deletes them.

---

## 9.6 Settings Screen

### Purpose

Allow users to configure application behavior.

### Settings categories

#### General

- Launch at startup.
- Minimize to tray.
- Close-to-tray behavior.

#### Keyboard shortcut

- Configure the global shortcut to open Parked.
- Display current shortcut.
- Allow shortcut changes.
- Validate conflicts where possible.

#### Appearance

- Light theme.
- Dark theme.
- System theme.

#### Data

- View local storage location.
- Export database backup, if supported.
- Restore backup, if supported.
- Clear application data.

Data backup and restore may be deferred if they materially increase MVP scope.

### Functional requirements

- FR-045: Configure startup behavior.
- FR-046: Configure close-to-tray behavior.
- FR-047: Configure keyboard shortcut.
- FR-048: Configure theme.
- FR-049: View data storage location.
- FR-050: Clear application data with confirmation.

---

# 10. Task Lifecycle

## 10.1 Statuses

MVP should use only three statuses.

### Parked

The task has been saved and is not currently being worked on.

### Active

The user has explicitly resumed the task.

### Completed

The user has finished the task.

No additional statuses should be included in the MVP.

## 10.2 Lifecycle

```mermaid
flowchart TD
    A[Create checkpoint] --> B[Parked]
    B --> C[Resume]
    C --> D[Active]
    D --> E[Park again]
    E --> B
    D --> F[Complete]
    B --> F
    F --> G[Completed]
    G --> H[Reopen]
    H --> B
```

## 10.3 Status transitions

| Current status | Action   | New status |
| -------------- | -------- | ---------- |
| Parked         | Resume   | Active     |
| Active         | Park     | Parked     |
| Active         | Complete | Completed  |
| Parked         | Complete | Completed  |
| Completed      | Reopen   | Parked     |

## 10.4 Status behavior

- A task is created as `parked`.
- Resuming a task changes it to `active`.
- Parking an active task changes it to `parked`.
- Completing a task changes it to `completed`.
- Reopening a completed task changes it to `parked`.

The application should not automatically complete or delete tasks.

---

# 11. Resource Management

Resources are references to materials needed for a task.

## 11.1 Supported resource types

### Files

Examples:

- PDF.
- Image.
- Text file.
- Document.
- Spreadsheet.
- Code file.
- Audio file.
- Video file.
- Other supported files.

### Folders

Users may attach folders.

Parked should store the folder path rather than copy the entire folder.

### URLs

Users may attach websites, documentation, online references or other URLs.

### Future resource types

- Text snippets.
- Clipboard items.
- Browser tabs.
- Application references.
- Screenshots.

These are excluded from the MVP unless they are necessary for a minimal usable release.

---

## 11.2 Resource attachment

Users can attach resources through:

- Drag-and-drop.
- File picker.
- Folder picker.
- URL input.

### Drag-and-drop

Users may drag one or more files or folders onto:

- The task creation form.
- The task details screen.
- The resource section.

### File picker

Users may select one or more files.

### Folder picker

Users may select a folder.

### URL input

Users may paste a URL.

Parked should validate that the URL is syntactically valid before saving.

---

## 11.3 Resource records

Each resource should contain:

- ID.
- Task ID.
- Resource type.
- Display name.
- File path, when applicable.
- URL, when applicable.
- Creation timestamp.
- Optional file metadata.

## 11.4 Resource behavior

### Files

- Store the original path.
- Do not copy the original file.
- Open using the operating system's default application.
- Provide an option to reveal the file in the file manager.
- Detect missing files when opening or checking availability.

### Folders

- Store the original path.
- Open using the operating system's file manager.
- Do not copy the folder.

### URLs

- Open using the default browser.
- Display the URL or a readable label.
- Allow users to edit the URL.

---

## 11.5 Missing resources

When a resource becomes unavailable:

- Preserve the resource record.
- Display an unavailable indicator.
- Do not automatically delete it.
- Provide an option to locate the resource again.
- Allow users to remove the reference.

For resources on removable drives, availability should not be assumed permanently.

---

## 11.6 Duplicate resources

The same resource may be attached to multiple tasks.

This should be allowed.

Within a single task, Parked should prevent accidental duplicate attachments when the same path or URL is added repeatedly.

Duplicate detection should use normalized paths and URLs where practical.

Parked should not hash every file for duplicate detection in the MVP.

---

# 12. Search and Filtering

## 12.1 Search

Search should operate across:

- Task titles.
- Progress notes.
- Next actions.
- Resource names.
- Resource URLs.

Search should be local.

## 12.2 Search behavior

- Search should update as the user types.
- Search should not require an internet connection.
- Search should include active and parked tasks.
- Completed tasks should be searchable within the completed view.
- Empty search should display the default list.
- Search results should be ranked by relevance where practical.

## 12.3 Filtering

MVP filters:

- All unfinished tasks.
- Active tasks.
- Parked tasks.
- Completed tasks.

Additional filtering is not required.

## 12.4 Sorting

Supported sorting:

- Recently updated.
- Recently created.
- Alphabetical.

Default sorting:

**Recently updated.**

---

# 13. Keyboard Shortcuts

## 13.1 Global shortcut

A configurable global keyboard shortcut should open or show the Parked window.

Default:

`Ctrl + Alt + Shift + P`

This shortcut must be configurable.

If the shortcut conflicts with an existing system or application shortcut, the user should be able to change it.

A global shortcut takes its keys away from every app, and only other global shortcuts can be detected. The default must avoid shortcuts that common apps use inside their own windows. `Ctrl + Shift + P`, the default up to release 0.2, is the command palette in VS Code, Sublime Text and browser developer tools. Users who finished onboarding on 0.2 or earlier keep it.

## 13.2 Application shortcuts

Potential shortcuts:

| Action         | Shortcut                 |
| -------------- | ------------------------ |
| New checkpoint | Ctrl + N                 |
| Search         | Ctrl + F                 |
| Save           | Ctrl + S                 |
| Escape         | Close current modal      |
| Enter          | Confirm when appropriate |

These should not conflict with text editing behavior.

Keyboard shortcuts should only execute when the intended interface context is active.

---

# 14. System Tray

Parked should be able to remain running in the background.

## 14.1 Tray functionality

- Open Parked.
- Create a checkpoint.
- Show parked tasks.
- Exit application.

## 14.2 Close behavior

Closing the window should optionally minimize the app to the tray.

The behavior should be configurable.

If the user chooses to exit, the application should shut down completely.

## 14.3 Startup behavior

The user may optionally enable automatic startup with Windows.

Startup behavior should be disabled by default unless explicitly enabled during onboarding or settings.

---

# 15. Onboarding

Onboarding should be short.

## 15.1 Welcome screen

Title:

**Stop losing your stopping point.**

Description:

Parked saves where you left off so you can pick up unfinished work without starting over.

CTA:

[Get started]

## 15.2 Keyboard shortcut

Explain the global shortcut.

Allow the user to customize it.

## 15.3 Startup preference

Ask:

"Would you like Parked to start when Windows starts?"

Options:

- Yes.
- No.

## 15.4 Finish

Open the home screen.

No account creation.

No cloud configuration.

No lengthy tutorial.

---

# 16. Notifications

Notifications are optional.

## 16.1 MVP notifications

- Checkpoint successfully saved.
- Task completed.
- Resource unavailable, when relevant.

Notifications should be minimal.

## 16.2 Future notifications

- Remind the user to park unfinished work.
- Remind the user about a task.
- Resume a task after a user-defined interval.

These are not part of the MVP.

---

# 17. Data Architecture

## 17.1 Architecture principles

- Local-first.
- Offline-capable.
- No mandatory backend.
- No authentication.
- No cloud synchronization.
- Persistent local database.
- Explicit user control over data.

## 17.2 Recommended stack

| Layer           | Technology   |
| --------------- | ------------ |
| Desktop runtime | Tauri 2      |
| Frontend        | React        |
| Language        | TypeScript   |
| Styling         | Tailwind CSS |
| UI components   | shadcn/ui    |
| Backend         | Rust         |
| Database        | SQLite       |
| UI state        | Zustand      |
| Icons           | Lucide       |

## 17.3 Application architecture

```text
┌───────────────────────────────────────┐
│             UI Layer                  │
│          React + TypeScript           │
│                                       │
│  Home / Task Details / Settings       │
└──────────────────┬────────────────────┘
                   │
                   │ Tauri Commands
                   │
┌──────────────────▼────────────────────┐
│            Native Layer               │
│                Rust                   │
│                                       │
│  Task Operations                      │
│  Resource Operations                  │
│  Filesystem Operations                │
│  System Tray                          │
│  Window Management                    │
└──────────────────┬────────────────────┘
                   │
                   │
┌──────────────────▼────────────────────┐
│           Local Database              │
│               SQLite                  │
│                                       │
│  Tasks                               │
│  Resources                            │
│  Settings                             │
└───────────────────────────────────────┘
```

## 17.4 Data flow

1. The frontend requests an operation.
2. The frontend calls a Tauri command.
3. Rust validates the request.
4. Rust performs the operation.
5. SQLite stores or retrieves data.
6. Rust returns the result.
7. The frontend updates the interface.

Database access should be centralized.

The frontend should not directly manipulate database files.

---

# 18. Database Schema

## 18.1 Tasks

```sql
CREATE TABLE tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    progress_note TEXT DEFAULT '',
    next_action TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'parked',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    completed_at TEXT
);
```

### Constraints

- `title` must not be empty.
- `status` must be one of the supported statuses.
- `created_at` must be populated.
- `updated_at` must be populated.
- `completed_at` must be null unless the task is completed.

## 18.2 Resources

```sql
CREATE TABLE resources (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    name TEXT NOT NULL,
    path TEXT,
    url TEXT,
    created_at TEXT NOT NULL,

    FOREIGN KEY (task_id)
        REFERENCES tasks(id)
        ON DELETE CASCADE
);
```

### Constraints

- A resource must belong to a task.
- File and folder resources must have a path.
- URL resources must have a URL.
- Resource type must be valid.

## 18.3 Settings

```sql
CREATE TABLE settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);
```

Settings may include:

- Theme.
- Startup behavior.
- Close-to-tray.
- Keyboard shortcut.
- Window dimensions.
- Window position.

## 18.4 Indexes

```sql
CREATE INDEX idx_tasks_status
ON tasks(status);

CREATE INDEX idx_tasks_updated_at
ON tasks(updated_at);

CREATE INDEX idx_resources_task_id
ON resources(task_id);
```

Additional indexes may be added when necessary.

---

# 19. Data Persistence

## 19.1 Storage location

Application data should be stored in the operating system's appropriate application data directory.

The application should not store its database in the installation directory.

## 19.2 Persistence

Data must persist across:

- Application restarts.
- Windows restarts.
- Application updates.

## 19.3 Database migrations

Database schema changes should use versioned migrations.

The application must not silently discard existing data during an update.

## 19.4 Backup

Database backup and restore should be considered a post-MVP feature.

The application should maintain a clear path toward supporting backup without introducing unnecessary complexity in the initial release.

---

# 20. Security and Privacy

## 20.1 Privacy philosophy

Parked should operate as a local-first application.

The application should not require users to upload files or task information to external servers.

## 20.2 Requirements

- No mandatory account.
- No mandatory internet connection.
- No automatic file uploads.
- No automatic activity monitoring.
- No automatic screenshots.
- No background filesystem scanning.
- No automatic clipboard collection.
- No telemetry containing task content.
- No unnecessary permissions.
- No automatic deletion of original files.

## 20.3 Filesystem access

The application should only access files and folders explicitly selected or attached by the user.

Filesystem access should be constrained through Tauri permissions and capabilities.

## 20.4 URL security

The application should:

- Validate URLs.
- Avoid executing URL content inside the application's own webview.
- Open external URLs using the system's default browser.
- Avoid automatically fetching webpage content in the MVP.

## 20.5 Deletion

Deleting a task should delete the task and its resource references.

It must not delete original files or folders.

---

# 21. Error Handling

## 21.1 Database errors

If a database operation fails:

- Display an understandable error.
- Preserve the user's unsaved input when possible.
- Avoid crashing.
- Avoid silently discarding data.

## 21.2 File opening errors

If a file cannot be opened:

- Display a clear error.
- Preserve the resource.
- Allow the user to try again.
- Allow the user to remove the reference.

## 21.3 Missing resources

If a resource is missing:

- Display a missing-resource indicator.
- Do not delete the resource record.
- Allow relinking or removal.

## 21.4 Invalid URLs

Invalid URLs should not be saved.

The interface should explain what needs to be corrected.

## 21.5 Shortcut conflicts

If a shortcut cannot be registered:

- Display an error.
- Keep the previous shortcut.
- Allow the user to choose another shortcut.

## 21.6 Application shutdown

The application should safely close database connections and persist pending operations.

---

# 22. UI and Design Requirements

## 22.1 Design philosophy

Parked should feel:

- Quiet.
- Minimal.
- Focused.
- Modern.
- Fast.
- Lightweight.
- Non-intrusive.

The interface should not feel like a full project management dashboard.

## 22.2 Visual direction

Recommended design:

- Dark-first design.
- Neutral backgrounds.
- Subtle borders.
- Minimal shadows.
- Compact layouts.
- Clear typography.
- Accent color used sparingly.
- Rounded cards.
- Consistent spacing.
- Minimal animation.

A light theme should also be supported.

## 22.3 Design system

### Spacing

Use a consistent spacing scale.

### Typography

Use a readable modern font.

### Components

Reusable components should include:

- Buttons.
- Input fields.
- Textareas.
- Task cards.
- Resource cards.
- Modal dialogs.
- Context menus.
- Tooltips.
- Empty states.
- Toasts.
- Search fields.

### Accessibility

- Keyboard navigation.
- Visible focus states.
- Sufficient contrast.
- Appropriate labels.
- Accessible buttons.
- Screen-reader-friendly controls where practical.

## 22.4 Responsive behavior

The application is a desktop utility, not a mobile application.

The interface should remain usable when:

- The window is resized.
- The window is narrow.
- The user uses different display resolutions.
- Windows display scaling is enabled.

---

# 23. Performance Requirements

## 23.1 Startup

The application should launch quickly.

Target:

- Cold startup under 3 seconds on a reasonably modern Windows computer.

This is a target, not a guarantee.

## 23.2 UI responsiveness

- Common interactions should feel immediate.
- Database operations should not block the UI.
- Large task lists should not cause significant lag.
- Search should remain responsive.

## 23.3 Resource handling

- Do not copy files during attachment.
- Do not recursively scan attached folders.
- Do not generate expensive previews automatically.
- Avoid unnecessary file hashing.
- Avoid unnecessarily large memory allocations.

## 23.4 Storage

The database should remain small under normal use.

The application should not store original file contents in the database.

---

# 24. Acceptance Criteria

## 24.1 Create task

**Given** the user is on the home screen,

**When** the user creates a task with a valid title,

**Then** the task must be saved locally and displayed in the task list.

## 24.2 Invalid title

**Given** the user is creating a task,

**When** the title is empty,

**Then** the task must not be saved and the user must receive validation feedback.

## 24.3 Progress note

**Given** the user is creating or editing a task,

**When** the user saves a progress note,

**Then** the note must persist and appear in task details.

## 24.4 Next action

**Given** the user saves a next action,

**When** the task is opened later,

**Then** the next action must be displayed.

## 24.5 Attach file

**Given** the user attaches a file,

**When** the attachment is saved,

**Then** Parked must store the file reference without copying or modifying the original file.

## 24.6 Attach folder

**Given** the user attaches a folder,

**When** the attachment is saved,

**Then** Parked must store the folder reference without recursively copying the folder.

## 24.7 Attach URL

**Given** the user provides a valid URL,

**When** the URL is saved,

**Then** the URL must appear in the task's resource list.

## 24.8 Open resource

**Given** a resource is available,

**When** the user selects Open,

**Then** the operating system must attempt to open the resource using the appropriate application.

## 24.9 Missing resource

**Given** a resource is unavailable,

**When** the user attempts to open it,

**Then** the application must display an understandable error and preserve the resource reference.

## 24.10 Resume task

**Given** a task is parked,

**When** the user selects Resume,

**Then** the task status must change to active and the task details must be displayed.

## 24.11 Park task

**Given** a task is active,

**When** the user selects Park,

**Then** the task status must change to parked.

## 24.12 Complete task

**Given** a task is active or parked,

**When** the user selects Complete,

**Then** the task must be moved to the completed archive.

## 24.13 Reopen task

**Given** a task is completed,

**When** the user selects Reopen,

**Then** the task status must change to parked.

## 24.14 Delete task

**Given** the user selects Delete,

**When** the user confirms,

**Then** the task and associated resource records must be removed without deleting original files.

## 24.15 Search

**Given** the user enters a search query,

**When** the query matches a task,

**Then** the task must appear in the results.

## 24.16 Persistence

**Given** the user has created tasks and resources,

**When** the application is restarted,

**Then** the previously saved information must remain available.

## 24.17 Offline operation

**Given** the computer has no internet connection,

**When** the user operates Parked,

**Then** all core functionality must remain available.

## 24.18 System tray

**Given** Parked is running,

**When** the user hides or closes the window according to configured behavior,

**Then** Parked must remain accessible through the system tray if configured.

---

# 25. Testing Strategy

## 25.1 Unit testing

Test:

- Task validation.
- Status transitions.
- URL validation.
- Resource validation.
- Search logic.
- Sorting.
- Database operations.
- Settings validation.

## 25.2 Integration testing

Test:

- Task creation with database persistence.
- Resource attachment.
- Resource removal.
- Task completion.
- Task reopening.
- Task deletion.
- Application restart persistence.

## 25.3 UI testing

Test:

- Empty states.
- Task list.
- Create task form.
- Edit task form.
- Task details.
- Completed archive.
- Settings.
- Search.
- Keyboard navigation.

## 25.4 Filesystem testing

Test:

- File attachment.
- Folder attachment.
- File opening.
- Folder opening.
- Missing files.
- Missing folders.
- Removable drives.
- Duplicate resources.
- Invalid paths.

## 25.5 Performance testing

Test:

- Startup time.
- Large task lists.
- Search responsiveness.
- Database performance.
- Resource-heavy tasks.

## 25.6 Release testing

Test:

- Installation.
- Uninstallation.
- Application updates.
- Database persistence after updates.
- Windows startup behavior.
- System tray behavior.
- Keyboard shortcuts.
- Different display resolutions.

---

# 26. MVP Development Roadmap

## Phase 1 — Foundation

### Objectives

- Initialize Tauri.
- Initialize React.
- Configure TypeScript.
- Configure Tailwind.
- Establish the UI structure.
- Configure SQLite.
- Implement database migrations.

### Deliverable

A functioning desktop application with a persistent database.

---

## Phase 2 — Task Management

### Objectives

- Create tasks.
- Edit tasks.
- Delete tasks.
- List tasks.
- Display task details.
- Implement statuses.
- Implement completion.

### Deliverable

A complete local task checkpoint system without resources.

---

## Phase 3 — Checkpoint Workflow

### Objectives

- Progress notes.
- Next actions.
- Park.
- Resume.
- Complete.
- Reopen.

### Deliverable

The primary Parked workflow.

---

## Phase 4 — Resources

### Objectives

- Attach files.
- Attach folders.
- Attach URLs.
- Open resources.
- Remove resources.
- Handle missing resources.

### Deliverable

Tasks can preserve their associated context.

---

## Phase 5 — Search

### Objectives

- Search titles.
- Search notes.
- Search next actions.
- Search resource names.
- Search URLs.
- Sort tasks.

### Deliverable

A task retrieval system.

---

## Phase 6 — Desktop Integration

### Objectives

- System tray.
- Keyboard shortcut.
- Startup settings.
- Close-to-tray.
- Window persistence.

### Deliverable

A practical desktop utility.

---

## Phase 7 — Polish

### Objectives

- Empty states.
- Error handling.
- Notifications.
- Accessibility.
- UI refinement.
- Performance optimization.

### Deliverable

A release candidate.

---

## Phase 8 — Release

### Objectives

- Test.
- Package.
- Create installation package.
- Write documentation.
- Publish GitHub release.
- Collect feedback.

### Deliverable

Parked v1.0.

---

# 27. Success Metrics

## 27.1 Product metrics

- Checkpoints created per user.
- Checkpoints resumed.
- Checkpoints completed.
- Average resources per checkpoint.
- Number of returning users.
- Percentage of users returning after seven days.
- Percentage of users returning after thirty days.

## 27.2 Activation

A user is considered activated when they:

1. Create their first checkpoint.
2. Save a next action or progress note.
3. Resume the checkpoint at least once.

## 27.3 Retention

Measure:

- 7-day retention.
- 30-day retention.
- Repeat checkpoint creation.
- Repeat resume behavior.

## 27.4 Qualitative indicators

- Users describe the app as useful.
- Users repeatedly park tasks.
- Users resume tasks using the app.
- Users report reduced context-reconstruction effort.
- Users voluntarily recommend the product.

## 27.5 Privacy

Metrics should be optional.

The application should not collect task titles, progress notes, resource paths or file contents for analytics.

---

# 28. Risks

## Risk 1: Low perceived value

Users may believe a simple note is sufficient.

### Mitigation

Make checkpoint creation and resource attachment significantly more convenient than manually creating notes.

---

## Risk 2: Existing competition

Task managers, workspace tools, note-taking apps and desktop utilities already exist.

### Mitigation

Keep Parked focused on preserving stopping points rather than expanding into general productivity management.

---

## Risk 3: Excessive features

Adding reminders, templates, AI, sync, integrations and workspace restoration could create unnecessary complexity.

### Mitigation

Use strict scope control. Only add features that materially improve capturing or resuming unfinished work.

---

## Risk 4: Low retention

Users may create checkpoints but never return.

### Mitigation

Make resuming the primary experience and reduce the time required to retrieve a task.

---

## Risk 5: Broken resource references

Files may be moved or deleted.

### Mitigation

Preserve resource records, indicate missing files and allow relinking.

---

## Risk 6: User data loss

The application may fail or database corruption may occur.

### Mitigation

Use transactions, database migrations, safe shutdown handling and eventually provide backup functionality.

---

# 29. Future Roadmap

Future features should only be considered after the MVP demonstrates consistent use.

## 29.1 Task templates

Examples:

- Coding.
- Assignment.
- Research.
- Writing.
- Design.
- Debugging.

Templates could prepopulate optional fields or provide a structured checkpoint form.

## 29.2 Reminders

Allow users to optionally remind themselves about parked tasks.

## 29.3 Checkpoint history

Preserve previous checkpoint states.

Users could see how a task evolved.

## 29.4 Markdown notes

Support Markdown for progress notes and next actions.

## 29.5 Export

Export individual tasks or collections.

## 29.6 Import and backup

Allow users to export and restore application data.

## 29.7 Browser integration

Allow users to save browser tabs or selected URLs directly into a checkpoint.

## 29.8 Clipboard integration

Allow users to save text snippets into a checkpoint.

## 29.9 Workspace restoration

Optional application and window restoration for users who explicitly want it.

## 29.10 AI assistance

Potential AI functionality:

- Summarize a checkpoint.
- Suggest a next action.
- Rewrite progress notes.
- Summarize attached text.

AI is not required for the product and should not be introduced unless it demonstrably improves the core workflow.

---

# 30. Release Criteria

Parked v1.0 may be released when:

- Task creation works.
- Task editing works.
- Task deletion works.
- Task statuses work.
- Progress notes persist.
- Next actions persist.
- File attachments work.
- Folder attachments work.
- URL attachments work.
- Resources open correctly.
- Missing resources are handled.
- Search works.
- Completed tasks are archived.
- Tasks can be reopened.
- Data persists across restarts.
- The application works offline.
- The system tray works.
- The global shortcut works.
- Application settings persist.
- Installation and uninstallation work.
- Core workflows are tested.
- No critical bugs remain.
- Privacy requirements are met.

---

# 31. Final Product Definition

Parked is a local-first desktop checkpoint utility.

It is designed for people who regularly leave tasks unfinished and want to return to them without reconstructing their previous context.

It provides a simple system for capturing:

- What they were doing.
- What they accomplished.
- What they need to do next.
- What resources they need.

The product should remain small, fast, quiet and focused.

It should not become a project management system.

It should not become a file manager.

It should not become a workspace restoration platform.

Its purpose is straightforward:

**Help people stop working without losing their place, and help them resume without starting over.**

Park it. Pick it back up.
