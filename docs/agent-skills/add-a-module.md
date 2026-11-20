# Playbook: Add a module (backend entity)

1. **Model** — add to `apps/admin/prisma/schema.prisma` with `@@map("gg_...")`
   and `merchantId @map("merchant_id")` if merchant-owned. Run a migration
   (see database-change.md).
2. **Repository** — add a class in `apps/admin/src/server/repositories/`
   extending `MerchantScopedRepository` for merchant-owned data; register it
   in the `repositories` object. No Prisma anywhere else.
3. **Service** — add a class in `apps/admin/src/server/services/`; scope via
   the actor (JWT), call `auditService.log(...)` on every mutation.
4. **Controller** — add to `apps/admin/src/server/controllers/`; parse and
   validate input (zod), call the service, shape the response.
5. **Route** — thin file under `apps/admin/src/app/api/v1/...` delegating to
   the controller.
6. **Admin UI** — page under `apps/admin/src/app/admin/...` consuming the API
   via `components/admin/api.ts`; reuse `CrudPage`/`Skeleton` where possible.
7. Verify: `npm run build` + a curl pass against the new endpoints.
