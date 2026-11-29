-- Momente ohne Konto löschen können: beim Erstellen schickt das Gerät einen zufälligen Lösch-Schlüssel mit
-- und merkt ihn sich lokal. Lesbar ist die Spalte für niemanden (nicht in den Select-Grants);
-- geprüft wird nur in der Edge Function delete-moment (Service Role).
alter table public.moments add column if not exists delete_token uuid;
grant insert (delete_token) on public.moments to anon, authenticated;
