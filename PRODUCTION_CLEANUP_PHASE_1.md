# NHHMS — Production Cleanup Phase 1

This phase is cumulative and preserves the existing marketplace functionality.

## Completed cleanup

- Added `typecheck` and `check` scripts for repeatable production validation.
- Enabled Vite native `tsconfig` path resolution explicitly.
- Kept `vite-tsconfig-paths` declared because the current Lovable TanStack config declares it as a peer dependency; the dependency should not be removed blindly.
- Confirmed React image priority attributes use the correct camelCase `fetchPriority`.
- Expanded `.env.example` to document the server-only `SUPABASE_SERVICE_ROLE_KEY`.
- Preserved the existing Supabase environment variable names and project configuration.

## Validation note

A full dependency install/build could not be completed in the maintenance environment because `npm install` timed out and the uploaded project does not contain `node_modules`. The codebase was inspected statically; no changes were made to the database schema in this phase.

## Next validation on Windows

```bash
npm install
npm run typecheck
npm run lint
npm run build
```
