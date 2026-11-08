import { config } from "dotenv";

// Load env for CLI scripts the same way Next.js does (.env.local wins).
config({ path: ".env.local", quiet: true });
config({ path: ".env", quiet: true });
