# Local Development Setup Guide

## Prerequisites

- **Node.js** >= 16.x
- **npm** >= 7.x or **yarn**
- **Git**
- **Netlify CLI** (for local function testing)
- A **Xaman (XUMM) wallet** account (free at xumm.app)

---

## 1. Clone the Repository

```bash
git clone https://github.com/jagodallagnol/Astr0rac1e.git
cd Astr0rac1e
```

---

## 2. Install Dependencies

```bash
npm install
# or
yarn install
```

This installs:
- `netlify-cli` - For local Netlify Functions development

---

## 3. Set Up Environment Variables

Create a `.env` file in the project root (NOT committed to git):

```bash
touch .env
```

Add your XUMM credentials:

```env
XUMM_API_KEY=your-api-key-here
XUMM_API_SECRET=your-api-secret-here
```

**How to get XUMM credentials:**
1. Go to https://xumm.app/developers
2. Create a new app
3. Copy API Key and API Secret
4. Paste into `.env`

⚠️ **IMPORTANT**: Never commit `.env` to git! It's in `.gitignore`.

---

## 4. Start Local Development Server

```bash
npm run dev
# or
netlify dev
```

This will:
- Start frontend on `http://localhost:8888`
- Start Netlify Functions on `http://localhost:8888/.netlify/functions/`
- Auto-reload on file changes

---

## 5. Test the App

### Frontend
Open `http://localhost:8888` in your browser. You should see:
- ÆTHER_OS v12 cyberpunk interface
- Moon phase data
- Trading signals
- Wallet connection option

### Backend Functions

Test the ephemeris endpoint:
```bash
curl http://localhost:8888/.netlify/functions/astro
```

Expected response:
```json
{
  "timestamp": "2026-03-10T16:42:30Z",
  "moon": {
    "phase": "Waxing Gibbous",
    "illumination": 0.75,
    ...
  },
  "planets": {...},
  "aspects": [...],
  "signals": [...]
}
```

---

## 6. File Structure Overview

```
Astr0rac1e/
├── public/                        # Frontend (static files)
│   ├── index.html                # Main UI file
│   ├── css/
│   │   └── styles.css            # Embedded styles
│   └── js/
│       ├── app.js                # Main orchestrator
│       ├── ui.js                 # UI rendering logic
│       ├── astro-client.js       # API client
│       ├── astro.js              # Astro calculations (client-side)
│       ├── nav.js                # Navigation & wallet setup
│       ├── xaman.js              # Xaman integration
│       ├── clock.js              # Real-time clock display
│       ├── stars.js              # Star field animation
│       └── xumm-client.js        # XUMM client helpers
│
├── netlify/
│   └── functions/                # Serverless functions
│       ├── astro.js              # GET /api/astro (ephemeris + signals)
│       └── xumm-payload.js       # POST /api/xumm/payload (signing requests)
│
├── netlify.toml                   # Netlify configuration
├── package.json                   # Dependencies & scripts
├── .gitignore                     # Git ignore rules
├── .env                           # Local environment vars (not in git)
└── README.md                      # Project documentation
```

---

## 7. Key Concepts

### Ephemeris Data
Astronomical positions of celestial bodies. The app calculates:
- **Moon Phase**: Illumination % and zodiac sign
- **Planetary Positions**: Longitude in zodiac
- **Aspects**: Angular relationships between planets

### Trading Signals
Generated based on planetary aspects:
- **LONG Signal**: When Venus, Jupiter, or Sun aspects are positive
- **SHORT Signal**: When Mars tension aspects occur
- **Confidence**: 65-81% based on aspect type

### XRPL Transaction
When user approves a signal:
1. Frontend sends tx details to `/api/xumm/payload`
2. Backend creates XUMM signing request
3. User approves in Xaman wallet
4. Transaction broadcasts to XRP Ledger

---

## 8. Troubleshooting

### Functions not working locally
```bash
# Make sure netlify CLI is installed
npm install -g netlify-cli

# Clear cache and rebuild
rm -rf .netlify
netlify dev
```

### Port 8888 already in use
```bash
# Change the port in netlify.toml or use:
netlify dev --port 9999
```

### Environment variables not loading
```bash
# Check .env file exists and has correct format
cat .env

# Make sure no .env.local or .env.development overrides exist
ls -la | grep .env
```

### XUMM connection fails
```bash
# Verify credentials in .env
echo $XUMM_API_KEY
echo $XUMM_API_SECRET

# Test endpoint manually
curl -X POST http://localhost:8888/.netlify/functions/xumm-payload \
  -H "Content-Type: application/json" \
  -d '{
    "tx": {
      "TransactionType": "OfferCreate",
      "Account": "rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH",
      "TakerGets": "500",
      "TakerPays": "1",
      "Fee": "12"
    }
  }'
```

---

## 9. Debugging

### Browser Developer Tools
```javascript
// Check appState in console
console.log(window.appState);

// Check API responses
fetch('/.netlify/functions/astro')
  .then(r => r.json())
  .then(d => console.log(d));
```

### Netlify Functions Logs
```bash
# Real-time function logs
netlify dev --verbose
```

---

## 10. Next Steps

1. ✅ Frontend is working
2. ✅ Local functions are working
3. Ready to deploy to Netlify! (see DEPLOYMENT.md)

---

## Need Help?

- Check the [main README](./README.md) for architecture overview
- See [ROADMAP.md](./ROADMAP.md) for planned features
- Open an issue on GitHub: https://github.com/jagodallagnol/Astr0rac1e/issues
