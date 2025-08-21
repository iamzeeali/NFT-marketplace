import express from 'express';
import Ownership from '../models/Ownership.js';
import { getContract } from '../eth/contract.js';

const router = express.Router();

// Record ownership after a successful purchase (frontend sends txHash, from, to, assetId)
router.post('/', async (req, res) => {
    try {
        const { txHash, assetId, from, to } = req.body;
        // Optional light verification: check receipt exists
        const { provider } = getContract();
        const receipt = await provider.getTransactionReceipt(txHash);
        if (!receipt || receipt.status !== 1) {
            return res.status(400).json({ error: 'Transaction not confirmed' });
        }
        const doc = await Ownership.create({ txHash, assetId, from, to });
        res.json(doc);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

router.get('/:assetId', async (req, res) => {
    const { assetId } = req.params;
    const rows = await Ownership.find({ assetId: Number(assetId) }).sort({ createdAt: -1 });
    res.json(rows);
});

export default router;
