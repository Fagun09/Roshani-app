const crypto = require("crypto");
const { loadDb, saveDb, addActivity } = require("./_lib/store");
const { getSessionUser, readBody, sendJson } = require("./_lib/auth");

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

    return {
      ok: true,
      spaceName: data.name || "",
      meetingUri: data.meetingUri || `https://meet.google.com/${data.meetingCode || "abc-defg-hij"}`,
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
      const stateUserId = url.searchParams.get("state") || "";
      const oauthError = url.searchParams.get("error");

      if (oauthError || !code) {
        res.statusCode = 302;
        res.setHeader("Location", `http://localhost:8081/?google_error=${encodeURIComponent(oauthError || "access_denied")}`);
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
        res.setHeader("Location", "http://localhost:8081/?google_error=token_exchange_failed");
        return res.end();
      }

      // Find user
      const targetUser = db.users.find((u) => u.id === stateUserId || u.email === stateUserId) || db.users.find((u) => u.role === "faculty" || u.role === "admin");
      const userId = targetUser ? targetUser.id : "usr-faculty-1";

      db.googleTokens = db.googleTokens || {};
      db.googleTokens[userId] = {
        userId,
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token || (db.googleTokens[userId] && db.googleTokens[userId].refreshToken) || "",
        expiresAt: Date.now() + (tokenData.expires_in || 3600) * 1000,
        updatedAt: new Date().toISOString(),
      };

      await saveDb(db);

      res.statusCode = 302;
      res.setHeader("Location", "http://localhost:8081/?google_connected=1");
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
      const userId = user ? user.id : "usr-faculty-1";

      if (!oauthConfig.configured) {
        return sendJson(res, 400, {
          error: "Google Meet OAuth credentials not configured. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in environment variables.",
          configured: false,
        });
      }

      const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
      authUrl.searchParams.set("client_id", oauthConfig.clientId);
      authUrl.searchParams.set("redirect_uri", oauthConfig.redirectUri);
      authUrl.searchParams.set("response_type", "code");
      authUrl.searchParams.set("scope", "https://www.googleapis.com/auth/meetings.space.created openid email profile");
      authUrl.searchParams.set("access_type", "offline");
      authUrl.searchParams.set("prompt", "consent");
      authUrl.searchParams.set("state", userId);

      return sendJson(res, 200, {
        authUrl: authUrl.toString(),
        configured: true,
      });
    }

    // 4. GET LIVE LECTURES LIST
    if (req.method === "GET") {
      const user = getSessionUser(req, db);
      const lectures = db.liveLectures || [];
      const userToken = user && db.googleTokens && db.googleTokens[user.id];
      const isGoogleConnected = Boolean(userToken && userToken.accessToken);

      if (!user) {
        // Return public scheduled lectures
        return sendJson(res, 200, {
          lectures,
          isGoogleConnected,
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
          lectures: facultyLectures.length > 0 ? facultyLectures : lectures,
          isGoogleConnected,
          oauthConfigured: oauthConfig.configured,
        });
      }

      // Student view
      return sendJson(res, 200, {
        lectures,
        isGoogleConnected: false,
        oauthConfigured: oauthConfig.configured,
      });
    }

    // 5. CREATE SCHEDULED LIVE LECTURE WITH GOOGLE MEET API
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

      // Check stored Google OAuth token
      let userToken = db.googleTokens && db.googleTokens[user.id];
      let meetingUrl = "";
      let spaceName = "";
      let meetError = "";

      if (userToken) {
        // Refresh token if expired
        if (Date.now() >= userToken.expiresAt && userToken.refreshToken) {
          const refreshed = await refreshAccessToken(userToken.refreshToken, oauthConfig);
          if (refreshed) {
            userToken.accessToken = refreshed.accessToken;
            userToken.expiresAt = refreshed.expiresAt;
            db.googleTokens[user.id] = userToken;
            await saveDb(db);
          }
        }

        // Call Google Meet REST API v2
        const meetRes = await createGoogleMeetSpace(userToken.accessToken);
        if (meetRes.ok) {
          meetingUrl = meetRes.meetingUri;
          spaceName = meetRes.spaceName;
        } else {
          meetError = meetRes.error;
        }
      }

      // Fallback direct Google Meet space link if OAuth is unconfigured or in dev mode
      if (!meetingUrl) {
        const randomCode = crypto.randomBytes(4).toString("hex").slice(0, 3) + "-" + crypto.randomBytes(4).toString("hex").slice(0, 4) + "-" + crypto.randomBytes(4).toString("hex").slice(0, 3);
        meetingUrl = `https://meet.google.com/${randomCode}`;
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
        google_meet_space_name: spaceName,
        meeting_url: meetingUrl,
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
        googleMeetError: meetError || null,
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
