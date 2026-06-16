# JuXiang Website Local Development

## Local Run

Use the Express server for real local development:

```bash
npm install
npm start
```

Open:

- Website: `http://127.0.0.1:3000/index.html`
- Admin: `http://127.0.0.1:3000/admin/`
- API: `http://127.0.0.1:3000/api/works`

Admin credentials are controlled by environment variables. Local development can use the server defaults, but production must override them:

```bash
ADMIN_USER=your-user ADMIN_PASS=your-password PORT=3000 npm start
```

## What Is Ready Locally

- `index.html` is the current original-visual website version.
- The works section first tries `/api/works?enabled=1`.
- If the API is unavailable, it falls back to built-in demo works so static preview still works.
- The admin panel supports image/video upload and works create/update/delete.
- Imported mini-program cases keep their original image/video/H5 URLs by default.
- Public work categories are consolidated into five website buckets: `互动开发`, `视觉设计`, `IP插画`, `视频影像`, `内容推文`.
- Mini-program records that no longer have a live public entry can use `mini-program-demo.html` as a simulated website preview.
- Uploaded files are stored in `admin/uploads/`.
- Works data is stored in `admin/data/works.db`.

## Mini-Program Case Migration

Import the existing categorized mini-program cases into the website CMS:

```bash
node tools/import_miniprogram_cases.js
```

Default behavior:

- Reuses original mini-program / OSS asset URLs.
- Does not copy or re-upload media into the website.
- Maps detailed mini-program labels into the five public website categories.
- Adds local simulated preview links for mini-program records: `/mini-program-demo.html?source_table=de_program&source_id=...`.
- Keeps `source_table` and `source_id` for dedupe and future refresh.
- Writes a review report to `outputs/migration/`.

Use `--refresh` to update existing imported rows from the source metadata:

```bash
node tools/import_miniprogram_cases.js --refresh
```

Use `--local-assets` only for offline preview; it points records to the downloaded local export instead of original source URLs.

## Test

Run the smoke test while `npm start` is running:

```bash
npm test
```

The test checks:

- Current website page loads.
- Works section renders.
- Navigation stays fixed.
- `/api/works` returns JSON.
- Work categories are limited to the five public buckets.
- At least one imported mini-program case opens the simulated preview page.
- `/admin/` requires auth.
- Authenticated admin page loads.
- File upload works.
- Temporary work create/delete works.
- Temporary upload file is cleaned locally.

## Deployment Notes

Deploy code first, then migrate/sync existing mini-program works by reusing their original asset URLs.

For backup or migration, keep these runtime directories:

- `admin/data/works.db`
- `admin/uploads/`

Do not deploy the full 3GB+ raw asset export into the public website unless you explicitly choose offline/local asset mode. Keep normal website assets under `assets/site/`; mini-program cases should reference their original asset URLs.

