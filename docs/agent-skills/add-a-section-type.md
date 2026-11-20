# Playbook: Add a section type

A section type touches all three parts of the contract:

1. **Shared** — add the type to `SectionType` in
   `packages/shared/src/schema.ts`. If the props shape is new, document it
   there. Breaking shape change → bump `SCHEMA_VERSION`.
2. **Backend** — compose it in `SiteSchemaService`
   (`apps/admin/src/server/services/site-schema.service.ts`): decide which
   merchant field/section key feeds it, resolve its data (services/gallery/
   offers/…) into `props`. If merchants should toggle it, add the key to
   `SECTION_DEFINITIONS` in `packages/shared/src/constants.ts` so the admin
   section editor picks it up automatically.
3. **Web** — implement the component in each template that supports it and
   add it to that template's registry. Templates that don't support it simply
   skip it (graceful by design).
4. **Admin editor** — if the section has editable content, it belongs in the
   merchant record or a catalogue collection (see add-a-module.md); theme/
   visibility/order come free from the existing settings UI.
5. Test: schema endpoint shows the section; web renders it; disabling it in
   admin removes it from the rendered site after publish.
