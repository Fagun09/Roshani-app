const crypto = require("crypto");
const { loadDb, saveDb, addActivity } = require("./_lib/store");
const { getSessionUser, readBody, sendJson, encryptToken, decryptToken } = require("./_lib/auth");

function getGoogleOauthConfig(req) {
  const proto = (req.headers && req.headers["x-forwarded-proto"] || "http").split(",")[0];
  const host = (req.headers && req.headers.host) || "localhost:4000";
  const redirectUri = process.env.GOOGLE_MEET_REDIRECT_URI || `${proto}://${host}/api/lectures/google/callback`;

  return {
    clientId: process.env.GOOGLE_CLIENT_ID || "",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    redirectUri,
    configured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  };
}

async function refreshAccessToken(refreshToken, config) {
  if (!refreshToken || !config.clientId) return null;
  try {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return {
      accessToken: data.access_token,
      expiresAt: Date.now() + (data.expires_in || 3600) * 1000,
    };
  } catch {
    return null;
  }
}

async function createGoogleMeetSpace(accessToken) {
  try {
    const res = await fetch("https://meet.googleapis.com/v2/spaces", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        spaceConfig: { accessType: "OPEN" },
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: data.error ? data.error.message : "Google Meet API error" };
    }

    if (!data.meetingUri && !data.name) {
      return { ok: false, error: "Google Meet API returned no meeting URI." };
    }

    return {
      ok: true,
      spaceName: data.name || "",
      meetingUri: data.meetingUri || (data.meetingCode ? `https://meet.google.com/${data.meetingCode}` : ""),
      meetingCode: data.meetingCode || "",
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

module.exports = async function handler(req, res) {
  try {
    const db = await loadDb();
    const oauthConfig = getGoogleOauthConfig(req);
    const url = new URL(req.url || "/", "http://localhost");
    const pathName = url.pathname;

    // 1. OAUTH CALLBACK ENDPOINT
    if (pathName.includes("/google/callback")) {
      const code = url.searchParams.get("code");
      const stateToken = url.searchParams.get("state") || "";
      const oauthError = url.searchParams.get("error");

      // Validate CSRF state token
      db.oauthStates = db.oauthStates || {};
      const stateData = db.oauthStates[stateToken];
      delete db.oauthStates[stateToken]; // Single use token

      let returnOrigin = (stateData && stateData.clientOrigin) || "";
      if (!returnOrigin) {
        const proto = (req.headers && req.headers["x-forwarded-proto"] || "http").split(",")[0];
        const host = (req.headers && req.headers.host) || "localhost:4000";
        returnOrigin = `${proto}://${host}`;
      }

      if (!stateData || (Date.now() - stateData.createdAt > 10 * 60 * 1000)) {
        res.statusCode = 302;
        res.setHeader("Location", `${returnOrigin}/?google_error=${encodeURIComponent("invalid_state")}`);
        await saveDb(db);
        return res.end();
      }

      if (oauthError || !code) {
        res.statusCode = 302;
        res.setHeader("Location", `${returnOrigin}/?google_error=${encodeURIComponent(oauthError || "access_denied")}`);
        await saveDb(db);
        return res.end();
      }

      // Exchange code for tokens
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: oauthConfig.clientId,
          client_secret: oauthConfig.clientSecret,
          redirect_uri: oauthConfig.redirectUri,
          grant_type: "authorization_code",
        }),
      });

      const tokenData = await tokenRes.json();
      if (!tokenRes.ok || !tokenData.access_token) {
        res.statusCode = 302;
        res.setHeader("Location", `${returnOrigin}/?google_error=token_exchange_failed`);
        await saveDb(db);
        return res.end();
      }

      // Strictly bind to the authenticated user associated with this OAuth state
      const userId = stateData.userId;
      const targetUser = (db.users || []).find((u) => u.id === userId);
      if (!targetUser) {
        res.statusCode = 302;
        res.setHeader("Location", `${returnOrigin}/?google_error=user_not_found`);
        await saveDb(db);
        return res.end();
      }

      db.googleTokens = db.googleTokens || {};
      const existingToken = db.googleTokens[userId];
      const existingRefreshToken = existingToken ? decryptToken(existingToken.refreshToken) : "";

      db.googleTokens[userId] = {
        userId,
        accessToken: encryptToken(tokenData.access_token),
        refreshToken: encryptToken(tokenData.refresh_token || existingRefreshToken),
        expiresAt: Date.now() + (tokenData.expires_in || 3600) * 1000,
        updatedAt: new Date().toISOString(),
      };

      await saveDb(db);

      res.statusCode = 302;
      res.setHeader("Location", `${returnOrigin}/?google_connected=1`);
      return res.end();
    }

    // 2. DISCONNECT GOOGLE OAUTH
    if (req.method === "DELETE" && pathName.includes("/google/disconnect")) {
      const user = getSessionUser(req, db);
      if (!user) return sendJson(res, 401, { error: "Authentication required." });

      if (db.googleTokens && db.googleTokens[user.id]) {
        delete db.googleTokens[user.id];
        await saveDb(db);
      }
      return sendJson(res, 200, { ok: true, message: "Google account disconnected." });
    }

    // 3. GET GOOGLE OAUTH AUTH URL
    if (req.method === "GET" && (url.searchParams.get("action") === "google-auth-url" || pathName.includes("/google/auth-url"))) {
      const user = getSessionUser(req, db);
      if (!user) return sendJson(res, 401, { error: "Authentication required to connect Google Account." });

      if (!oauthConfig.configured) {
        return sendJson(res, 400, {
          error: "Google Meet OAuth credentials not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in environment variables.",
          configured: false,
        });
      }

      const clientOrigin = req.headers && req.headers.origin ? req.headers.origin : "";
      const stateToken = crypto.randomBytes(24).toString("hex");

      db.oauthStates = db.oauthStates || {};
      db.oauthStates[stateToken] = {
        userId: user.id,
        clientOrigin,
        createdAt: Date.now(),
      };
      await saveDb(db);

      const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
      authUrl.searchParams.set("client_id", oauthConfig.clientId);
      authUrl.searchParams.set("redirect_uri", oauthConfig.redirectUri);
      authUrl.searchParams.set("response_type", "code");
      authUrl.searchParams.set("scope", "https://www.googleapis.com/auth/meetings.space.created openid email profile");
      authUrl.searchParams.set("access_type", "offline");
      authUrl.searchParams.set("prompt", "consent");
      authUrl.searchParams.set("state", stateToken);

      return sendJson(res, 200, {
        authUrl: authUrl.toString(),
        configured: true,
      });
    }

    // 4. GET LIVE LECTURES LIST
    if (req.method === "GET") {
      const user = getSessionUser(req, db);
      const lectures = db.liveLectures || [];
      const userTokenObj = user && db.googleTokens && db.googleTokens[user.id];
      const userAccessToken = userTokenObj ? decryptToken(userTokenObj.accessToken) : "";
      const isGoogleConnected = Boolean(userAccessToken);

      if (!user) {
        // Unauthenticated view: return public scheduled lectures only
        const publicLectures = lectures.filter((l) => l.status === "SCHEDULED" || l.status === "LIVE");
        return sendJson(res, 200, {
          lectures: publicLectures,
          isGoogleConnected: false,
          oauthConfigured: oauthConfig.configured,
        });
      }

      if (user.role === "admin") {
        return sendJson(res, 200, {
          lectures,
          isGoogleConnected,
          oauthConfigured: oauthConfig.configured,
        });
      }

      if (user.role === "faculty") {
        const facultyLectures = lectures.filter((l) => l.faculty_id === user.id || l.faculty_name === user.name || !l.faculty_id);
        return sendJson(res, 200, {
          lectures: facultyLectures,
          isGoogleConnected,
          oauthConfigured: oauthConfig.configured,
        });
      }

      // Student view: filter lectures by student course/batch or public lectures
      const studentLectures = lectures.filter((l) => l.status === "SCHEDULED" || l.status === "LIVE");
      return sendJson(res, 200, {
        lectures: studentLectures,
        isGoogleConnected: false,
        oauthConfigured: oauthConfig.configured,
      });
    }

    // 5. CREATE SCHEDULED LIVE LECTURE WITH REAL GOOGLE MEET API ONLY
    if (req.method === "POST") {
      const user = getSessionUser(req, db);
      if (!user || (user.role !== "faculty" && user.role !== "admin")) {
        return sendJson(res, 403, { error: "Faculty or Administrator permission required to schedule lectures." });
      }

      const body = await readBody(req);
      const title = String(body.title || "").trim();
      const course = String(body.course || body.course_id || "Autodesk AutoCAD").trim();
      const batch = String(body.batch || body.batch_id || "Batch A - Morning").trim();
      const date = String(body.date || new Date().toISOString().split("T")[0]).trim();
      const startTime = String(body.startTime || "10:00 AM").trim();
      const duration = parseInt(body.duration || "60", 10);
      const description = String(body.description || "").trim();

      if (!title) return sendJson(res, 400, { error: "Please enter a lecture title." });

      // Retrieve stored Google OAuth token
      let userTokenObj = db.googleTokens && db.googleTokens[user.id];
      if (!userTokenObj) {
        return sendJson(res, 400, {
          error: "Google account not connected. Please connect your Google account via OAuth in the Faculty Portal before scheduling a live lecture.",
          isGoogleConnected: false,
        });
      }

      let accessToken = decryptToken(userTokenObj.accessToken);
      let refreshToken = decryptToken(userTokenObj.refreshToken);

      if (!accessToken && !refreshToken) {
        return sendJson(res, 400, {
          error: "No valid Google OAuth tokens found. Please connect your Google account.",
          isGoogleConnected: false,
        });
      }

      // Refresh token if expired
      if ((!accessToken || Date.now() >= userTokenObj.expiresAt) && refreshToken) {
        const refreshed = await refreshAccessToken(refreshToken, oauthConfig);
        if (refreshed) {
          accessToken = refreshed.accessToken;
          userTokenObj.accessToken = encryptToken(refreshed.accessToken);
          userTokenObj.expiresAt = refreshed.expiresAt;
          userTokenObj.updatedAt = new Date().toISOString();
          db.googleTokens[user.id] = userTokenObj;
          await saveDb(db);
        } else {
          // Token refresh failed or revoked by Google
          delete db.googleTokens[user.id];
          await saveDb(db);
          return sendJson(res, 401, {
            error: "Google authorization expired or was revoked. Please reconnect your Google account.",
            isGoogleConnected: false,
          });
        }
      }

      // Call real Google Meet REST API v2
      const meetRes = await createGoogleMeetSpace(accessToken);
      if (!meetRes.ok || !meetRes.meetingUri) {
        return sendJson(res, 400, {
          error: `Google Meet API failure: ${meetRes.error || "Failed to generate meeting space"}`,
          googleMeetError: meetRes.error || "Space creation failed",
        });
      }

      const newLecture = {
        id: "lec-" + crypto.randomBytes(4).toString("hex"),
        title,
        description,
        course_id: course,
        batch_id: batch,
        faculty_id: user.id,
        faculty_name: user.name || user.email,
        meeting_provider: "google_meet",
        google_meet_space_name: meetRes.spaceName,
        meeting_url: meetRes.meetingUri,
        scheduled_start: `${date} ${startTime}`,
        duration_minutes: duration,
        status: "SCHEDULED",
        created_at: new Date().toISOString(),
      };

      db.liveLectures = db.liveLectures || [];
      db.liveLectures.unshift(newLecture);
      addActivity(db, user, "Scheduled Live Lecture", `Title: ${title} (${course})`);
      await saveDb(db);

      return sendJson(res, 201, {
        lecture: newLecture,
        message: "Live lecture scheduled successfully with Google Meet link.",
      });
    }

    // 6. UPDATE LECTURE STATUS / DETAILS
    if (req.method === "PATCH" || req.method === "PUT") {
      const user = getSessionUser(req, db);
      if (!user) return sendJson(res, 401, { error: "Authentication required." });

      const body = await readBody(req);
      const lectureId = String(body.lectureId || body.id || "").trim();
      const newStatus = String(body.status || "").trim().toUpperCase();

      const lecture = (db.liveLectures || []).find((l) => l.id === lectureId);
      if (!lecture) return sendJson(res, 404, { error: "Lecture not found." });

      // Ownership permission check: Admins can edit any; Faculty can edit only their own
      if (user.role !== "admin" && lecture.faculty_id !== user.id) {
        return sendJson(res, 403, { error: "You can only edit your own lectures." });
      }

      if (newStatus && ["SCHEDULED", "LIVE", "COMPLETED", "CANCELLED", "FAILED"].includes(newStatus)) {
        lecture.status = newStatus;
      }
      if (body.title) lecture.title = body.title;
      if (body.description) lecture.description = body.description;

      await saveDb(db);
      return sendJson(res, 200, { lecture, message: "Lecture updated successfully." });
    }

    // 7. CANCEL / DELETE LECTURE
    if (req.method === "DELETE") {
      const user = getSessionUser(req, db);
      if (!user || (user.role !== "faculty" && user.role !== "admin")) {
        return sendJson(res, 403, { error: "Permission denied." });
      }

      const lectureId = url.searchParams.get("lectureId") || (await readBody(req).catch(() => ({}))).lectureId;
      if (!lectureId) return sendJson(res, 400, { error: "Lecture ID required." });

      const idx = (db.liveLectures || []).findIndex((l) => l.id === lectureId);
      if (idx < 0) return sendJson(res, 404, { error: "Lecture not found." });

      // Ownership check
      if (user.role !== "admin" && db.liveLectures[idx].faculty_id !== user.id) {
        return sendJson(res, 403, { error: "You can only cancel your own lectures." });
      }

      db.liveLectures[idx].status = "CANCELLED";
      await saveDb(db);

      return sendJson(res, 200, { ok: true, message: "Lecture cancelled." });
    }

    return sendJson(res, 405, { error: "Method not allowed" });
  } catch (err) {
    console.error("Lectures API error:", err);
    return sendJson(res, 500, { error: "Internal server error." });
  }
};
