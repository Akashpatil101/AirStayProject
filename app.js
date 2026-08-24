// if (process.env.NODE_ENV != "production") {
    require("dotenv").config();
// }

const express = require("express");
const app = express();
const mongoose = require("mongoose");
const methodOverride = require("method-override");
const Listing = require("./models/listing.js");
const wrapAsync = require("./util/wrapAsync.js");
const ExpressError = require("./util/ExpressError.js");
const { listingSchema, reviewSchema } = require("./schema.js");
const Review = require("./models/review.js");
const ejsmate = require("ejs-mate");
const path = require("path");

app.engine("ejs", ejsmate);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

const listingsRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");

try {
    const dns = require("node:dns");
    dns.setServers(["8.8.8.8", "8.8.4.4"]);
} catch (dnsErr) {
    console.log("DNS setServers warning:", dnsErr.message);
}

const MONGO_URL = process.env.MONGO_URI || "mongodb+srv://akashpatilrvd10_db_user:Akashmangodb10@cluster0.6ecfuzi.mongodb.net/wanderlust?retryWrites=true&w=majority";

const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user.js");

const session = require("express-session"); 
const connectMongo = require("connect-mongo");
const MongoStore = connectMongo.MongoStore || connectMongo.default || connectMongo;
const flash = require("connect-flash");

app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));

// 1. MongoStore configuration
const store = MongoStore.create({
    mongoUrl: MONGO_URL,
    touchAfter: 24 * 3600,
});

store.on("error", (err) => {
    console.log("ERROR in MONGO SESSION STORE", err);
});

// 2. Session Options
const sessionOptions = {
    store,
    secret: process.env.SECRET,
    resave: false, 
    saveUninitialized: true, 
    cookie: {
        expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        httpOnly: true 
    }
};

app.use(session(sessionOptions));   
app.use(flash());

// 3. PASSPORT CONFIGURATION (Yeh hamesha session ke baad aur locals se pehle aana chahiye)
app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// 4. RES.LOCALS MIDDLEWARE (Ab yahan req.user bilkul sahi se milega)
app.use((req, res, next) => {
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");
    res.locals.currUser = req.user || null; // Agar user login nahi hai, toh null rahega (error nahi aayega)
    next();
});

// 5. ROUTES
app.get("/", (req, res) => {
    res.redirect("/listings");
});
app.use("/listings", listingsRouter);   
app.use("/listings/:id/reviews", reviewRouter);   
app.use("/", userRouter);

// 6. DATABASE CONNECTION
main()
  .then(() => {
    console.log("Connected to DB:", mongoose.connection.name);
    console.log("DB Host:", mongoose.connection.host);
  })
  .catch((err) => console.log(err));

async function main() {
    await mongoose.connect(MONGO_URL);
}

const port = process.env.PORT || 8080;
app.listen(port, () => {
    console.log("server is listening to port 8080");
});

app.use((req, res, next) => {
    next(new ExpressError(404, "Page Not Found!"));
});

app.use((err, req, res, next) => {
    console.error("EXPRESS SERVER ERROR:", err);
    let { statusCode = 500, message } = err;
    if (!message || message === "Something went wrong") {
        message = err.message || err.toString() || "Something went wrong";
    }
    res.status(statusCode).render("error.ejs", { message });
});