const Review = require("../models/review.js");
const Listing = require("../models/listing.js");

module.exports.createReview = async (req, res,next) => {
    let listing = await Listing.findById(req.params.id);
    let newReview = new Review(req.body.review);

    newReview.author = req.user._id;

    listing.reviews.push(newReview);

    await newReview.save();
    await listing.save();

    req.flash("success","New Reveiw added");
    res.redirect(`/listings/${listing.id}`);
};

module.exports.destroyReview = async (req, res) => {
        let { id, reviewId } = req.params;

     await Listing.findByIdAndUpdate(id, { $pull: { reviews: reviewId } });  // reviews array me se reviewId delete ke liye
     await Review.findByIdAndDelete(reviewId);

     req.flash("success","Reveiw delete");
        res.redirect(`/listings/${id}`);
    };