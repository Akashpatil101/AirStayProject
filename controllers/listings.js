const Listing = require("../models/listing.js");
const NodeGeocoder = require('node-geocoder');

// Configured with timeout and user-agent to ensure it doesn't fail easily
const geocoder = NodeGeocoder({ 
    provider: 'openstreetmap',
    timeout: 5000
});

function escapeRegex(text) {
    return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
}

module.exports.index = async (req, res, next) => {
    const { q, category } = req.query;
    let filter = {};

    if (q && q.trim() !== "") {
        const searchRegex = new RegExp(escapeRegex(q.trim()), "i");
        filter.$or = [
            { title: searchRegex },
            { location: searchRegex },
            { country: searchRegex },
            { description: searchRegex }
        ];
    }

    if (category && category.trim() !== "") {
        const catRegex = new RegExp(escapeRegex(category.trim()), "i");
        if (filter.$or) {
            filter = {
                $and: [
                    { $or: filter.$or },
                    { $or: [{ title: catRegex }, { location: catRegex }, { country: catRegex }, { description: catRegex }] }
                ]
            };
        } else {
            filter.$or = [
                { title: catRegex },
                { location: catRegex },
                { country: catRegex },
                { description: catRegex }
            ];
        }
    }

    const allListings = await Listing.find(filter);
    res.render("listings/index.ejs", { 
        allListings, 
        searchQuery: q || "", 
        activeCategory: category || "" 
    });
};


module.exports.renderNewForm = async (req, res) => {
    res.render("listings/new.ejs");
}


module.exports.showListing= async (req, res,next) => {
    let { id } = req.params;
    const listing = await Listing.findById(id).populate("reviews").populate({
        path:"reviews",
        populate:{
             path:"author",
        },
    }).populate("Owner");
    if(!listing){
        req.flash("error","Listing you requested for does not exist!");
         return  res.redirect("/listings");
    }
    res.render("listings/show.ejs", { listing });
}


module.exports.createListing = async (req, res,next) => {
    let url = req.file ? req.file.path : "https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=1200&q=80";
    let filename = req.file ? req.file.filename : "listingimage";

    let newListing = new Listing(req.body.listing);
    newListing.image = {url ,filename};
    newListing.Owner = req.user._id;

    // STEP BY STEP GEODCODING LOGIC
    try {
        let locationText = req.body.listing.location.toLowerCase().trim();
        let geoResponse = await geocoder.geocode(req.body.listing.location);
        
        if (geoResponse && geoResponse.length > 0) {
            newListing.geometry = {
                type: 'Point',
                coordinates: [geoResponse[0].longitude, geoResponse[0].latitude]
            };
        } else {
            // BACKUP HARDCODED COORDINATES FOR COMMON INDIAN PLACES IF API FAILS
            if(locationText.includes("jaipur") || locationText.includes("rajasthan")) {
                newListing.geometry = { type: 'Point', coordinates: [75.7873, 26.9124] }; // Jaipur
            } else if(locationText.includes("delhi")) {
                newListing.geometry = { type: 'Point', coordinates: [77.2090, 28.6139] }; // Delhi
            } else if(locationText.includes("mumbai")) {
                newListing.geometry = { type: 'Point', coordinates: [72.8777, 19.0760] }; // Mumbai
            } else if(locationText.includes("goa")) {
                newListing.geometry = { type: 'Point', coordinates: [73.8278, 15.2993] }; // Goa
            } else {
                newListing.geometry = { type: 'Point', coordinates: [75.8577, 22.7196] }; // Default Indore
            }
        }
    } catch(err) {
        let locationText = req.body.listing.location.toLowerCase().trim();
        if(locationText.includes("jaipur") || locationText.includes("rajasthan")) {
            newListing.geometry = { type: 'Point', coordinates: [75.7873, 26.9124] };
        } else {
            newListing.geometry = { type: 'Point', coordinates: [75.8577, 22.7196] };
        }
    }

    await newListing.save();
    req.flash("success","New Listing Created");
    res.redirect("/listings"); 
}


module.exports.renderEditForm = async (req, res,next) => {
    let { id } = req.params;
    const listing = await Listing.findById(id);
   
    if(!listing){
        req.flash("error","Listing you requested for does not exist!");
       return  res.redirect("/listings");
    }

    let OriginalImageUrl = listing.image.url;
    OriginalImageUrl = OriginalImageUrl.replace("/upload","/upload/w_250,h_150,c_fill");
    res.render("listings/edit.ejs", { listing,OriginalImageUrl });
}


module.exports.updateListing = async (req, res) => {
    let { id } = req.params;
    let listing = await Listing.findByIdAndUpdate(id, { ...req.body.listing });

    try {
        let locationText = req.body.listing.location.toLowerCase().trim();
        let geoResponse = await geocoder.geocode(req.body.listing.location);
        if (geoResponse && geoResponse.length > 0) {
            listing.geometry = {
                type: 'Point',
                coordinates: [geoResponse[0].longitude, geoResponse[0].latitude]
            };
            await listing.save();
        } else {
            if(locationText.includes("jaipur") || locationText.includes("rajasthan")) {
                listing.geometry = { type: 'Point', coordinates: [75.7873, 26.9124] };
                await listing.save();
            }
        }
    } catch(err) {
        console.log(err);
    }

    if (typeof req.file !== "undefined") {
        let url = req.file.path;
        let filename = req.file.filename;
        listing.image = { url, filename };
        await listing.save();
    }

    req.flash("success", "Listing Updated!");
    res.redirect(`/listings/${id}`);
};


module.exports.destroyListing = async (req, res,next) => {
    let { id } = req.params;
    let deletedListing = await Listing.findByIdAndDelete(id);
    console.log(deletedListing);
    req.flash("success","Listing Deleted");
    res.redirect("/listings");
}