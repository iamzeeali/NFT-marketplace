import mongoose from 'mongoose';

const AssetSchema = new mongoose.Schema({
    assetId: { type: Number, index: true },
    name: String,
    description: String,
    image: String,
    price: String, // price in MONEY (string to keep 18 decimals safely)
    listed: { type: Boolean, default: true },
    owner: String,
    uri: String
}, { timestamps: true });

export default mongoose.model('Asset', AssetSchema);
