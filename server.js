const express = require("express");
const app = express();
const mongoose = require("mongoose");
const passport = require("passport");
const session = require("express-session");
const MongoStore = require("connect-mongo")(session);
const methodOverride = require("method-override");
const flash = require("express-flash");
const logger = require("morgan");
const connectDB = require("./config/database");
const mainRoutes = require("./routes/main");
const calendarRoutes = require("./routes/calendar");
const dailyLogRoutes = require("./routes/dailyLog");
const ouraRoutes = require("./routes/oura");
const ouraController = require("./controllers/oura");
const { ensureAuth } = require("./middleware/auth");

//Use .env file in config folder
require("dotenv").config({ path: "./config/.env" });

// Passport config
require("./config/passport")(passport);

//Connect To Database
connectDB();

//Using EJS for views
app.set("view engine", "ejs");

//Static Folder
app.use(express.static("public"));

//Body Parsing
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

//Logging
app.use(logger("dev"));

//Use forms for put / delete
app.use(methodOverride("_method"));

// Setup Sessions - stored in MongoDB
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: new MongoStore({ mongooseConnection: mongoose.connection }),
  })
);

// Passport middleware
app.use(passport.initialize());
app.use(passport.session());

//Use flash messages for errors, info, ect...
app.use(flash());

// //Setup Routes For Which The Server Is Listening
// // Debug Routes
// console.log("mainRoutes:", typeof mainRoutes);
// console.log("calendarRoutes:", typeof calendarRoutes);
// console.log("dailyLogRoutes:", typeof dailyLogRoutes);
// console.log("ouraRoutes:", typeof ouraRoutes);

// Setup Routes
app.use("/", mainRoutes);
app.use("/calendar", calendarRoutes);
app.use("/dailyLog", dailyLogRoutes);
app.use("/oura", ouraRoutes);

app.get(
  "/auth/oura/callback",
  ensureAuth,
  ouraController.callbackOura
);

//Server Running
app.listen(process.env.PORT, () => {
  console.log("Server is running, you better catch it!");
});
