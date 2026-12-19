-- Keep live previous-step values while a custom automation waits for the next reply.
ALTER TABLE automation_sessions ADD COLUMN step_outputs TEXT NOT NULL DEFAULT '';
