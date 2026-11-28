CREATE TABLE tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL CHECK (length(trim(title)) > 0),
    progress_note TEXT NOT NULL DEFAULT '',
    next_action TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'parked'
        CHECK (status IN ('parked', 'active', 'completed')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    completed_at TEXT,
    CHECK ((status = 'completed') = (completed_at IS NOT NULL))
);

CREATE TABLE resources (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL,
    resource_type TEXT NOT NULL CHECK (resource_type IN ('file', 'folder', 'url')),
    name TEXT NOT NULL,
    path TEXT,
    url TEXT,
    created_at TEXT NOT NULL,
    CHECK (
        (resource_type IN ('file', 'folder') AND path IS NOT NULL AND url IS NULL)
        OR (resource_type = 'url' AND url IS NOT NULL AND path IS NULL)
    ),

    FOREIGN KEY (task_id)
        REFERENCES tasks(id)
        ON DELETE CASCADE
);

CREATE TABLE settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_updated_at ON tasks(updated_at);
CREATE INDEX idx_resources_task_id ON resources(task_id);
