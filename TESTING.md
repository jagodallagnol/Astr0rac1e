# Testing Guide

## Current Testing Status

⚠️ **Note**: This project currently lacks automated tests. This is a priority for v1.1.

---

## Manual Testing Checklist

Before each release, manually test these scenarios:

### Frontend Tests

#### UI Rendering
- [ ] Page loads without errors
- [ ] Logo and title display correctly
- [ ] CRT scanline effects render
- [ ] Color scheme is correct (lime green #ccff00 on void #050505)
- [ ] Fonts load correctly (Orbitron, Share Tech Mono, UnifrakturMaguntia)

#### Moon Phase Display
- [ ] Moon phase name displays
- [ ] Illumination percentage shows (0-100%)
- [ ] Zodiac sign updates correctly
- [ ] Moon degree displays (0-30°)

#### Trading Signals
- [ ] Signals render in signal list
- [ ] Direction displays (LONG/SHORT)
- [ ] Confidence shows (0-100%)
- [ ] Reason text visible
- [ ] Timestamp shows

#### Responsive Design
- [ ] Mobile (375px width): Layout stacks, readable text
- [ ] Tablet (768px): Proper spacing
- [ ] Desktop (1920px): Full-width layout correct
- [ ] Notch safe area respected on iPhone

#### Navigation
- [ ] Nav menu toggles on mobile
- [ ] Connect Wallet button visible and clickable
- [ ] Navigation doesn't break functionality

### Backend Tests

#### GET /api/astro
```bash
curl -s http://localhost:8888/.netlify/functions/astro | jq .
```

Verify:
- [ ] Returns 200 status
- [ ] Has `timestamp` field (ISO 8601 format)
- [ ] `moon` object includes: `phase`, `illumination`, `sign`, `degree`
- [ ] `planets` array has Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn
- [ ] `aspects` array includes aspect objects with planet pairs
- [ ] `signals` array has trading signals with LONG/SHORT directions
- [ ] Cache works: second call returns same data within 60s

#### POST /api/xumm/payload
```bash
curl -X POST http://localhost:8888/.netlify/functions/xumm-payload \
  -H "Content-Type: application/json" \
  -d '{
    "tx": {
      "Account": "rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH",
      "TransactionType": "OfferCreate",
      "TakerGets": "500",
      "TakerPays": {"currency": "USD", "issuer": "rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B", "value": "1"},
      "Fee": "12",
      "Sequence": 1
    },
    "memo": "ÆTHER Oracle Signal"
  }'
```

Verify:
- [ ] Returns 200 status
- [ ] Response includes `uuid` (unique request ID)
- [ ] Response includes `next.xumm` (signing URL)
- [ ] Response includes `refs.qr_png` (QR code URL)
- [ ] Can scan QR in Xaman and approve

### Wallet Integration

#### Setup
- [ ] Install Xaman wallet app (testnet recommended)
- [ ] Create or import account
- [ ] Copy account address

#### Test Flow
- [ ] Click "Connect Wallet" button
- [ ] QR code appears
- [ ] Scan with Xaman
- [ ] Xaman shows signing request
- [ ] Can approve in Xaman
- [ ] App shows signed transaction
- [ ] Can submit to ledger

### Performance Tests

#### Response Times
- [ ] `/api/astro` responds in < 200ms (first call)
- [ ] `/api/astro` responds in < 50ms (cached call)
- [ ] Page load complete in < 3s on 3G connection

#### Resource Usage
- [ ] Page size < 500KB
- [ ] No memory leaks (check DevTools)
- [ ] No console errors or warnings
- [ ] CPU usage stays low on idle

#### Browser Compatibility
- [ ] Chrome/Edge 90+: ✅ Works
- [ ] Firefox 88+: ✅ Works
- [ ] Safari 14+: ✅ Works
- [ ] Mobile browsers: ✅ Works

---

## Automated Testing Setup (TODO for v1.1)

### Unit Tests
Use Jest for unit tests:

```bash
npm install --save-dev jest
```

### Example: Test Moon Phase Calculation

```javascript
// __tests__/astro.test.js
describe('calcMoon', () => {
  test('calculates moon phase correctly', () => {
    const date = new Date('2026-03-10');
    const result = calcMoon(date);
    
    expect(result).toHaveProperty('phase');
    expect(result).toHaveProperty('illumination');
    expect(result.illumination).toBeGreaterThanOrEqual(0);
    expect(result.illumination).toBeLessThanOrEqual(1);
    expect(result).toHaveProperty('name');
    expect(['New Moon', 'Waxing Crescent', ...].includes(result.name)).toBe(true);
  });
});
```

### Integration Tests
Use Playwright for E2E tests:

```bash
npm install --save-dev @playwright/test
```

### CI/CD Testing
Set up GitHub Actions to run tests on every push.

---

## Test Coverage Goals

Target 80%+ coverage for:
- ✅ Core ephemeris calculations
- ✅ Signal generation logic
- ✅ API endpoints
- ⏳ UI components
- ⏳ Wallet integration

---

## Debug Mode

### Enable Debug Logging

In browser console:
```javascript
// Enable verbose logging
window.DEBUG = true;

// Check app state
console.log(window.appState);

// Watch signal generation
window.appState.on('signal', (signal) => {
  console.log('Signal generated:', signal);
});
```

### Network Inspection
1. Open DevTools → Network tab
2. Watch API calls
3. Check response times
4. Verify response data

### Storage Inspection
In DevTools → Application → Local Storage:
- Check `appSettings` (user preferences)
- Check `walletAddress` (connected wallet)

---

## Common Issues & Solutions

### Issue: API returns 500 error
**Solution**: Check .env variables exist:
```bash
echo $XUMM_API_KEY  # Should print key
echo $XUMM_API_SECRET  # Should print secret
```

### Issue: Moon phase doesn't match timeanddate.com
**Solution**: Our implementation is simplified for demo purposes. 
For production accuracy, integrate with VSOP87 ephemeris data.

### Issue: Signals too frequent or too rare
**Solution**: Adjust aspect tolerance thresholds in `calcAspects()`:
```javascript
// In astro.js, adjust these values:
if (normalized < 30)  // Tighter = fewer signals
```

### Issue: Wallet QR code doesn't appear
**Solution**: 
1. Check .env has XUMM_API_KEY and XUMM_API_SECRET
2. Verify network request succeeds in DevTools
3. Check Xaman account is on same network (testnet or mainnet)

---

## Before Deployment

Run this checklist:
- [ ] All manual tests pass
- [ ] No console errors
- [ ] No missing environment variables
- [ ] API responses valid
- [ ] Page loads under 3s
- [ ] Mobile responsive working
- [ ] Wallet integration tested

---

## Continuous Testing

After deployment, monitor:
- [ ] Netlify analytics
- [ ] Function execution times
- [ ] Error rates
- [ ] User feedback

---

## Contributing Tests

Want to add tests? See [CONTRIBUTING.md](./CONTRIBUTING.md)

We need help with:
- Unit tests for ephemeris calculations
- Integration tests for API endpoints
- E2E tests for user workflows
- Performance benchmarks

---

## Resources

- [Jest Documentation](https://jestjs.io/)
- [Playwright Guide](https://playwright.dev/)
- [Netlify Functions Testing](https://docs.netlify.com/functions/overview/#testing)
- [XRP Ledger Testing](https://xrpl.org/test-networks.html)
