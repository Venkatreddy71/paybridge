const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const savingsTool = require('../tools/savingsTool');
const banksTool = require('../tools/banksTool');
const paymentTool = require('../tools/paymentTool');
const paymentRoutes = require('../routes/payment');
const fxRoutes = require('../routes/fx');
const agentRoutes = require('../routes/agent');
const { runAgent } = require('../../agent/agent');

describe('PayBridge financial tools, validation & agent route checks', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = express();
    app.use(express.json());
    app.use('/api/fx', fxRoutes);
    app.use('/api/payment', paymentRoutes);
    app.use('/api/agent', agentRoutes);
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('returns mock settlement status with demo disclaimer', () => {
    const status = paymentTool.getStatus('PB-001');
    assert.equal(status.id, 'PB-001');
    assert.match(status.note, /Demo data/i);
  });

  it('calculates positive INR savings using bank spread vs PayBridge spread', async () => {
    const res = await savingsTool.calculate(1000, 'USD', 'HDFC');
    assert.equal(res.invoice.amount, 1000);
    assert.equal(res.invoice.currency, 'USD');
    assert.ok(res.bank.effective_rate < res.paybridge.effective_rate, 'bank effective_rate must be lower than PayBridge effective_rate');
    assert.ok(res.paybridge.inr_received > res.bank.inr_received, 'PayBridge payout must exceed bank payout');
    assert.ok(res.saving.inr > 0, 'HDFC savings must be strictly positive');
    assert.ok(parseFloat(res.saving.percentage) > 1.5);
  });

  it('compares multiple banks sorted by spread/payout', async () => {
    const list = await banksTool.compareAll(1000, 'USD');
    assert.ok(Array.isArray(list.banks));
    assert.ok(list.banks.length > 0);
    assert.ok(list.banks[0].saving_vs_paybridge.inr > 0);
  });

  it('preserves runAgent export and validates HTTP inputs on routes', async () => {
    assert.equal(typeof runAgent, 'function');

    const badCalc = await fetch(`${baseUrl}/api/payment/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: -10, currency: 'USD', bank: 'HDFC' }),
    });
    assert.equal(badCalc.status, 400);

    const okCalc = await fetch(`${baseUrl}/api/payment/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: 1000, currency: 'USD', bank: 'HDFC' }),
    });
    assert.equal(okCalc.status, 200);
    const calcData = await okCalc.json();
    assert.ok(calcData.data.saving.inr > 0);

    const badAgent = await fetch(`${baseUrl}/api/agent/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '   ' }),
    });
    assert.equal(badAgent.status, 400);

    const fxRes = await fetch(`${baseUrl}/api/fx/rate?from=USD&to=INR`);
    assert.equal(fxRes.status, 200);
    const fxJson = await fxRes.json();
    assert.ok(fxJson.success);
    assert.ok(fxJson.data.rate > 0);
  });

  it('boots cleanly without AI keys and returns graceful message from runAgent when unconfigured', async () => {
    const prevGroq = process.env.GROQ_API_KEY;
    const prevAnthropic = process.env.ANTHROPIC_API_KEY;
    delete process.env.GROQ_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    try {
      const reply = await runAgent([{ role: 'user', content: 'Hello' }]);
      assert.match(reply.message, /unavailable/i);
      assert.deepEqual(reply.toolResults, []);
    } finally {
      if (prevGroq !== undefined) process.env.GROQ_API_KEY = prevGroq;
      if (prevAnthropic !== undefined) process.env.ANTHROPIC_API_KEY = prevAnthropic;
    }
  });
});
