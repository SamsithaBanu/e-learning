import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema(
    {
        question: { type: mongoose.Schema.Types.ObjectId, required: true },
        selectedOption: { type: mongoose.Schema.Types.ObjectId, required: true },
    },
    { _id: false }
);

const attemptSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        test: { type: mongoose.Schema.Types.ObjectId, ref: 'Test', required: true },
        startedAt: { type: Date, default: Date.now },
        submittedAt: { type: Date, default: null },
        status: {
            type: String,
            enum: ['in_progress', 'submitted', 'expired'],
            default: 'in_progress',
        },
        score: { type: Number, default: 0 },
        total: { type: Number, default: 0 },
        answers: { type: [answerSchema], default: [] },
    },
    { timestamps: true }
);

attemptSchema.index({ user: 1, test: 1 }, { unique: true });

export default mongoose.model('Attempt', attemptSchema);