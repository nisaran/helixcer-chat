-- Closed chats are unassigned. Clear assignees left on chats closed before that rule.
UPDATE conversations
SET assigned_to = ''
WHERE status = 'closed'
  AND TRIM(COALESCE(assigned_to, '')) <> '';
