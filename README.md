# MarketBook — Web App

The real MarketBook front end, built with Vite + React. This is a proper standalone
website — not a preview — so once deployed it works from any browser or phone, and
can actually reach your backend.

## Before you deploy: point it at your backend

Open the file named `.env` in this folder. It should contain:

```
VITE_API_BASE=https://marketbook-backend.onrender.com
```

Change that URL if your Render address is different — copy it exactly from your
Render dashboard.

## Deploy it (same pattern as the backend, using Vercel instead of Render)

1. Push this folder to a **new** GitHub repository, e.g. `marketbook-web` — same
   steps as before:
   ```
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/yourusername/marketbook-web.git
   git branch -M main
   git push -u origin main
   ```
2. Go to `vercel.com`, sign up/log in (you can use your GitHub account to sign in
   directly — one click).
3. Click **Add New → Project**.
4. Find `marketbook-web` in your GitHub repos and click **Import**.
5. Vercel auto-detects Vite — leave the default settings.
6. Under **Environment Variables**, add:
   - Key: `VITE_API_BASE`
   - Value: your Render backend URL (same as in `.env`)
7. Click **Deploy**.

In a minute or two you'll get a real address like `https://marketbook-web.vercel.app`
— that's your live app. Open it on your phone, sign up, and it'll actually save data
to your real backend on Render.

## Local testing (optional)

```
npm install
npm run dev
```

Opens at `http://localhost:5173` and talks to whatever `VITE_API_BASE` points to.
