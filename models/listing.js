const mongoose = require("mongoose");

const Review = require("./review");

const listingSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
    },
    description: String,
    image: {

        url:String,
        filename : String,
      
    },
    price:{
       type: Number,
        required: true,
    } ,
    location: String,
    country: String,

    reviews: [
       {
         type: mongoose.Schema.Types.ObjectId,
         ref :"Review"   // model name

       }
    
    ],
    Owner : {

         type: mongoose.Schema.Types.ObjectId,
         ref :"User"   // model name

    },
    geometry: {
        type: {
            type: String,
            enum: ['Point'],
            default: 'Point'
        },
        coordinates: {
            type: [Number],
            default: [75.8577, 22.7196]
        }
    }
});



listingSchema.post("findOneAndDelete", async (listing) => {
    if (listing) {
        await Review.deleteMany({ _id: { $in: listing.reviews } });
    }
}); 
const Listing = mongoose.model("Listing", listingSchema);
module.exports = Listing;