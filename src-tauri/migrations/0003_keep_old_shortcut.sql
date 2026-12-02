-- The default shortcut changed from Ctrl+Shift+P to Ctrl+Alt+Shift+P. A shortcut
-- is only stored once someone records one, so without this row everyone who
-- kept the old default would find it moved after updating. Anyone who
-- finished onboarding keeps Ctrl+Shift+P. A recorded shortcut is left alone.
INSERT INTO settings (key, value)
SELECT 'shortcut', 'Ctrl+Shift+P'
WHERE EXISTS (SELECT 1 FROM settings WHERE key = 'onboarded' AND value = 'true')
  AND NOT EXISTS (SELECT 1 FROM settings WHERE key = 'shortcut');
