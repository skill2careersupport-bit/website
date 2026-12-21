# Skill2Career website

React and Vite website deployed on Vercel.

## Contact form and Google Sheets

Contact submissions are sent to the Vercel serverless function at `/api/contact` and appended to the `Contact Messages` tab of the configured Google Sheet. The sheet is accessed server-side; Google credentials must never be added to client-side code or committed to the repository.

### Configure Google Sheets access

1. In Google Cloud Console, create or select a project and enable the Google Sheets API.
2. Create a service account and generate a JSON key. Keep the downloaded key private.
3. Open the target spreadsheet and share it with the service account email address as an **Editor**.
4. Create a sheet tab named `Contact Messages` and add these headers in row 1: `Submitted At`, `Name`, `Email`, `Message`.
5. In Vercel, open the project's **Settings → Environment Variables** and add:
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`: the service account's `client_email` from its JSON key.
   - `GOOGLE_PRIVATE_KEY`: the service account's `private_key` from its JSON key. Paste the full key, including the `BEGIN PRIVATE KEY` and `END PRIVATE KEY` lines.
   - `GOOGLE_SHEET_ID`: the ID between `/d/` and `/edit` in the spreadsheet URL.
6. Apply the variables to the desired Vercel environments and redeploy the project.

Do not expose the service account key in `VITE_*` variables, frontend code, or Git. The API validates submissions and appends values using the Sheets API's `RAW` input mode.

### Troubleshooting contact submissions

- If the form reports that it is not configured, verify all three environment variables are set for the Vercel deployment environment and redeploy after changing them.
- If Google returns an authorization error, confirm the Sheets API is enabled and the spreadsheet is shared with the service account email as an Editor.
- Confirm the spreadsheet ID is correct and the worksheet tab is named exactly `Contact Messages`.
- `.env` files are intentionally ignored by Git. Setting a local `.env` does not configure Vercel; add the values in the Vercel project settings instead.
- The regular Vite development server does not provide `/api/contact`. To test the API locally, run the project with the Vercel CLI and configure the same variables securely.

## Development

```sh
npm install
npm run dev
```

The Vite development server does not run Vercel serverless functions. To test contact submissions locally, use the Vercel CLI with the required environment variables configured.

## Build

```sh
npm run build
```

## Internships, certificates and administration

The internships and certificate system uses PostgreSQL. Configure these environment variables in Vercel and local `.env` files:

- `DATABASE_URL`: PostgreSQL connection string.
- `DATABASE_SSL`: set to `false` only for a local database that does not require SSL; the default is SSL.
- `ADMIN_SESSION_SECRET`: random secret of at least 32 characters.
- `ADMIN_EMAIL` and `ADMIN_PASSWORD`: one-time values used by the admin seed script.

Run the database migration and create the first administrator:

```sh
npm run db:migrate
npm run db:seed-admin
```

The protected administration page is available at `/admin`. API routes `/api/internships`, `/api/certificates`, and `/api/admin/auth` require the configured database and session secret.

No database credentials or administrator passwords belong in `VITE_*` variables, source code, or Git.
