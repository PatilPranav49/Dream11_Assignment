# MatchMitra – AI-Powered Cricket Companion

MatchMitra is an AI-powered cricket companion built to make following cricket matches more informative and engaging. It combines match information with AI-powered analysis, a cricket chatbot, and interactive quizzes.

## Features

- **Live Match Centre:** View available cricket matches with team details, scores, match status, venue, and date.
- **Match Scorecard:** View detailed scorecard information when it is available from the cricket data provider.
- **AI Match Analysis:** Get an explanation of the current match situation based on the available match data.
- **AI Cricket Chatbot:** Ask cricket-related questions and get AI-generated responses.
- **Match Quiz:** Participate in quizzes based on cricket matches and test your cricket knowledge.
- **Leaderboard:** Compare quiz performance through the leaderboard.

## Technology Stack

**Backend**
- Java
- Spring Boot
- Spring Data JPA
- REST APIs
- Maven

**Frontend**
- React
- JavaScript
- CSS

**AI Integration**
- Google Gemini API for AI-powered chatbot and match analysis.
- ChatGPT for coding assistance and problem-solving.
- Emergent for frontend UI improvements.

**External Data**
- CricAPI for cricket match information and scorecard data.

## Project Structure

```text
MatchMitra/
├── backend/
│   └── src/
│       └── main/
│           ├── java/
│           └── resources/
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
├── .gitignore
└── README.md
```

## Application Flow

1. The frontend requests available match information from the Spring Boot backend.
2. The backend fetches and stores match data using CricAPI.
3. Users can select a match to explore its available details and scorecard.
4. The AI Match Analysis feature uses available match information to generate insights.
5. The chatbot answers cricket-related questions.
6. Users can participate in quizzes and view leaderboard information.

## Getting Started

### Prerequisites

- Java 21 or compatible configured JDK
- Maven
- Node.js and npm
- API keys for the external services used by the application

### 1. Clone the Repository

```bash
git clone https://github.com/PatilPranav49/Dream11_Assignment.git
cd Dream11_Assignment
```

### 2. Run the Backend

Navigate to the backend directory:

```bash
cd backend
```

Configure the required application properties and API keys in your local configuration.

The application uses these configuration properties:

```properties
matchmitra.cricket.key=YOUR_CRICKET_API_KEY
matchmitra.gemini.key=YOUR_GEMINI_API_KEY
matchmitra.gemini.model=gemini-3.8-flash
```

Configure the database connection according to your local database setup.

Start the backend:

```bash
mvn spring-boot:run
```

The backend runs on port `9000` in the local configuration.

### 3. Run the Frontend

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the frontend directory:

```env
VITE_API_URL=http://localhost:9000/api
```

Start the frontend:

```bash
npm run dev
```

Open the local URL displayed in the terminal.

## Notes

- API keys should be kept private and must not be committed to the repository.
- Match information and scorecard availability depend on the external cricket data provider and its API limits.
- AI-generated responses depend on the match information available to the backend and the configured AI service.
## Live UI Demo

To explore the MatchMitra user interface, visit:

**[MatchMitra – UI Demo](https://dream11-assignment-rho.vercel.app/)**

Click the link to view the hosted application interface.
## Author

**Pranav Patil**

GitHub: [PatilPranav49](https://github.com/PatilPranav49)
