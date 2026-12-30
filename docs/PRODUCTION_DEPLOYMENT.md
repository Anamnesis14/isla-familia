# Isla Familia — official production deployment

**Official and only player review URL:** https://isla-familia.client-lavorodubai.workers.dev/

## Source of truth

- GitHub: `Anamnesis14/isla-familia`, branch `main`.
- Worker: `isla-familia` in the `client.lavorodubai` Cloudflare account.
- Deployment: **Cloudflare Workers Builds** using its already-connected GitHub repository and Cloudflare-managed build token. GitHub Actions is used for tests, **not** production upload.
- Build command: `npm run build`.
- Deploy command: `npx wrangler deploy`; reads existing `wrangler.jsonc`, including Worker, assets, and Durable Object migration.
- `main` and Cloudflare Worker share the official URL. Do not tell the owner to review a branch/preview URL as production.

## Release procedure (manual approval only)

1. Inspect changed source and preserve live behavior.
2. Run all unit, asset, TypeScript, Vite, and relevant browser tests in GitHub CI. Review any failures.
3. Merge approved changes to `main`.
4. **After the owner's deployment approval**, start a Cloudflare Workers Build **manually** for the exact verified `main` commit. Use the existing connected Cloudflare authorization; never request that the owner paste or create a new GitHub Actions `CLOUDFLARE_API_TOKEN` secret.
5. Wait until the Cloudflare build reports `stopped` with `build_outcome: success`; verify the build source commit, current Worker deployment/version, and accessibility of the official URL. Device performance and character visual fidelity must still be tested on phones.
6. Report commit, build ID, Worker deployment/version, official URL, and remaining limitations.

Cloudflare Workers Builds configuration is attached to the existing Worker. The production trigger watches `main` but is **path-gated** with `.isla-release/approved-deployment.json`, an intentionally unused release marker. Ordinary pushes to main do not automatically deploy. Explicitly launched manual Cloudflare builds bypass the path filter and deploy to the same Worker.

## Avoid past deployment confusion

The obsolete `.github/workflows/deploy.yml` used a missing `CLOUDFLARE_API_TOKEN` secret, even though Cloudflare Workers Builds had already been building and deploying every `main` push. The redundant workflow was removed on 2026-12-30. Do not restore it or create new production URLs. Do not infer Cloudflare failure from a GitHub Actions deployment job: inspect the actual Cloudflare Workers Builds record.

Production release requests must not silently include draft PR changes. A build from a particular commit is not proof of mobile FPS or that every proposed feature has shipped.
