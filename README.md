# gy26 — Griya Yoga 26 Tegal anniversary attendance

Standalone Next.js page with the lilac gradient theme and an attendance
checklist whose names come from the `Anniversary_GY26` Google Sheet.

```bash
npm install
npm run dev
```

Opens on http://localhost:4000.

## Modes

- **Read-only (default).** Names are read from the sheet's public CSV export.
  Ticks are saved in the browser of the device that made them.
- **Write-through.** With the Apps Script below deployed, every tick sets
  `Is_Attend` to TRUE in the sheet, and all devices see the same list.

## Enable write-through (one-time, ~5 minutes)

1. Open the sheet → **Extensions → Apps Script**.
2. Replace the default `Code.gs` with [`apps-script/Code.gs`](apps-script/Code.gs).
3. In that file, change `SECRET` from `change-me` to a password of your own.
4. **Deploy → New deployment → Web app**:
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**
   - Click **Deploy**, approve the permissions, and copy the **Web app URL**
     (ends in `/exec`).
5. In this folder create `.env.local`:

   ```
   APPS_SCRIPT_URL=<the web app URL>
   APPS_SCRIPT_SECRET=<the same SECRET as in Code.gs>
   ```

6. Restart `npm run dev`. The card footer will read
   "Tersimpan langsung ke Google Sheet".

If you edit `Code.gs` later, use **Deploy → Manage deployments → Edit → New
version**; the URL stays the same.
