# Deploy HostPilot For Free

Recommended free host: Vercel.

HostPilot is a Next.js app with an API route for Gemini, so Vercel is the simplest free deployment path.

## 1. Push To GitHub

From this folder:

```bash
git init
git add .
git commit -m "Initial HostPilot demo"
```

Create an empty GitHub repository, then run the commands GitHub shows for pushing an existing repo.

Before pushing, confirm `.env.local` is not staged:

```bash
git status --short
```

You should not see `.env.local`.

## 2. Deploy On Vercel

1. Go to https://vercel.com/new
2. Import the GitHub repo.
3. Framework preset should auto-detect Next.js.
4. Build command: `npm run build`
5. Output directory: leave blank.
6. Install command: `npm install`

## 3. Add Environment Variable

In Vercel project settings, add:

```bash
GEMINI_API_KEY=your_key_here
```

Do not commit `.env.local`.

## 4. Redeploy

After adding the environment variable:

1. Go to Deployments.
2. Click the latest deployment menu.
3. Redeploy.

## 5. Share

Use the production URL Vercel gives you, usually:

```text
https://your-project-name.vercel.app
```

## Netlify Alternative

Netlify also supports modern Next.js, but Vercel is the smoother path for this specific app.
