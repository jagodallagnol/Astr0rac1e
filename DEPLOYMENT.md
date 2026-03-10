# Deployment Guide - Deploy to Netlify

## Quick Start (Recommended)

### Option 1: Deploy Button (Fastest)

Click this button to deploy directly to Netlify:

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/jagodallagnol/Astr0rac1e)

You'll be prompted to:
1. Authorize GitHub access
2. Create a new site
3. Add environment variables (see step 2 below)
4. Deploy! 🚀

---

## Manual Setup (More Control)

### Step 1: Connect GitHub to Netlify

1. Go to https://app.netlify.com
2. Click **"New site from Git"**
3. Choose **GitHub** as provider
4. Select **jagodallagnol/Astr0rac1e** repository
5. Click **Deploy site**

### Step 2: Add Environment Variables

In Netlify Dashboard:
1. Go to **Site settings** → **Build & Deploy** → **Environment**
2. Click **Edit variables**
3. Add these variables:
   ```
   XUMM_API_KEY = your-key-from-xumm.com
   XUMM_API_SECRET = your-secret
   ```
4. **Save** and redeploy

### Step 3: Configure Build Settings

In **Site settings** → **Build & Deploy**:

- **Build command**: `npm install`
- **Publish directory**: `public`
- **Functions directory**: `netlify/functions`

(These should be auto-detected, but verify if needed)

### Step 4: Deploy

1. Push code to main branch:
   ```bash
   git add .
   git commit -m "My changes"
   git push origin main
   ```

2. Netlify automatically deploys! Check **Deploys** tab for status.

---

## Get XUMM API Credentials

1. Visit https://xumm.app/developers
2. Log in with your Xaman wallet
3. Click **Create new app**
4. Fill in:
   - App name: `Astr0rac1e`
   - Website: Your Netlify URL (e.g., https://astr0rac1e.netlify.app)
   - Description: "Astrology Trading Oracle"
5. Copy:
   - **API Key** → `XUMM_API_KEY`
   - **API Secret** → `XUMM_API_SECRET`
6. Add to Netlify environment variables

---

## Verify Deployment

### Check Frontend
- Visit your Netlify URL: `https://your-site.netlify.app`
- Should see ÆTHER_OS UI with CRT effects
- Should display current moon phase & trading signals

### Check Backend Functions
```bash
# Replace YOUR_DOMAIN with your actual Netlify domain
curl https://YOUR_DOMAIN.netlify.app/.netlify/functions/astro
```

Expected response:
```json
{
  "timestamp": "2026-03-10T16:42:30Z",
  "moon": { ... },
  "planets": { ... },
  "aspects": [ ... ],
  "signals": [ ... ]
}
```

### Check Xaman Integration
1. Click **Connect Wallet** on the app
2. Should show QR code
3. Scan with Xaman app
4. Wallet address should appear

---

## Custom Domain

To use a custom domain:

1. In Netlify Dashboard → **Site settings** → **Domain management**
2. Click **Add custom domain**
3. Enter your domain (e.g., `astr0rac1e.com`)
4. Follow DNS setup instructions
5. Update XUMM app redirect URL with new domain

---

## Environment Variables Reference

| Variable | Required | Where to Get |
|----------|----------|-------------|
| `XUMM_API_KEY` | ✅ Yes | https://xumm.app/developers |
| `XUMM_API_SECRET` | ✅ Yes | https://xumm.app/developers |

---

## Monitoring & Logs

### View Function Logs
In Netlify Dashboard → **Functions**:
- See real-time function execution logs
- Check error rates
- Monitor performance metrics

### Enable Site Analytics
In **Site settings** → **Analytics**:
- Enable Netlify Analytics
- Track visitor insights
- Monitor API performance

### Error Tracking
Consider adding Sentry for error tracking:
```bash
npm install @sentry/netlify
```

---

## Performance Tips

### Caching
- Ephemeris data cached for 60 seconds (see `netlify/functions/astro.js`)
- Frontend images cached via CloudFront
- API responses cached in browser

### Optimization
- Minify CSS/JS (Netlify does this automatically)
- Lazy load star animations
- Compress images
- Use HTTP/2

---

## Database (Optional for v2)

For storing signals and historical data:

### Option 1: Firebase (Recommended)
```bash
npm install firebase
```

### Option 2: MongoDB Atlas
- Create account at https://mongodb.com/cloud/atlas
- Get connection string
- Add to environment variables

### Option 3: PostgreSQL
- Use Netlify's serverless PostgreSQL partner
- Or use AWS RDS

---

## CI/CD Pipeline (Optional)

### GitHub Actions

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Netlify

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Install dependencies
        run: npm install
      
      - name: Deploy to Netlify
        uses: netlify/actions/cli@master
        with:
          args: deploy --prod
        env:
          NETLIFY_AUTH_TOKEN: ${{ secrets.NETLIFY_AUTH_TOKEN }}
          NETLIFY_SITE_ID: ${{ secrets.NETLIFY_SITE_ID }}
```

Then set up secrets in GitHub:
- `NETLIFY_AUTH_TOKEN`: Get from Netlify → User settings → Applications → Personal access tokens
- `NETLIFY_SITE_ID`: Get from Netlify → Site settings → Site details

---

## Troubleshooting

### Functions return 404
- Check `netlify/functions/` path is correct
- Verify functions are deployed (see Netlify dashboard)
- Clear browser cache

### Environment variables not loading
- Verify variables added in Netlify dashboard
- Redeploy after adding variables
- Check variable names match exactly

### XUMM connection fails
- Verify API credentials are correct
- Check redirect URL in XUMM app matches your domain
- Test with curl command above

### Site not loading
- Check deployment status (green checkmark)
- Review build logs
- Check for 404 errors on resources
- Clear CDN cache in Netlify dashboard

---

## Rollback

If deployment breaks:

1. Go to **Deploys** tab
2. Click on previous successful deploy
3. Click **Publish deploy**

Or via command line:
```bash
netlify deploy --prod --dir=public
```

---

## Next Steps

✅ Deployed to production!

What's next?
- [ ] Set up custom domain
- [ ] Add more trading pairs (BTC, ETH, etc)
- [ ] Integrate with Discord/email notifications
- [ ] Build historical signal database
- [ ] Create analytics dashboard

---

## Support

- **Netlify Docs**: https://docs.netlify.com
- **GitHub Issues**: https://github.com/jagodallagnol/Astr0rac1e/issues
- **Xaman Docs**: https://xumm.readme.io

---

**Happy trading! 🌙✨**
