const path = require("path");
const express = require("express");
const { Pool } = require("pg");
const { auth } = require("express-oauth2-jwt-bearer");

const port = process.env.PORT || 3000;
const databaseUrl = process.env.DATABASE_URL;
const auth0Domain = process.env.AUTH0_DOMAIN || "";
const auth0ClientId = process.env.AUTH0_CLIENT_ID || "";
const auth0Audience = process.env.AUTH0_AUDIENCE || "";
const authConfigured = Boolean(auth0Domain && auth0ClientId && auth0Audience);

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "256kb" }));

let pool = null;
if (databaseUrl)
{
  pool = new Pool({ connectionString: databaseUrl, max: 5 });
}

async function ensureTable()
{
  if (!pool)
  {
    return;
  }
  await pool.query("CREATE TABLE IF NOT EXISTS progress (user_id text PRIMARY KEY, data jsonb NOT NULL DEFAULT '{}'::jsonb, updated_at timestamptz NOT NULL DEFAULT now())");
}

app.get("/healthz", (request, response) =>
{
  response.json({ ok: true });
});

app.get("/api/config", (request, response) =>
{
  if (!authConfigured)
  {
    response.json({});
    return;
  }
  response.json({ auth0Domain: auth0Domain, auth0ClientId: auth0ClientId, auth0Audience: auth0Audience });
});

if (authConfigured)
{
  const requireLogin = auth({ issuerBaseURL: "https://" + auth0Domain + "/", audience: auth0Audience });

  app.get("/api/progress", requireLogin, async (request, response) =>
  {
    if (!pool)
    {
      response.status(503).json({ error: "Database is not configured" });
      return;
    }
    try
    {
      const userId = request.auth.payload.sub;
      const result = await pool.query("SELECT data, updated_at FROM progress WHERE user_id = $1", [userId]);
      if (result.rows.length === 0)
      {
        response.json({ data: null });
        return;
      }
      response.json({ data: result.rows[0].data, updatedAt: result.rows[0].updated_at });
    }
    catch (error)
    {
      console.error("Failed to load progress", error);
      response.status(500).json({ error: "Could not load progress" });
    }
  });

  app.put("/api/progress", requireLogin, async (request, response) =>
  {
    if (!pool)
    {
      response.status(503).json({ error: "Database is not configured" });
      return;
    }
    const progressData = request.body;
    if (!progressData || typeof progressData !== "object" || Array.isArray(progressData))
    {
      response.status(400).json({ error: "Progress must be a JSON object" });
      return;
    }
    try
    {
      const userId = request.auth.payload.sub;
      await pool.query(
        "INSERT INTO progress (user_id, data, updated_at) VALUES ($1, $2, now()) ON CONFLICT (user_id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()",
        [userId, progressData]
      );
      response.json({ ok: true });
    }
    catch (error)
    {
      console.error("Failed to save progress", error);
      response.status(500).json({ error: "Could not save progress" });
    }
  });
}
else
{
  app.all("/api/progress", (request, response) =>
  {
    response.status(503).json({ error: "Login is not configured yet" });
  });
}

app.use((error, request, response, next) =>
{
  if (error && error.status === 401)
  {
    response.status(401).json({ error: "Please log in again" });
    return;
  }
  next(error);
});

app.use(express.static(path.join(__dirname, "public"), { extensions: ["html"] }));

app.get("*", (request, response) =>
{
  response.sendFile(path.join(__dirname, "public", "index.html"));
});

ensureTable()
  .catch(error =>
  {
    console.error("Could not prepare the database table", error);
  })
  .finally(() =>
  {
    app.listen(port, () =>
    {
      console.log("Piano coach listening on port " + port + (authConfigured ? " with Auth0 login" : " without login"));
    });
  });
