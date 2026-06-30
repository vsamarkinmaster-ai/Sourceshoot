// server.js — minimal backend for the SourceShoot Tavus demo.
//
// This is the ONLY place your Tavus API key should live.
// Never put TAVUS_API_KEY in the HTML/JS file the browser loads.
//
// Setup:
//   npm init -y
//   npm install express cors dotenv node-fetch@2
//   echo "TAVUS_API_KEY=your_real_key_here" > .env
//   node server.js
//
// Then point BACKEND_URL in sourceshoot-tavus-demo.html to wherever
// this server is deployed (e.g. https://your-app.onrender.com).

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
app.use(cors());
app.use(express.json());

const TAVUS_API_KEY = process.env.TAVUS_API_KEY;
const TAVUS_API_BASE = 'https://tavusapi.com/v2';

// Stock Tavus replica/persona IDs work out of the box for testing.
// Swap these for your own once you've created a custom replica/persona
// in the Tavus dashboard (Developer Portal → Replicas / Personas).
const REPLICA_ID = process.env.TAVUS_REPLICA_ID || 'r90bbd427f71'; // stock "Anna" replica
const PERSONA_ID = process.env.TAVUS_PERSONA_ID || 'pcb7a34da5fe'; // stock SDR persona

if (!TAVUS_API_KEY) {
  console.warn('⚠️  TAVUS_API_KEY is not set. Requests to Tavus will fail until you add it to .env');
}

// Create a new live conversation
app.post('/api/start-conversation', async (req, res) => {
  try {
    const response = await fetch(`${TAVUS_API_BASE}/conversations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': TAVUS_API_KEY,
      },
      body: JSON.stringify({
        replica_id: REPLICA_ID,
        persona_id: PERSONA_ID,
        conversation_name: 'SourceShoot site visitor',
        conversational_context:
          'You are the SourceShoot AI agent embedded on the SourceShoot marketing site. ' +
          'SourceShoot is a tool that, when a shift worker calls out sick, automatically texts every ' +
          'qualified worker who can cover the shift, collects their responses, and helps the manager ' +
          'confirm a replacement within minutes. Explain this product clearly and warmly to visitors, ' +
          'and offer to walk them through a real example callout (Maya R., a cashier, called out at 7:02 AM).',
        custom_greeting:
          "Hi! I'm the SourceShoot agent. Want me to walk you through a real callout we handled this morning?",
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Tavus API error:', response.status, errText);
      return res.status(response.status).json({ error: errText });
    }

    const data = await response.json();
    // data looks like: { conversation_id, conversation_url, status }
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to start conversation' });
  }
});

// End an active conversation
app.post('/api/end-conversation', async (req, res) => {
  const { conversation_id } = req.body;
  if (!conversation_id) {
    return res.status(400).json({ error: 'conversation_id is required' });
  }

  try {
    const response = await fetch(`${TAVUS_API_BASE}/conversations/${conversation_id}/end`, {
      method: 'POST',
      headers: { 'x-api-key': TAVUS_API_KEY },
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ error: errText });
    }

    res.json({ ended: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to end conversation' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`SourceShoot Tavus backend running on http://localhost:${PORT}`);
});
