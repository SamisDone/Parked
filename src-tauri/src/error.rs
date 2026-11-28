use std::fmt;

use crate::tasks::{StatusAction, TaskStatus};

#[derive(Debug)]
pub enum AppError {
    Validation(String),
    NotFound(&'static str),
    InvalidTransition {
        from: TaskStatus,
        action: StatusAction,
    },
    // A file or folder that is not at its saved path right now. The reference
    // is kept because the drive may simply be disconnected.
    Unavailable(String),
    // The database could not be opened at startup; the message says why.
    Unopened(String),
    Database(rusqlite::Error),
}

impl fmt::Display for AppError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            AppError::Validation(message)
            | AppError::Unavailable(message)
            | AppError::Unopened(message) => f.write_str(message),
            AppError::NotFound(message) => f.write_str(message),
            AppError::InvalidTransition { from, action } => write!(
                f,
                "A {} task cannot be {}.",
                from.as_str(),
                action.past_tense()
            ),
            AppError::Database(error) => write!(f, "database error: {error}"),
        }
    }
}

impl std::error::Error for AppError {}

impl From<rusqlite::Error> for AppError {
    fn from(error: rusqlite::Error) -> Self {
        AppError::Database(error)
    }
}
