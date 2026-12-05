// Vercel Serverless Function: Fetches REAL NSE, BankNifty, Nifty, Sensex & Global candles from Yahoo Finance (No PAN / No Broker Account required!)
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');

  const { symbol = '^NSEBANK', tf = '1D' } = req.query;

  const intervalMap = {
    '1m': { interval: '1m', range: '5d' },
    '5m': { interval: '5m', range: '1mo' },
    '15m': { interval: '15m', range: '1mo' },
    '1h': { interval: '60m', range: '3mo' },
    '4h': { interval: '60m', range: '6mo' },
    '1D': { interval: '1d', range: '1y' },
    '1W': { interval: '1wk', range: '5y' }
  };

  const cfg = intervalMap[tf] || intervalMap['1D'];
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=${cfg.interval}&range=${cfg.range}`;

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    if (!response.ok) {
      return res.status(response.status).json({ error: 'Upstream market feed error' });
    }
    const json = await response.json();
    const result = json?.chart?.result?.[0];
    if (!result || !result.timestamp) {
      return res.status(404).json({ error: 'No candle data returned for symbol' });
    }

    const timestamps = result.timestamp;
    const quote = result.indicators.quote[0];
    const candles = [];

    for (let i = 0; i < timestamps.length; i++) {
      const o = quote.open[i];
      const h = quote.high[i];
      const l = quote.low[i];
      const c = quote.close[i];
      const v = quote.volume[i] || 0;
      if (o != null && h != null && l != null && c != null) {
        candles.push({
          time: timestamps[i] * 1000,
          open: Number(o.toFixed(2)),
          high: Number(h.toFixed(2)),
          low: Number(l.toFixed(2)),
          close: Number(c.toFixed(2)),
          volume: v
        });
      }
    }

    return res.status(200).json({ symbol, tf, count: candles.length, candles });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch market data', detail: err.message });
  }
}
