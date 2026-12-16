# Migrations

New migrations go here, named `YYYYMMDD_name.sql` with a version nobody else uses.

`legacy/` holds everything applied before 2026-12-27 (numbered `001`–`087` and the early dated files). Some versions repeat there, so the Supabase CLI can't replay it. It is a record, not a way to rebuild the database.

Apply one to production:

```bash
npx supabase db query --remote=<project-ref> --yes -f supabase/migrations/<file>.sql
```
