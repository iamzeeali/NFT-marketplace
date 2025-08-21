import mongoose from 'mongoose';

const OwnershipSchema = new mongoose.Schema({
    assetId: Number,
    from: String,
    to: String,
    txHash: String,
    timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

export default mongoose.model('Ownership', OwnershipSchema);
