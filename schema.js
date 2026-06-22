const Joi = require("joi");

// 1. Listing Schema 
module.exports.listingSchema = Joi.object({
    listing: Joi.object({         // listing[] ye wala ager name change karenge to har jagah hofa ejs file me
        title: Joi.string().required(),
        description: Joi.string().allow("", null),
        image: Joi.string().allow("", null),
        price: Joi.number().required().min(0),
        location: Joi.string().allow("", null),
        country: Joi.string().allow("", null)
    }).required() // Pure listing object ko required kar diya
});

// 2. Review Schema 
module.exports.reviewSchema = Joi.object({
    review: Joi.object({      // review[] ye wala h ye wala ager name change karenge to har jagah hofa ejs file me
        rating: Joi.number().required().min(1).max(5),
        comment: Joi.string().required(),
    }).required(),
});