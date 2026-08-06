# Downloadable SAP Middleware Package

## Goal
Provide the existing local SAP middleware as a single downloadable ZIP archive, without changing the application code.

## Steps
1. Package the `middleware/` folder, including `server.js`, `package.json`, `.env.example`, and `README.md`.
2. Exclude any private `.env` file, installed dependencies, logs, and generated files.
3. Save the ZIP under `/mnt/documents` so it can be downloaded directly from the chat.
4. Verify the archive contents and provide concise setup instructions: extract it, run `npm install`, copy `.env.example` to `.env`, configure the secret, run `npm start`, and expose port 3001 with ngrok.

## Technical details
- The archive will preserve the `middleware/` folder structure.
- No SAP host, IP, port, username, or password will be embedded in the download; those remain configured through the app's API Settings as documented in `README.md`.
- The private `.env` file will not be included.