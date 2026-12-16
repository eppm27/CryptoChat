# CryptoChat

An AI research assistant for crypto markets. Ask questions in plain English and get answers that
use live prices, news and your own portfolio, with charts drawn into the conversation.

Built with React, Node.js (Express), MongoDB and Google Gemini.

![Bit, the AI assistant, answering a question about Bitcoin with a 30-day price chart](docs/screenshots/ai-chat.png)

## What it does

- **AI chat**: answers stream in word by word from Gemini. The assistant remembers the
  conversation, knows what's in your wallet, and adds line, bar, pie or candlestick charts when
  they help.
- **Markets**: an explorer for the top coins by market cap, plus a page per coin with price and
  market-cap history.
- **Portfolio**: a wallet with gains and losses since purchase, a watchlist and saved questions.
- **News**: crypto headlines, filterable by coin.
- **Accounts**: sign-up, login and email password reset.

| Home | Wallet | Coin page |
| --- | --- | --- |
| ![Home: a question box and the demo portfolio](docs/screenshots/dashboard.png) | ![Wallet](docs/screenshots/wallet.png) | ![Bitcoin page](docs/screenshots/coin-details.png) |

## Design

CryptoChat keeps a quiet terminal look: amber on near-black, monospace text and pixel-font
headings, with one job per screen so a first-time visitor knows where to start. The home screen
is a question box and your portfolio; details such as candles, RSI and market size sit under
**More details** on each coin page, and every page says in one line what it's for.

The assistant is called **Bit**. It shows its state with a small text face: `[•‿•]` ready,
`[•_•]` thinking, `[^‿^]` a good day, `[x_x]` an error, `[o_o]` nothing here yet.

- **Navigation**: four places, Home, Ask Bit, Coins and Wallet. Watchlist and News sit under
  Coins; past chats and saved questions sit under Ask Bit.
- **Fonts**: IBM Plex Mono for text, VT323 for page titles and big numbers. Both are bundled with
  the app, so nothing loads from a font CDN.
- **Colour**: amber `#FFB000` only for headings and the main button, cyan `#7FD8FF` for Bit,
  green `#5FE08A` and red `#FF6B6B` for up and down, always with an arrow and a sign so they read
  without colour. Candles are hollow when the price closed up and filled when it closed down.
- **Theme**: `frontend/tailwind.config.js` maps the usual colour names onto the palette, chart
  colours live in `frontend/src/utils/chartTheme.js`, and `PageHeader` gives every page the same
  title, purpose line and section tabs.

Keyboard shortcuts work anywhere except while you're typing. Press `?` to see them:

| Key | Goes to |
| --- | --- |
| `1`–`4` | Home, Ask Bit, Coins, Wallet |
| `5`–`7` | Watchlist, News, Saved questions |
| `9` | Profile |
| `/` | The question box (or a new chat) |
| `?` | List of shortcuts |
| `Esc` | Close the list |

## Try the demo

The login page has a **Try the demo account** button. It runs entirely in the browser with
sample data, so no account, database or API keys are needed. In the demo, chat answers are
prepared samples built from that data and are labelled as samples.

The frontend can also be deployed on its own as a demo-only site (see
[Deployment](#deployment)).

## How it works

```
React (Vite) ──► Express API ──► MongoDB (users, chats, cached market data)
                      ├──────────► Google Gemini (answers, chart specs, chat titles)
                      ├──────────► CoinGecko (prices, history)
                      └──────────► Alpha Vantage, RapidAPI (news)
```

- **Streaming**: the API sends Gemini's answer to the browser as server-sent events.
- **Context**: each question is sent with the user's wallet, the last few messages of the chat,
  and market data for the coins it mentions.
- **Charts**: Gemini describes any chart it wants in a small JSON block. The server fills it with
  real price data and the frontend draws it.
- **Background refresh**: market data and news refresh hourly into MongoDB, so pages don't wait
  on outside APIs. All prices are in Australian dollars. Coin pages show news sentiment, the
  average score of the coin's recent articles.
- **Security**: passwords are hashed with bcrypt and never leave the server. Sessions use
  httpOnly cookies and renew while you use the app; "Remember me" keeps you signed in for 30
  days, otherwise the login ends when the browser closes. Logins and sign-ups are rate-limited,
  and each account gets an hourly allowance of AI messages. Wallet and profile input is
  validated. Password-reset links are single-use and expire after an hour.
- **Reports**: **Report a mistake** on an AI answer saves it to a `reports` collection for review.

## Run it locally

You need Node.js 22 or later, and MongoDB (local or Docker).

```bash
git clone https://github.com/eppm27/CryptoChat.git
cd CryptoChat
npm install
npm --prefix backend install
npm --prefix frontend install

cp backend/.env.example backend/.env    # then fill in your own values
docker run -d --name mongodb -p 27017:27017 mongo:7

npm run start:backend     # API on http://localhost:3000
npm run start:frontend    # app on http://localhost:5173 (in a second terminal)
```

### Environment variables

| Variable | Needed for |
| --- | --- |
| `MONGODB_URI`, `MONGODB_URI_CRYPTO` | Database (required) |
| `JWT_SECRET` | Sessions (required) |
| `FRONTEND_URL` | Allowed browser origin(s), comma-separated |
| `GEMINI_API_KEY` | The AI chat |
| `COINGECKO_API_KEY` | Market data |
| `ALPHA_VANTAGE_API_KEY`, `RAPIDAPI_KEY` | News (Alpha Vantage, plus a RapidAPI news source) |
| `ALPHA_VANTAGE_IND_KEY` | Technical indicators (RSI) |
| `TWELVE_DATA_API_KEY` | The maintenance data refresh |
| `EMAIL_LOGIN`, `EMAIL_PASSWORD` | Password-reset emails |
| `ADMIN_TOKEN` | Optional. Turns on the `/api/update-data` maintenance routes |
| `CHAT_LIMIT_PER_HOUR` | Optional. AI messages per account per hour (default 40) |
| `SESSION_HOURS` | Optional. How long a login lasts without activity (default 12) |

If a key is missing, the feature that needs it won't work, but the rest of the app still runs.
The demo needs none of them.

## Tests

```bash
npm run lint
npm test          # backend (Jest + an in-memory MongoDB) and frontend (Vitest)
npm run build
```

The backend tests include sign-up and login through the real server and database model, chat
memory, the admin-only routes, wallet input checks, session renewal and the hourly AI limit. GitHub Actions runs lint, tests and build on every push to
`main` and every pull request.

## Deployment

**Full app** (one service): the root `Dockerfile` builds the frontend and serves it from the
Express API, so the app and its API share one address. `render.yaml` sets this up on Render.
Add a MongoDB Atlas connection string and your API keys, then check that `/health` returns
`{"status":"ok"}`.

**Demo only** (no server): deploy the `frontend` folder to Vercel or any static host with
`VITE_DEMO_ONLY=true` set at build time. The sample-data demo is then always on, and the
sign-in, sign-up and password-reset screens are hidden. `frontend/vercel.json` sends every
address to the app.

## Background

CryptoChat began as a team capstone project for COMP3900 at UNSW. This repository is Ellis Mon's
portfolio version, which continues the project.

Crypto information in the app is educational, not financial advice.
