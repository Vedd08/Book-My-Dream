import mongoose, { Schema } from 'mongoose';

const LoginAttemptSchema = new Schema({
  _id: { type: String, required: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } }
});

export default mongoose.model('LoginAttempt', LoginAttemptSchema);
