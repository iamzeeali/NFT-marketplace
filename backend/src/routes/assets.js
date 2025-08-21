import express from 'express';
import Asset from '../models/Asset.js';

const router = express.Router();

// Save asset metadata right after listAsset() tx is sent by frontend
router.post('/', async (req, res) => {
    try {
        const { assetId, name, description, image, price, owner, uri } = req.body;
        const doc = await Asset.findOneAndUpdate(
            { assetId },
            { assetId, name, description, image, price, owner, listed: true, uri },
            { upsert: true, new: true }
        );
        res.json(doc);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Browse
router.get('/', async (_req, res) => {
    const items = await Asset.find().sort({ createdAt: -1 });
    res.json(items);
});

// Update listing state after purchase
router.post('/:assetId/sold', async (req, res) => {
    try {
        const { assetId } = req.params;
        const { newOwner } = req.body;
        const item = await Asset.findOneAndUpdate(
            { assetId: Number(assetId) },
            { listed: false, owner: newOwner },
            { new: true }
        );
        res.json(item);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

export default router;
