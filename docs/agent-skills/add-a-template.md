# Playbook: Add a template (apps/web)

Templates are pure frontend. The backend does not change.

1. Create `apps/web/src/templates/<template-key>/` with section components
   (same section types as the schema) and a registry map
   `(sectionType → component)`.
2. Register the registry in `apps/web/src/templates/SiteRenderer.tsx`'s
   `TEMPLATE_REGISTRIES` under the new key.
3. Add the template to `TEMPLATES` in `packages/shared/src/constants.ts` so
   admin can offer it (Site & Theme + Preview switcher read from there).
4. The template must apply theme via the CSS variables SiteRenderer sets
   (`--primary`, `--bg`, `--font-display`, …) — never hardcode brand colours.
5. Test with the demo merchant: switch the merchant's `templateId` (admin →
   Site Preview with a draft token, then Site & Theme → Save & Publish).
