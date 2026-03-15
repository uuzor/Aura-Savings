import { Router, type IRouter, type Request, type Response } from 'express';
import pkg from 'pg';

const { Pool } = pkg;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const router: IRouter = Router();

router.get('/goals/:walletAddress', async (req: Request, res: Response) => {
  const { walletAddress } = req.params;
  try {
    const result = await pool.query(
      'SELECT * FROM goals WHERE wallet_address = $1 ORDER BY created_at DESC',
      [walletAddress.toLowerCase()]
    );
    res.json({ goals: result.rows });
  } catch (err) {
    console.error('GET goals error:', err);
    res.status(500).json({ error: 'Failed to fetch goals' });
  }
});

router.post('/goals', async (req: Request, res: Response) => {
  const {
    id, walletAddress, name, emoji, type, vaultId, vaultAddress,
    vaultSymbol, targetAmount, currentAmount, depositedShares, currency,
    lockDays, projectedApy, status, txHashes, startDate, endDate,
  } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO goals (
        id, wallet_address, name, emoji, type, vault_id, vault_address,
        vault_symbol, target_amount, current_amount, deposited_shares, currency,
        lock_days, projected_apy, status, tx_hashes, start_date, end_date
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name, emoji = EXCLUDED.emoji,
        current_amount = EXCLUDED.current_amount,
        deposited_shares = EXCLUDED.deposited_shares,
        status = EXCLUDED.status, tx_hashes = EXCLUDED.tx_hashes,
        updated_at = NOW()
      RETURNING *`,
      [
        id, walletAddress.toLowerCase(), name, emoji || '🎯', type,
        vaultId || '', vaultAddress || '', vaultSymbol || '',
        targetAmount || 0, currentAmount || 0, depositedShares || 0,
        currency || 'USDC', lockDays || 0, projectedApy || 0,
        status || 'active', txHashes || [], startDate, endDate,
      ]
    );
    res.json({ goal: result.rows[0] });
  } catch (err) {
    console.error('POST goals error:', err);
    res.status(500).json({ error: 'Failed to save goal' });
  }
});

router.patch('/goals/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const updates = req.body;
  const allowedFields: Record<string, string> = {
    name: 'name', emoji: 'emoji', currentAmount: 'current_amount',
    depositedShares: 'deposited_shares', status: 'status',
    txHashes: 'tx_hashes', endDate: 'end_date',
  };

  const setClauses: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  for (const [key, col] of Object.entries(allowedFields)) {
    if (updates[key] !== undefined) {
      setClauses.push(`${col} = $${idx}`);
      values.push(updates[key]);
      idx++;
    }
  }

  if (setClauses.length === 0) {
    res.status(400).json({ error: 'No valid fields to update' });
    return;
  }

  setClauses.push(`updated_at = NOW()`);
  values.push(id);

  try {
    const result = await pool.query(
      `UPDATE goals SET ${setClauses.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );
    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Goal not found' });
      return;
    }
    res.json({ goal: result.rows[0] });
  } catch (err) {
    console.error('PATCH goals error:', err);
    res.status(500).json({ error: 'Failed to update goal' });
  }
});

router.delete('/goals/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM goals WHERE id = $1', [id]);
    res.json({ success: true });
  } catch (err) {
    console.error('DELETE goals error:', err);
    res.status(500).json({ error: 'Failed to delete goal' });
  }
});

export default router;
