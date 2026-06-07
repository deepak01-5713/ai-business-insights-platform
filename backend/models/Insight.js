import mongoose from 'mongoose';

const insightSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User'
    },
    dataset_id: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'Dataset'
    },
    insight_text: {
        type: String,
        required: true
    },
    insight_type: {
        type: String,
        enum: ['trend', 'prediction', 'anomaly'],
        required: true
    },
    created_at: {
        type: Date,
        default: Date.now
    }
});

const Insight = mongoose.model('Insight', insightSchema);
export default Insight;
