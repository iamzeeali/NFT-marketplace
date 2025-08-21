import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
    address: { type: String, unique: true, index: true },
    createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('User', UserSchema);
