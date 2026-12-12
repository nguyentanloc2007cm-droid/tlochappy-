import { getStore } from '@netlify/blobs';
import crypto from 'node:crypto';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8'
};

export default async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const store = getStore('love-express-cards');
  const url = new URL(req.url);

  if (req.method === 'GET') {
    const id = (url.searchParams.get('id') || '').trim();
    if (!id || !/^[a-zA-Z0-9_-]{4,32}$/.test(id)) {
      return new Response(JSON.stringify({ error: 'Invalid card id' }), {
        status: 400,
        headers: corsHeaders
      });
    }
    const raw = await store.get(id, { type: 'text' });
    if (!raw) {
      return new Response(JSON.stringify({ error: 'Card not found' }), {
        status: 404,
        headers: corsHeaders
      });
    }
    return new Response(raw, { status: 200, headers: corsHeaders });
  }

  if (req.method === 'POST') {
    try {
      const bodyText = await req.text();
      if (!bodyText || bodyText.length > 5_500_000) {
        return new Response(JSON.stringify({ error: 'Payload too large (max ~5MB)' }), {
          status: 413,
          headers: corsHeaders
        });
      }
      const parsed = JSON.parse(bodyText);
      if (!parsed || !parsed.recipient) {
        return new Response(JSON.stringify({ error: 'Missing recipient' }), {
          status: 400,
          headers: corsHeaders
        });
      }
      const id = crypto.randomBytes(5).toString('hex');
      await store.set(id, JSON.stringify(parsed));
      return new Response(JSON.stringify({ id }), {
        status: 200,
        headers: corsHeaders
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message || 'Server error' }), {
        status: 500,
        headers: corsHeaders
      });
    }
  }

  return new Response(JSON.stringify({ error: 'Method not allowed' }), {
    status: 405,
    headers: corsHeaders
  });
};
