# Node/Express XUMM backend

1) Install dependencies
   npm init -y
   npm i express axios body-parser dotenv

2) Create `.env` with XUMM_API_KEY and XUMM_API_SECRET (optional)

   Example `.env` (do NOT commit this file):
   XUMM_API_KEY=your_xumm_api_key_here
   XUMM_API_SECRET=your_xumm_api_secret_here

   You can also create `.env.example` with placeholders and commit that instead.

3) Run
   node xumm-backend.js

4) Configure your client to use the backend URL, e.g. http://localhost:3000/api/xumm/payload

Notes:
- The server loads environment variables using `dotenv` (if present) and also supports reading from process.env set in your shell.
- For production, set real env vars in your host environment and lock down CORS to allowed origins.
