/**
 * Netlify Function: /api/xumm/payload
 * POST /api/xumm/payload - Create XUMM signing payload
 */

const XUMM_API_URL = 'https://xumm.app/api/v1/platform/payload';

exports.handler = async (event, context) => {
  // Only POST allowed
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }
  
  try {
    const { tx, memo } = JSON.parse(event.body);
    
    if (!tx) {
      return {
        statusCode: 400,
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ error: 'Missing tx in body' })
      };
    }
    
    // Get XUMM credentials from environment
    const XUMM_API_KEY = process.env.XUMM_API_KEY;
    const XUMM_API_SECRET = process.env.XUMM_API_SECRET;
    
    if (!XUMM_API_KEY) {
      return {
        statusCode: 500,
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ error: 'XUMM credentials not configured' })
      };
    }
    
    // Build payload
    const payload = {
      txjson: tx,
      return_url: {
        app: true,
        web: true
      }
    };
    
    if (memo) {
      payload.custom_meta = {
        instruction: memo
      };
    }
    
    // Call XUMM API
    const response = await fetch(XUMM_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': XUMM_API_KEY,
        ...(XUMM_API_SECRET && { 'x-api-secret': XUMM_API_SECRET })
      },
      body: JSON.stringify(payload)
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      console.error('XUMM API error:', data);
      return {
        statusCode: response.status,
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ error: data.error || 'XUMM API error' })
      };
    }
    
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify(data)
    };
  } catch (error) {
    console.error('Error in /api/xumm/payload:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({ error: error.message })
    };
  }
};
