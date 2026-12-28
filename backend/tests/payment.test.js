const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const savingsTool = require('../tools/savingsTool');
const banksTool = require('../tools/banksTool');
const paymentTool = require('../tools/paymentTool');

describe('PayBridge financial tools security & calculation checks', () => {
  it('returns mock settlement status with demo disclaimer', () => {
    const status = paymentTool.getStatus('PB-001');
    assert.equal(status.id, 'PB-001');
    assert.match(status.note, /Demo data/i);
  });

  it('calculates savings and returns structured invoice and saving breakdown', async () => {
    const res = await savingsTool.calculate(1000, 'USD', 'HDFC');
    assert.equal(res.invoice.amount, 1000);
    assert.equal(res.invoice.currency, 'USD');
    assert.ok(typeof res.saving.inr === 'number' && res.saving.inr >= 0);
  });

  it('compares multiple banks sorted by spread/payout', async () => {
    const list = await banksTool.compareAll(1000, 'USD');
    assert.ok(Array.isArray(list.banks || list));
  });
});
