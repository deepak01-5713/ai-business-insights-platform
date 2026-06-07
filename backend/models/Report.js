import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema({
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
    report_summary: {
        type: String,
        required: true
    },
    generated_at: {
        type: Date,
        default: Date.now
    }
});

const Report = mongoose.model('Report', reportSchema);
export default Report;
