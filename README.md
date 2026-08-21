# HostPilot

HostPilot is an MVP party-planning app for building a Swiggy Food + Instamart agent flow.

## What Works Now

- Party questionnaire.
- Menu category cards.
- Mock menu generation with Gemini fallback support.
- Order vs cook toggles.
- Budget tracker and co-host split.
- Dietary, serving-size, cultural-fit, weather, leftover, and timeline panels.
- Mock checkout review that keeps real Swiggy order placement disabled.
- Free browser voice intake for requirement gathering.
- Swiggy OAuth start/callback routes wired for the whitelisted redirect URI.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Gemini

Create `.env.local`:

```bash
GEMINI_API_KEY=your_key_here
```

If the key is missing, the app uses the deterministic fallback menu generator.

## Swiggy MCP Integration

The repo now has OAuth 2.1 + PKCE wiring for Swiggy Access:

- `GET /api/auth/swiggy/start` begins auth
- `GET /api/auth/swiggy/callback` exchanges the code for a token
- `SWIGGY_REDIRECT_URI` must match the URI whitelisted by Swiggy exactly

Important docs constraints:

- OAuth 2.1 with PKCE, no static Swiggy API key.
- Always call `get_addresses` before Food or Instamart search.
- Food and Instamart carts are independent.
- Food cart is single-restaurant; multi-restaurant party plans need separate order batches.
- Confirm totals before `place_food_order` or Instamart `checkout`.
