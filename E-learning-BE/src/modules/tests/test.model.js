import mongoose from 'mongoose';

const optionSchema = new mongoose.Schema({
    optionText: { type: String, required: true, trim: true, maxlength: 500 },
    isCorrect: { type: Boolean, default: false },
});

const questionSchema = new mongoose.Schema({
    questionText: { type: String, required: true, trim: true, maxlength: 1000 },
    options: {
        type: [optionSchema],
        validate: [
            {
                validator: (opts) => opts.length >= 2 && opts.length <= 6,
                message: 'A question needs between 2 and 6 options',
            },
            {
                validator: (opts) => opts.filter((o) => o.isCorrect).length === 1,
                message: 'Exactly one option must be marked correct',
            },
        ],
    },
});

const testSchema = new mongoose.Schema(
    {
        course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
        title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 150 },
        durationMinutes: { type: Number, required: true, min: 1, max: 300 },
        isActive: { type: Boolean, default: false },
        questions: { type: [questionSchema], default: [] },
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    },
    { timestamps: true }
);

testSchema.index({ course: 1 });

export default mongoose.model('Test', testSchema);