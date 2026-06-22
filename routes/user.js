const express = require("express");
const router = express.Router();

const User = require("../models/user.js");
const wrapAsync = require("../util/wrapAsync");

const {saveRedirectUrl} = require("../middleware.js");

const passport = require("passport");

const userController = require("../controllers/user.js");

// 1. Signup Route (GET aur POST ek saath)
router.route("/signup")
    .get(userController.renderSignupForm)
    .post(wrapAsync(userController.signup));

// 2. Login Route (GET aur POST ek saath)
router.route("/login")
    .get(userController.renderLoginForm)
    .post(
        saveRedirectUrl,
        passport.authenticate("local", {
            failureRedirect: "/login",
            failureFlash: true,
        }),
        userController.login
    );

// 3. Logout Route
router.get("/logout", userController.logout);

module.exports = router;