# Body Script

Body Script is a full-stack menstrual health tracking application that helps users understand their menstrual cycles, track daily symptoms, and explore patterns between their menstrual health and wearable data.

The application combines manual health logging with Oura Ring integration, allowing users to view their cycle history, estimated menstrual phases, and physiological data in one place.

## Live Demo

![calendar](./public/imgs/calendarPage.png)
![oura](./public/imgs/OuraRingPage.png)
[https://body-script-1.onrender.com](https://body-script-1.onrender.com)

### Test Account
- Username:Testing
- Email address: testing@test.com
- Password: testtest

## Features

### User Authentication
- User registration, login, and logout.
- Password hashing with bcrypt.
- Session-based authentication using Passport.js.
- User-specific health records and protected routes.

### Daily Health Logging
- Create, read, update, and delete daily health records.
- Track menstrual flow and period start dates.
- Record physical symptoms, mood, and digestive symptoms.
- Add personal notes to daily records.

### Interactive Calendar
- Calendar-based visualization using FullCalendar.js.
- Color-coded menstrual cycle phases.
- View historical health records.
- Select a calendar date to create or update a daily log.

### Menstrual Cycle Prediction
- Personalized predictions based on user-defined cycle length, period duration, and reference dates.
- Estimates menstrual, follicular, ovulation, and luteal phases.
- Prioritizes actual period start dates over predicted dates.
- Recalculates future cycle predictions when new period start dates are recorded.
- Stores cycle settings locally in the user's browser.

### Oura Ring Integration
- Connect an Oura account through OAuth 2.0.
- Retrieve readiness and temperature deviation data through the Oura API v2.
- Visualize physiological trends using Chart.js.
- View wearable data alongside manually recorded health information.
- Disconnect an Oura account from the application.

## Tech Stack

| Category | Technologies |
|---|---|
| Frontend | HTML5, CSS3, JavaScript, EJS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | Passport.js, bcrypt, express-session |
| External API | Oura API v2, OAuth 2.0 |
| Calendar | FullCalendar.js |
| Data Visualization | Chart.js |
| Date Management | Day.js |
| Client-side Storage | localStorage |
| Deployment | Render |
| Version Control | Git, GitHub |

## Application Architecture

Body Script follows the Model-View-Controller (MVC) architectural pattern to separate application logic, data management, and presentation.

- **Models:** Define user accounts and daily health records using Mongoose schemas.
- **Views:** Render dynamic pages using EJS templates.
- **Controllers:** Handle authentication, CRUD operations, calendar data, and external API requests.
- **Routes:** Define application endpoints and connect incoming requests to controllers.
- **Middleware:** Protect authenticated routes and manage access to user-specific information.

The application uses a hybrid data management approach:

- MongoDB stores user accounts, daily health records, and Oura authorization credentials.
- Browser localStorage stores personalized cycle settings.
- Menstrual cycle predictions are calculated on the client side.
- Oura health data is retrieved through server-side API requests.

## Project Structure

```text
body-script/
├── config/
│   ├── database.js
│   └── passport.js
├── controllers/
│   ├── auth.js
│   ├── calendar.js
│   ├── dailyLog.js
│   ├── home.js
│   └── oura.js
├── middleware/
│   └── auth.js
├── models/
│   ├── DailyLog.js
│   └── User.js
├── public/
│   ├── css/
│   │   └── style.css
│   ├── imgs/
│   └── js/
│       └── cycle.js
├── routes/
│   ├── calendar.js
│   ├── dailyLog.js
│   ├── main.js
│   └── oura.js
├── views/
│   ├── partials/
│   │   ├── cycle.ejs
│   │   ├── footer.ejs
│   │   ├── header.ejs
│   │   ├── ourachart.ejs
│   │   └── ouradata.ejs
│   ├── calendar.ejs
│   ├── dailyLog.ejs
│   ├── index.ejs
│   ├── login.ejs
│   ├── oura.ejs
│   ├── profile.ejs
│   └── signup.ejs
├── .gitignore
├── package.json
├── package-lock.json
├── server.js
└── README.md
```

## Menstrual Cycle Prediction Logic

The cycle prediction algorithm uses three user-defined parameters:

- Last period start date
- Average cycle length
- Average period duration

The algorithm generates estimated cycle phases and displays them as background events on the calendar.

When a user records an actual period start date, that date takes priority over previously predicted dates. Subsequent predictions are recalculated using the updated reference point.

This approach allows the calendar to adapt to variations between estimated and actual menstrual cycles without requiring users to manually reset their cycle settings every month.

## Oura OAuth 2.0 Workflow

1. An authenticated user initiates an Oura connection.
2. The server generates an OAuth state value and associates the authorization request with the current user session.
3. The user is redirected to Oura for authorization.
4. Oura redirects the user back to the application's callback endpoint.
5. The server validates the OAuth state and user identity.
6. The authorization code is exchanged for access and refresh tokens.
7. The server retrieves the Oura account identifier and checks for duplicate account bindings.
8. Authorization credentials are stored in MongoDB.
9. The application retrieves and visualizes Oura health data.

## Application Routes

| Method | Route | Description |
|---|---|---|
| GET | `/` | Home page |
| GET | `/login` | Login page |
| POST | `/login` | Authenticate user |
| GET | `/signup` | Registration page |
| POST | `/signup` | Create user account |
| GET | `/logout` | Log out |
| GET | `/profile` | User profile and cycle settings |
| GET | `/calendar` | Interactive menstrual calendar |
| GET | `/dailyLog` | View or create a daily log |
| POST | `/dailyLog` | Create a daily health record |
| PUT | `/dailyLog/:id` | Update a daily health record |
| DELETE | `/dailyLog/:id` | Delete a daily health record |
| GET | `/oura` | Oura health dashboard |
| GET | `/oura/connect` | Initiate Oura authorization |
| GET | `/auth/oura/callback` | Handle OAuth callback |
| POST | `/oura/disconnect` | Disconnect Oura account |

## Getting Started

### Prerequisites

- Node.js 22 or later
- npm
- MongoDB Atlas account
- Oura Developer account for wearable integration

### Installation

Clone the repository:

```bash
git clone https://github.com/sabrinalindev/body-script.git
cd body-script
```

Install dependencies:

```bash
npm install
```

### Environment Variables

Create a `.env` file inside the `config` directory:

```env
PORT=3000
DB_STRING=your_mongodb_connection_string
SESSION_SECRET=your_session_secret
OURA_CLIENT_ID=your_oura_client_id
OURA_CLIENT_SECRET=your_oura_client_secret
OURA_REDIRECT_URI=http://localhost:3000/auth/oura/callback
```

Register the callback URL in your Oura Developer application settings.

Never commit environment variables or credentials to version control.

### Run the Application

```bash
npm start
```

Open:

```text
http://localhost:3000
```

## Privacy and Data Management

Body Script is designed with user-specific health tracking in mind.

The application separates manually recorded health information, locally stored cycle preferences, and externally retrieved wearable data.

Oura integration is optional, and users can track their menstrual cycles without connecting a wearable device.

Additional security hardening, account isolation testing, and privacy controls are ongoing areas of development.

## Future Improvements

- Automatic Oura access token refresh.
- Additional wearable metrics, including sleep and activity.
- Hormone tracking.
- Comparative visualization of menstrual symptoms and physiological trends.
- Improved responsive design and accessibility.
- Automated unit and integration testing.
- Enhanced security and privacy controls.
- More comprehensive health data insights.

## Project Status

Body Script is currently an MVP under active development and is deployed on Render.

The application is intended for personal health tracking and educational purposes. Menstrual cycle predictions are estimates and should not be used as a substitute for medical advice or contraception.

## Acknowledgements

- 100Devs — binary-upload-boom starter template
- Oura API
- FullCalendar.js
- Chart.js
- Day.js

## Author

Developed by Sabrina Lin.

[GitHub](https://github.com/sabrinalindev)



