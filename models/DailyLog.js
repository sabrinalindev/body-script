const mongoose = require("mongoose");

//daily log schema
// 
const SymptomSchema = new mongoose.Schema(
    {
        name: String,
        category: String,
        //maybe build intensity schema
    },
    { _id:false }
);

const DailyLogSchema = new mongoose.Schema({
    user:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    date:{ type: Date, required: true },
    phase:{ type: String, default: "None"},
    flow: {
        type: String,
        enum: [ "none", "spotting", "light", "medium", "heavy"],
        default:"none",
    },

    periodStart:{
        type: Boolean,
        default: false,
    },

    //symptoms schema 
    symptoms: [SymptomSchema],
    notes: { type: String, default: "No notes"},
   }, 
   //
   { timestamps: true }
);

module.exports = mongoose.model("DailyLog", DailyLogSchema);