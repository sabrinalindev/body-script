//const https = require("https");
// const querystring = require("querystring");
const crypto = require("crypto");
// const Oura = require("../models/Oura");
const User = require("../models/User");

function startOfToday(){
    const date = new Date();
    date.setHours(0,0,0,0);
    return date;
}
//match up with oura data date format YYYY-MM-DD
function formatDay(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

console.log(formatDay(startOfToday()));

//get 30 days of data 
function getDateRange(days = 30) {
    const endDate = startOfToday();
    const startDate = new Date(endDate);

    startDate.setDate(startDate.getDate() - (days - 1));

    return {
        start: formatDay(startDate),
        end: formatDay(endDate)
    };
}

console.log(getDateRange(30));

async function fetchOuraData(endpoint, accessToken, startDate, endDate) {

    const params = new URLSearchParams({
        start_date: startDate,
        end_date: endDate
    });

    //using endpoint as parameter so dont need to rewrite fetch function
    const url = `https://api.ouraring.com/v2/usercollection/${endpoint}?${params.toString()}`;

    const response = await fetch(url, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${accessToken}`
        },
        signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) {
        throw new Error(`Oura API error: ${response.status}`);
    }

    return await response.json();
}

async function getOuraAccountId(accessToken) {
    const response = await fetch(
        "https://api.ouraring.com/v2/usercollection/personal_info",
        {
            method: "GET",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "User-Agent": "BodyScript/1.0"
            },
            signal: AbortSignal.timeout(10000)
        }
    );

    if (!response.ok) {
        throw new Error(
            `Oura account lookup failed: ${response.status}`
        );
    }

    const data = await response.json();

    if (typeof data.id !== "string" || !data.id.trim()) {
        throw new Error("Oura account ID is missing");
    }

    return data.id;
}

module.exports = {
    fetchOuraData,
    //get oura function
    getOura: async (req, res) => {
        try {
            const user = await User.findById(req.user.id)
                .select("+ouraauthAccess +ouraauthRefresh");
    
            const connected = Boolean(user.ouraauthAccess);
            
            //server side temporary debugging
            console.log("Current User ID:", req.user.id);
            console.log("Current Username:", req.user.userName);
            console.log("Database User ID:", user._id.toString());
            console.log("Has Access Token:", Boolean(user.ouraauthAccess));
            console.log("Has Refresh Token:", Boolean(user.ouraauthRefresh));
            console.log("Has Oura Account ID:", Boolean(user.ouraAccountId));
            console.log("Oura Connected:", connected);
            

            
            res.set("Cache-Control", "no-store");
    
            if (!connected) {
                return res.render("oura.ejs", {
                    user: req.user,
                    connected: false,
                    readiness: [],
                    sleep: [],
                    activity: [],
                    errors: {}

            });
        }
    
            const { start, end } = getDateRange(30);

            const [readinessResult, sleepResult, activityResult] =
                //Promise.allSettled wait for all the requests 
                await Promise.allSettled([
                    fetchOuraData(
                        "daily_readiness",
                        user.ouraauthAccess,
                        start,
                        end
                    ),
                    fetchOuraData(
                        "daily_sleep",
                        user.ouraauthAccess,
                        start,
                        end
                    ),
                    fetchOuraData(
                        "daily_activity",
                        user.ouraauthAccess,
                        start,
                        end
                    )
                ]); 
    
            const readiness = readinessResult.status === "fulfilled"
                ? readinessResult.value.data || []
                : [];

            const sleep = sleepResult.status === "fulfilled"
                ? sleepResult.value.data || []
                : [];

            const activity = activityResult.status === "fulfilled"
                ? activityResult.value.data || []
                : [];
    
            // Temporary testing
            console.log("Readiness records:", readiness.length);
            
            const errors = {
                readiness: readinessResult.status === "rejected"
                ? "Unable to load readiness data"
                : null,

                sleep: sleepResult.status === "rejected"
                ? "Unable to load sleep data"
                : null,

                activity: activityResult.status === "rejected"
                ? "Unable to load activity data"
                : null
            };
            res.render("oura.ejs", {
                user: req.user,
                connected: true,
                readiness: readiness,
                sleep: sleep,
                activity: activity,
                errors: errors
            });
    
        } catch (err) {
            console.error("Oura request failed:", err.message);
            res.status(500).send("Unable to load Oura data");
        }
    },

    //connect oura function
    connectOura: (req, res) => {
        try {
            const state = crypto.randomBytes(32).toString("hex");
    
            req.session.ouraState = state;
            req.session.ouraUserId = req.user.id;
            

            const params = new URLSearchParams({
                response_type: "code",
                client_id: process.env.OURA_CLIENT_ID,
                redirect_uri: process.env.OURA_REDIRECT_URI,
                scope: "daily",
                state: state
            });
    
            const authUrl =
                `https://cloud.ouraring.com/oauth/authorize?${params.toString()}`;
    
            req.session.save((err) => {
                if (err) {
                    return res.status(500).send("Unable to start Oura authorization");
                }
    
                res.redirect(authUrl);
            });
    
        } catch (err) {
            res.status(500).send("Unable to connect Oura Ring");
        }
    },

    //callback oura function
    callbackOura: async (req, res) => {
        try {
            const { code, state, error } = req.query;
    
            const savedState = req.session.ouraState;

            const savedUserId = req.session.ouraUserId;

            delete req.session.ouraState;
            delete req.session.ouraUserId;
    
            // Validate OAuth state
            if (!state || state !== savedState) {
                return res.status(400).send("Invalid OAuth state");
            }
            
            if (!savedUserId || savedUserId !== req.user.id) {
                return res.status(400).send("Invalid OAuth user");
            }

            if (error || !code) {
                return res.status(400).send("Oura authorization failed");
            }
    
            // Exchange authorization code for tokens
            const response = await fetch(
                "https://api.ouraring.com/oauth/token",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/x-www-form-urlencoded"
                    },
                    body: new URLSearchParams({
                        grant_type: "authorization_code",
                        code: code,
                        client_id: process.env.OURA_CLIENT_ID,
                        client_secret: process.env.OURA_CLIENT_SECRET,
                        redirect_uri: process.env.OURA_REDIRECT_URI
                    }),
                    signal: AbortSignal.timeout(10000)
                }
            );
    
            if (!response.ok) {
                return res.status(502).send("Oura token exchange failed");
            }
    
            const tokens = await response.json();
            const ouraAccountId = await getOuraAccountId(
                tokens.access_token
            ); 

            const existingUser = await User.findOne({
                ouraAccountId: ouraAccountId,
                _id: { $ne: req.user.id }
            });

            if (existingUser) {
                return res.status(409).send(
                "This Oura account is already linked to another Body Script account."
              );
            }
    
            // Save tokens to MongoDB
            await User.findByIdAndUpdate(req.user.id, {

                ouraAccountId: ouraAccountId,
                ouraauthAccess: tokens.access_token,
                ouraauthRefresh: tokens.refresh_token,
                //convert to millise to see if expires before getting oura data 
                ouraauthExpires: new Date(
                    Date.now() + tokens.expires_in * 1000
                )
            });
    
            res.redirect("/oura");
    
        } catch (err) {
            if (err.code === 11000) {
                return res.status(409).send(
                     "This Oura account is already linked to another Body Script account."
                );
            }        
            console.error("Oura callback failed:", err.name, err.message);
            res.status(500).send("Oura callback failed");
        }
    },

    disconnectOura: async (req, res) => {
        try {

           console.log("Disconnect requested by:", req.user.userName);

           await User.findByIdAndUpdate(req.user.id, {
                $unset: {
                    ouraAccountId: "",
                    ouraauthAccess: "",
                    ouraauthRefresh: "",
                    ouraauthExpires: ""
                }
            });

            // Verify database update
            const updatedUser = await User.findById(req.user.id)
                  .select("+ouraauthAccess +ouraauthRefresh");

            console.log("Username:", updatedUser.userName);
            console.log("Has Access Token:", Boolean(updatedUser.ouraauthAccess));
            console.log("Has Refresh Token:", Boolean(updatedUser.ouraauthRefresh));
            console.log("After disconnect:");

        res.redirect("/oura");

         } catch (err) {
                console.error("Oura disconnect failed:", err.message);
                res.status(500).send("Unable to disconnect Oura");
        }
    },
    
};