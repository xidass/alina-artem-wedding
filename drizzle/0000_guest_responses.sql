CREATE TABLE guest_responses (
  submission_id TEXT PRIMARY KEY NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  drinks TEXT NOT NULL,
  allergy TEXT NOT NULL CHECK (allergy IN ('Да', 'Нет')),
  submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
