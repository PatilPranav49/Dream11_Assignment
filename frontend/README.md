# MatchMitra frontend

## Run locally (Windows CMD)

1. Make sure the Spring Boot backend is running on port 9000.
2. In this folder, create `.env` with:

   `VITE_API_URL=http://localhost:9000/api`

3. Install and start:

   ```cmd
   npm install
   npm run dev
   ```

4. Open the local URL printed by Vite (normally http://localhost:5173).

The API URL defaults to `http://localhost:9000/api`. A React rendering error is displayed on-screen with its stack trace instead of silently leaving a blank page.
