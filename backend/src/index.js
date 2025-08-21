import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { PORT, MONGO_URI } from './config.js';

import adminRoutes from './routes/admin.js';
import assetRoutes from './routes/assets.js';
import ownershipRoutes from './routes/ownership.js';
// import airdropRouter from './routes/airdrop.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use('/api/admin', adminRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/ownership', ownershipRoutes);
// app.use('/api/airdrop', airdropRouter);

mongoose.connect(MONGO_URI).then(() => {
    console.log('Mongo connected');
    app.listen(PORT, () => console.log(`API on http://localhost:${PORT}`));
}).catch(err => {
    console.error('Mongo error', err);
    process.exit(1);
});
