// Loads .env.local first, then .env, so scripts see the same settings as the app.
import { config } from "dotenv";

config({ path: [".env.local", ".env"], quiet: true });
