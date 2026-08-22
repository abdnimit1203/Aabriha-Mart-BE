import { app } from "./app";
import { env } from "./config/env";

// app.ts already triggers connectToDatabase() at module load — importing it
// above is enough, no need to call it again here.

if (env.nodeEnv !== "test" && !env.isVercel) {
  app.listen(env.port, () => {
    console.log(`Aabriha Mart API listening on http://localhost:${env.port}`);
  });
}

export default app;
