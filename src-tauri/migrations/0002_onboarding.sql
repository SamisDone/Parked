-- Onboarding is for a first launch. A database that already holds tasks or
-- settings belongs to someone who has used Parked before, so they skip it.
INSERT INTO settings (key, value)
SELECT 'onboarded', 'true'
WHERE EXISTS (SELECT 1 FROM tasks) OR EXISTS (SELECT 1 FROM settings);
