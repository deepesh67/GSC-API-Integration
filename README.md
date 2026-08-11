# GSC+ API Integration

Standalone Node.js/Express project implementing the full GSC+ API (v2.0.4).

## Project Purpose
This project connects a local testing server to the GSC+ Platform. It handles incoming requests for the Seamless Wallet and implements outgoing calls (Operator APIs) to GSC+.

## Architecture
- **Node.js/Express.js**: REST API setup.
- **SQLite3**: Local testing database (`database.sqlite`). Memory-based during unit tests.
- **Axios**: HTTP client for outgoing requests to GSC+.
- **Jest/Supertest**: Frameworks for unit and integration testing.

## Installation
\`\`\`bash
npm install
\`\`\`

## Database Setup
The SQLite database will automatically initialize when you start the server or run tests.
It creates three tables: `players`, `wallet_transactions`, and `wagers`.
A default player (`testuser123` with balance `1000`) is automatically seeded.

## Environment Variables
Copy `.env.example` to `.env` and fill in the GSC+ API credentials if you intend to test Operator APIs against the real staging server.
\`\`\`bash
cp .env.example .env
\`\`\`
*(Credentials are NOT provided by default to avoid leaking secrets)*

## How to Start Server
\`\`\`bash
npm start
# or for development:
npm run dev
\`\`\`
The server will run on `http://localhost:3000` by default.

## How to Run Tests
\`\`\`bash
npm test
\`\`\`
The tests cover Signature Verification, Local Seamless Wallet APIs, and Mocked Operator API functionality.

## Postman Collection
Import the provided `postman_collection.json` file into Postman.
- **Seamless Wallet APIs**: Hit `http://localhost:3000/v1/api/seamless/*`
- **Operator APIs**: Hit `https://staging.gsimw.com/*` (or the configured `gsc_base_url`)
*Note*: To fully use the Postman collection against the real GSC+ staging server, you must compute and substitute the `MD5_SIGNATURE_HERE` fields based on your `secret_key`, or run a pre-request script in Postman.

## Differences Between Local Testing and Real GSC+ UAT
- **Local Testing**: Uses SQLite memory instances and mocked responses (using Jest).
- **Real UAT**: You must obtain actual UAT `operator_code` and `secret_key` from the GSC+ Platform. Our Operator Service (`src/services/gscOperatorService.js`) dynamically computes signatures and uses Axios for these real requests when invoked from your backend controllers.
