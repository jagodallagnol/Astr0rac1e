# Astr0rac1e — ÆTHER_OS on XRPL

**Astrology Trading Oracle** powered by ephemeris calculations and XUMM wallet integration on the XRP Ledger.

## 🌟 Features

- 🌙 **Real-time Ephemeris**: Moon phases, planetary positions, zodiac aspects
- 📈 **Trading Signals**: AI-generated signals based on astrological aspects (LONG/SHORT)
- 💎 **XRPL Integration**: Direct OfferCreate transactions via Xaman wallet
- ⚡ **Serverless Backend**: Netlify Functions (no server maintenance)
- 🎨 **ÆTHER_OS v12**: Cyberpunk design with CRT effects, lime neon (#ccff00), void dark (#050505)
- 🔒 **Security First**: API secrets on server, client-side only public endpoints

## 📊 Architecture

### Frontend
- **Vanilla ES6 Modules** (no framework bloat)
- `index.html` - ÆTHER_OS UI with responsive design
- `js/app.js` - Core orchestrator + appState management
- `js/ui.js` - Signal rendering + astro data visualization
- `js/astro-client.js` - Backend API client + XRPL tx building
- `js/nav.js` - Navigation + wallet setup

### Backend (Netlify Functions)
- `GET /api/astro` - Returns ephemeris data + signals (cached 60s)
- `POST /api/xumm/payload` - Creates XUMM signing requests (server-side secrets)

### Design System
- **Colors**: `--lime: #ccff00`, `--void: #050505`, `--red: #ff3333`, `--green: #00ff88`
- **Fonts**: UnifrakturMaguntia (logo), Orbitron (data), Share Tech Mono (UI)
- **Effects**: CRT scanlines, flicker animation, neon glow shadows

## 🚀 Quick Start

### Local Development

```bash
git clone https://github.com/jagodallagnol/Astr0rac1e.git
cd Astr0rac1e
npm install -g netlify-cli
netlify dev
```

Open: `http://localhost:8888`

### Environment Variables

Create `.env` locally (NOT committed):
```
XUMM_API_KEY=your-key-from-xumm.com
XUMM_API_SECRET=your-secret
```

Get credentials: https://xumm.app/developers

### Deploy to Netlify

1. Connect repo to Netlify (auto-deploy on push)
2. Add environment variables in Netlify dashboard:
   - `XUMM_API_KEY`
   - `XUMM_API_SECRET`
3. Push to main branch → Auto-deploy ✅

**Deploy Button:**
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/jagodallagnol/Astr0rac1e)

## 📱 How It Works

### Trading Flow
1. User connects Xaman wallet (setup modal)
2. System fetches ephemeris data every 60 seconds
3. Calculates planetary aspects (conjunction, sextile, trine, opposition)
4. Generates LONG/SHORT signals based on aspects:
   - **Venus harmonics** → BULLISH (confidence 78%)
   - **Mars tension** → BEARISH (confidence 72%)
   - **Jupiter trine** → BULLISH (confidence 81%)
5. User approves signal → Xaman signing request
6. Transaction executed on XRPL via OfferCreate

### Signal Example
```json
{
  "pair": "XRP/USD",
  "direction": "LONG",
  "confidence": 78,
  "reason": "Venus trine Sun indicates expansion",
  "aspect": "Venus trine Sun",
  "timestamp": "2026-03-10T16:42:30Z"
}
```

## 🔐 Security

✅ **No secrets in client code**
- API keys stored in Netlify environment only
- Backend creates XUMM payloads server-side
- Client only calls public endpoints
- All XRPL transactions signed in Xaman (not in browser)

## 📚 API Reference

### GET /api/astro
Returns current ephemeris data with trading signals.

**Response:**
```json
{
  "timestamp": "2026-03-10T16:42:30Z",
  "moon": {
    "phase": "Waxing Gibbous",
    "illumination": 75,
    "zodiacSign": "Sagittarius",
    "degree": 245.5
  },
  "planets": [
    {"name": "Sun", "sign": "Pisces", "degree": 19.2},
    {"name": "Moon", "sign": "Sagittarius", "degree": 5.1},
    ...
  ],
  "aspects": [
    {"planet1": "Venus", "planet2": "Sun", "type": "trine", "angle": 120},
    ...
  ],
  "signals": [
    {
      "pair": "XRP/USD",
      "direction": "LONG",
      "confidence": 78,
      "reason": "Venus harmonic alignment...",
      "aspect": "Venus trine Sun",
      "timestamp": "2026-03-10T16:42:30Z"
    }
  ]
}
```

### POST /api/xumm/payload
Creates a XUMM signing payload for transaction approval.

**Request:**
```json
{
  "tx": {
    "Account": "rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH",
    "TransactionType": "OfferCreate",
    "TakerGets": "500",
    "TakerPays": {...},
    "Fee": "12",
    "Sequence": 123456
  },
  "memo": "ÆTHER Oracle • LONG • Venus trine Sun • Conf: 78%"
}
```

**Response:**
```json
{
  "uuid": "12345678-1234-1234-1234-123456789012",
  "next": {
    "xumm": "https://xumm.app/sign/12345678-1234-1234-1234-123456789012",
    "deeplink": "xumm://xumm.app/sign/..."
  },
  "refs": {
    "qr_png": "https://..."
  }
}
```

## 🛠 Tech Stack

- **Frontend**: Vanilla JS ES6, HTML5, CSS3
- **Backend**: Netlify Functions (Node.js serverless)
- **XRPL**: xrpl.js library (via browser fetch)
- **Wallet**: Xaman (formerly XUMM) for signing
- **Hosting**: Netlify (auto-deploy from GitHub)
- **Design**: Custom CSS with CRT effects

## 📖 Project Structure

```
Astr0rac1e/
├── public/
│   ├── index.html           # Main UI
│   ├── js/
│   │   ├── app.js           # Orchestrator
│   │   ├── ui.js            # Rendering
│   │   ├── astro-client.js  # API client
│   │   └── nav.js           # Navigation
│   └── css/                 # (inline in index.html)
├── netlify/
│   └── functions/
│       ├── astro.js         # GET /api/astro
│       └── xumm-payload.js  # POST /api/xumm/payload
├── netlify.toml             # Netlify config
├── .gitignore               # Security
└── README.md                # This file
```

## 🌍 Supported Assets

Currently trading:
- **XRP/USD** - Primary pair

Easily expandable to BTC, ETH, etc.

## 📝 License

Private project. Contact for licensing inquiries.

## 🤝 Contributing

- **xrpipa** - Collaborator

## 🚨 Disclaimer

This is an **experimental oracle system** for educational purposes. Astrological analysis is not financial advice. Always verify signals independently before trading real assets. Use testnet for initial testing.

## 📞 Support

For issues or questions:
- GitHub Issues: [Astr0rac1e/issues](https://github.com/jagodallagnol/Astr0rac1e/issues)
- Email: jagodallagnol@github.com

---

**Made with ✨ by jagodallagnol**
