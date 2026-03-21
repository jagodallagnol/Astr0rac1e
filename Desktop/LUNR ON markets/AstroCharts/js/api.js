const API = {
    // Binance Top 10 Crypto Fetcher
    async getBinanceKlines(symbol = 'BTCUSDT', interval = '1d', limit = 1000) {
        try {
            const res = await fetch(`https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`);
            if (!res.ok) throw new Error("Binance API error");
            const data = await res.json();
            
            return data.map(candle => {
                const ts = candle[0];
                // Lightweight charts logic:
                // If interval is >= 1d, use 'YYYY-MM-DD' string.
                // If interval is < 1d, use Unix timestamp (seconds).
                let timeValue;
                if (interval.includes('d') || interval.includes('w') || interval.includes('M')) {
                    timeValue = new Date(ts).toISOString().split('T')[0];
                } else {
                    timeValue = ts / 1000; // Unix timestamp in seconds
                }
                
                return {
                    time: timeValue,
                    open: parseFloat(candle[1]),
                    high: parseFloat(candle[2]),
                    low: parseFloat(candle[3]),
                    close: parseFloat(candle[4]),
                    volume: parseFloat(candle[5])
                };
            });
        } catch (e) {
            console.error("Binance API Error", e);
            return [];
        }
    },

    // Fetch multiple batches for deep backtesting
    async getBinanceHistoricalDeep(symbol = 'BTCUSDT', interval = '1d', batches = 3) {
        let allKlines = [];
        let lastEndTime = Date.now();
        
        for (let i = 0; i < batches; i++) {
            const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=1000&endTime=${lastEndTime}`;
            try {
                const res = await fetch(url);
                const data = await res.json();
                if (data.length === 0) break;
                
                const batch = data.map(candle => {
                    const ts = candle[0];
                    let timeValue;
                    if (interval.includes('d') || interval.includes('w') || interval.includes('M')) {
                        timeValue = new Date(ts).toISOString().split('T')[0];
                    } else {
                        timeValue = ts / 1000;
                    }
                    return {
                        time: timeValue,
                        open: parseFloat(candle[1]),
                        high: parseFloat(candle[2]),
                        low: parseFloat(candle[3]),
                        close: parseFloat(candle[4]),
                        volume: parseFloat(candle[5]),
                        rawTime: ts
                    };
                });
                
                allKlines = [...batch, ...allKlines];
                lastEndTime = data[0][0] - 1; // Start before the first candle of this batch
            } catch (e) {
                console.error("Deep Fetch Error", e);
                break;
            }
        }
        
        // Sort and remove duplicates
        allKlines.sort((a, b) => (typeof a.time === 'string' ? new Date(a.time) : a.time) - (typeof b.time === 'string' ? new Date(b.time) : b.time));
        return allKlines;
    },
    
    // Yahoo Finance Proxy Fetcher (via our server.py)
    async getYahooFinanceData(ticker = 'AAPL', interval = '1d', range = '10y') {
        try {
            const res = await fetch(`/api/yahoo/${ticker}?interval=${interval}&range=${range}`);
            if (!res.ok) throw new Error("Yahoo Finance API error");
            const data = await res.json();
            
            // Parse Yahoo Finance standard response format
            const result = data.chart.result[0];
            const timestamps = result.timestamp;
            const quote = result.indicators.quote[0];
            
            const klines = [];
            for (let i = 0; i < timestamps.length; i++) {
                if (quote.close[i] !== null) {
                    const dt = new Date(timestamps[i] * 1000);
                    // Ensure valid date string for lightweight charts
                    const timeStr = dt.toISOString().split('T')[0];
                    klines.push({
                        time: timeStr,
                        open: quote.open[i],
                        high: quote.high[i],
                        low: quote.low[i],
                        close: quote.close[i],
                        volume: quote.volume[i]
                    });
                }
            }
            return klines;
        } catch (e) {
            console.error("Yahoo API Error", e);
            return [];
        }
    }
};
