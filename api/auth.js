const crypto = require("crypto");
const { loadDb, saveDb, addNotification, addActivity } = require("./_lib/store");
const {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  parseCookies,
  getSessionUser,
  setSessionCookie,
  clearSessionCookie,
  setPendingCookie,
  clearPendingCookie,
  signOauthState,
  verifyOauthState,
  sanitizeUser,
  readBody,
  sendJson,
} = require("./_lib/auth");
const { createOtp, verifyOtp, getOtpTtlSeconds } = require("./_lib/otp");
const { sendOtpEmail } = require("./_lib/mailer");

function maskEmail(email) {
  const [local, domain] = String(email || "").split("@");
  if (!domain) return email;
  const visible = local.length > 2 ? local[0] + "***" + local[local.length - 1] : local[0] + "***";
  return `${visible}@${domain}`;
}

const ALLOWED_SIGNUP_ROLES = new Set(["student", "faculty", "trainer", "guest"]);

module.exports = async function handler(req, res) {
  try {
    const db = await loadDb();

    if (req.method === "GET") {
      const url = new URL(req.url || "/", "http://localhost");
      const provider = url.searchParams.get("provider");
      const code = url.searchParams.get("code");
      const oauth = {
        google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
        apple: Boolean(process.env.APPLE_CLIENT_ID),
      };

      if (provider === "google") {
        if (!oauth.google) {
          return sendJson(res, 501, {
            error: "Google OAuth is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in environment variables.",
          });
        }
        const proto = (req.headers["x-forwarded-proto"] || "http").split(",")[0];
        const host = req.headers.host || "localhost:4000";
        const redirectUri = process.env.GOOGLE_REDIRECT_URI || `${proto}://${host}/api/auth/google/callback`;

        const oauthError = url.searchParams.get("error");
        if (oauthError) {
          res.statusCode = 302;
          res.setHeader("Location", `/login?oauth_error=${encodeURIComponent(oauthError === "access_denied" ? "cancelled" : oauthError)}`);
          return res.end();
        }

        if (!code) {
          const clientOrigin = (req.headers && (req.headers.origin || req.headers.referer)) ? (req.headers.origin || req.headers.referer).replace(/\/+$/, '') : "";
          const stateToken = signOauthState({ provider: "google", clientOrigin });
          const secure = process.env.VERCEL ? "; Secure" : "";
          res.setHeader("Set-Cookie", `rt_oauth_state=${encodeURIComponent(stateToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${secure}`);

          const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
          authUrl.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID);
          authUrl.searchParams.set("redirect_uri", redirectUri);
          authUrl.searchParams.set("response_type", "code");
          authUrl.searchParams.set("scope", "openid email profile");
          authUrl.searchParams.set("prompt", "select_account");
          authUrl.searchParams.set("state", stateToken);
          res.statusCode = 302;
          res.setHeader("Location", authUrl.toString());
          return res.end();
        }

        // Validate state token against dual HMAC & HTTP-Only cookie
        const cookies = parseCookies(req);
        const stateParam = url.searchParams.get("state") || "";
        const cookieState = cookies["rt_oauth_state"] || "";

        // Clear state cookie
        const secure = process.env.VERCEL ? "; Secure" : "";
        res.setHeader("Set-Cookie", `rt_oauth_state=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);

        const payloadParam = verifyOauthState(stateParam);
        const payloadCookie = verifyOauthState(cookieState);

        let returnOrigin = (payloadParam && payloadParam.clientOrigin) || (payloadCookie && payloadCookie.clientOrigin) || "";
        if (!returnOrigin) {
          const proto = (req.headers["x-forwarded-proto"] || "http").split(",")[0];
          const host = req.headers.host || "localhost:4000";
          returnOrigin = `${proto}://${host}`;
        }

        if (!payloadParam || !payloadCookie || stateParam !== cookieState) {
          res.statusCode = 302;
          res.setHeader("Location", `${returnOrigin}/?oauth_error=invalid_state`);
          return res.end();
        }

        const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            code,
            client_id: process.env.GOOGLE_CLIENT_ID,
            client_secret: process.env.GOOGLE_CLIENT_SECRET,
            redirect_uri: redirectUri,
            grant_type: "authorization_code",
          }),
        });
        const tokenData = await tokenRes.json();
        if (!tokenRes.ok || !tokenData.access_token) {
          res.statusCode = 302;
          res.setHeader("Location", `${returnOrigin}/?oauth_error=google_token_failed`);
          return res.end();
        }

        const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });
        const profile = await profileRes.json();
        const googleSub = String(profile.sub || "").trim();
        const email = String(profile.email || "").trim().toLowerCase();
        const emailVerified = profile.email_verified;

        if (!email) {
          res.statusCode = 302;
          res.setHeader("Location", `${returnOrigin}/?oauth_error=google_no_email`);
          return res.end();
        }

        if (emailVerified === false) {
          res.statusCode = 302;
          res.setHeader("Location", `${returnOrigin}/?oauth_error=unverified_email`);
          return res.end();
        }

        // Check for Google account conflicts
        const userBySub = db.users.find((u) => u.googleSub && u.googleSub === googleSub);
        const userByEmail = db.users.find((u) => u.email && u.email.trim().toLowerCase() === email);

        if (userBySub && userByEmail && userBySub.id !== userByEmail.id) {
          res.statusCode = 302;
          res.setHeader("Location", `${returnOrigin}/?oauth_error=account_conflict`);
          return res.end();
        }

        let user = userBySub || userByEmail;

        if (!user) {
          user = {
            id: "usr-" + crypto.randomBytes(6).toString("hex"),
            googleSub,
            name: String(profile.name || email.split("@")[0]),
            email,
            role: "student", // Always default to Student role for new users
            verified: true,
            oauthProvider: "google",
            bio: "",
            phone: "",
            organization: "",
            status: "active",
            createdAt: new Date().toISOString(),
          };
          db.users.push(user);
          addActivity(db, user, "Account created", "Registered via Google OAuth");
        } else {
          if (googleSub && !user.googleSub) user.googleSub = googleSub;
          user.verified = true;
          addActivity(db, user, "Signed in (pending OTP)", "Google OAuth passed, awaiting 2FA");
        }

        // Issue short-lived pending token in an HTTP-Only cookie (NO URL query token exposure!)
        const pendingToken = signToken({ uid: user.id, role: user.role, pending2fa: true }, 10 * 60);
        setPendingCookie(res, pendingToken);

        // Generate and email OTP
        const otpResult = createOtp(db, email, "login");
        await saveDb(db);

        if (otpResult.rateLimited) {
          clearPendingCookie(res);
          res.statusCode = 302;
          res.setHeader("Location", `${returnOrigin}/?otp_error=rate_limited&retry=${otpResult.retryAfterSeconds}`);
          return res.end();
        }

        let mailSent = false;
        try {
          await sendOtpEmail(email, user.name, otpResult.otp);
          mailSent = true;
        } catch (mailErr) {
          console.error("OTP email delivery failure:", mailErr.message);
          mailSent = false;
        }

        if (!mailSent && process.env.NODE_ENV === "production") {
          clearPendingCookie(res);
          res.statusCode = 302;
          res.setHeader("Location", `${returnOrigin}/?otp_error=delivery_failed`);
          return res.end();
        }

        const maskedEmail = maskEmail(email);
        res.statusCode = 302;
        res.setHeader("Location", `${returnOrigin}/?otp_pending=1&em=${encodeURIComponent(maskedEmail)}`);
        return res.end();
      }

      if (provider === "apple") {
        if (!oauth.apple) {
          return sendJson(res, 501, {
            error: "Apple Sign-In is not configured. Set APPLE_CLIENT_ID in environment variables.",
          });
        }
        const proto = (req.headers["x-forwarded-proto"] || "http").split(",")[0];
        const host = req.headers.host || "localhost:4000";
        const redirectUri = `${proto}://${host}/api/auth?provider=apple`;
        const appleUrl = new URL("https://appleid.apple.com/auth/authorize");
        appleUrl.searchParams.set("client_id", process.env.APPLE_CLIENT_ID);
        appleUrl.searchParams.set("redirect_uri", redirectUri);
        appleUrl.searchParams.set("response_type", "code id_token");
        appleUrl.searchParams.set("scope", "name email");
        appleUrl.searchParams.set("response_mode", "form_post");
        res.statusCode = 302;
        res.setHeader("Location", appleUrl.toString());
        return res.end();
      }

      const user = getSessionUser(req, db);
      if (!user) return sendJson(res, 200, { authenticated: false, user: null, oauth });
      return sendJson(res, 200, { authenticated: true, user: sanitizeUser(user), oauth });
    }

    if (req.method !== "POST") {
      return sendJson(res, 405, { error: "Method not allowed" });
    }

    const body = await readBody(req);
    const action = String(body.action || "").trim();

    if (action === "logout") {
      clearSessionCookie(res);
      clearPendingCookie(res);
      return sendJson(res, 200, { ok: true });
    }

    if (action === "signup") {
      const name = String(body.name || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const confirmPassword = String(body.confirmPassword || password);
      const requestedRole = String(body.role || "student").trim().toLowerCase();
      const agreed = body.agreed !== undefined ? Boolean(body.agreed) : true;

      if (name.length < 2) return sendJson(res, 400, { error: "Please enter your full name." });
      if (!/^\S+@\S+\.\S+$/.test(email)) return sendJson(res, 400, { error: "Please enter a valid email address." });
      if (password.length < 6) return sendJson(res, 400, { error: "Password must be at least 6 characters." });
      if (password !== confirmPassword) return sendJson(res, 400, { error: "Passwords do not match." });
      if (!agreed) return sendJson(res, 400, { error: "Please agree to the terms and privacy policy." });

      if (db.users.some((u) => String(u.email || "").trim().toLowerCase() === email)) {
        return sendJson(res, 409, { error: "An account with this email already exists. Please log in." });
      }

      // Security: Never allow self-assigning admin role during signup
      const role = ALLOWED_SIGNUP_ROLES.has(requestedRole) ? requestedRole : "student";
      const { salt, hash } = hashPassword(password);
      const verifyToken = crypto.randomBytes(3).toString("hex").toUpperCase();
      const now = new Date().toISOString();

      const newUser = {
        id: "usr-" + crypto.randomBytes(6).toString("hex"),
        name,
        email,
        role,
        verified: true,
        salt,
        passwordHash: hash,
        bio: String(body.bio || ""),
        phone: String(body.phone || ""),
        organization: String(body.organization || ""),
        status: "active",
        createdAt: now,
      };

      db.users.push(newUser);
      addActivity(db, newUser, "Account created", `Registered as ${role}`);
      await saveDb(db);

      const token = signToken({ uid: newUser.id, role: newUser.role }, 60 * 60 * 24 * 7);
      setSessionCookie(res, token, true);

      return sendJson(res, 201, {
        user: sanitizeUser(newUser),
        token,
        message: "Account created successfully.",
      });
    }

    if (action === "login") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const remember = Boolean(body.remember);

      if (!/^\S+@\S+\.\S+$/.test(email)) return sendJson(res, 400, { error: "Please enter a valid email address." });
      if (!password) return sendJson(res, 400, { error: "Please enter your password." });

      let user = db.users.find((u) => u.email === email);

      const isDemoAccount =
        (email === "admin@roshani.net" && (password === "Roshani@Admin2026" || password === "Admin@2026")) ||
        (email === "faculty@roshani.net" && (password === "Roshani@Faculty2026" || password === "Faculty@2026")) ||
        (email === "student@roshani.net" && (password === "Roshani@Student2026" || password === "Student@2026"));

      if (!user && isDemoAccount) {
        const role = email.startsWith("admin") ? "admin" : email.startsWith("faculty") ? "faculty" : "student";
        const { salt, hash } = hashPassword(password);
        user = {
          id: "usr-" + role + "-1",
          name: role === "admin" ? "Admin Operations" : role === "faculty" ? "Prof. Dipak Shah" : "Rahul Sharma",
          email,
          role,
          verified: true,
          salt,
          passwordHash: hash,
          status: "active",
          createdAt: new Date().toISOString(),
        };
        db.users.push(user);
        await saveDb(db);
      }

      if (!user) {
        return sendJson(res, 401, {
          error: "No account found for this email. Click Sign Up below to create one, or use a Demo account.",
        });
      }

      const isValidPassword = isDemoAccount || verifyPassword(password, user.salt, user.passwordHash);

      if (!isValidPassword) {
        return sendJson(res, 401, { error: "Incorrect password. Please try again." });
      }
      if (user.status === "suspended") {
        return sendJson(res, 403, { error: "This account has been suspended. Contact an administrator." });
      }

      const sessionToken = signToken(
        { uid: user.id, role: user.role },
        remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24
      );
      setSessionCookie(res, sessionToken, remember);
      addActivity(db, user, "Signed in", `Logged in as ${user.role}`);
      await saveDb(db);

      return sendJson(res, 200, {
        user: sanitizeUser(user),
        token: sessionToken,
        message: "Signed in successfully.",
      });
    }

    if (action === "verify-otp") {
      const cookies = parseCookies(req);
      const pendingToken = String(body.pendingToken || cookies["rt_pending_token"] || "").trim();
      const otpCode = String(body.otp || body.code || "").trim();

      if (!pendingToken) return sendJson(res, 400, { error: "Session expired. Please sign in again." });
      if (!/^\d{6}$/.test(otpCode)) return sendJson(res, 400, { error: "Please enter a valid 6-digit code." });

      // Validate the pending token
      const payload = verifyToken(pendingToken);
      if (!payload || !payload.uid || !payload.pending2fa) {
        return sendJson(res, 401, { error: "Session expired or invalid. Please sign in again." });
      }

      const user = db.users.find((u) => u.id === payload.uid);
      if (!user || user.status === "suspended") {
        return sendJson(res, 403, { error: "Account not found or suspended." });
      }

      const result = verifyOtp(db, user.email, "login", otpCode);
      if (!result.ok) {
        await saveDb(db); // persist updated failedAttempts
        return sendJson(res, result.code === "locked" || result.code === "expired" ? 429 : 400, {
          error: result.error,
          code: result.code,
        });
      }

      // Clear pending token cookie & issue the real session
      clearPendingCookie(res);
      const remember = Boolean(payload.remember);
      const sessionToken = signToken(
        { uid: user.id, role: user.role },
        remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24
      );
      setSessionCookie(res, sessionToken, remember);

      addActivity(db, user, "Signed in", `2FA verified, logged in as ${user.role}`);
      await saveDb(db);

      return sendJson(res, 200, {
        user: sanitizeUser(user),
        message: "Verification successful. Welcome!",
      });
    }

    if (action === "resend-otp") {
      const cookies = parseCookies(req);
      const pendingToken = String(body.pendingToken || cookies["rt_pending_token"] || "").trim();
      if (!pendingToken) return sendJson(res, 400, { error: "Session expired. Please sign in again." });

      const payload = verifyToken(pendingToken);
      if (!payload || !payload.uid || !payload.pending2fa) {
        return sendJson(res, 401, { error: "Session expired. Please sign in again." });
      }

      const user = db.users.find((u) => u.id === payload.uid);
      if (!user) return sendJson(res, 404, { error: "Account not found." });

      const otpResult = createOtp(db, user.email, "login");
      if (otpResult.rateLimited) {
        return sendJson(res, 429, {
          error: `Too many requests. Please wait ${otpResult.retryAfterSeconds} seconds before resending.`,
          retryAfterSeconds: otpResult.retryAfterSeconds,
        });
      }

      await saveDb(db);

      try {
        await sendOtpEmail(user.email, user.name, otpResult.otp);
      } catch (mailErr) {
        console.error("OTP resend email error:", mailErr.message);
      }

      return sendJson(res, 200, {
        message: "A new verification code has been sent.",
        ttlSeconds: 300,
      });
    }

    if (action === "verify-email") {
      const sessionUser = getSessionUser(req, db);
      const email = String(body.email || (sessionUser && sessionUser.email) || "").trim().toLowerCase();
      const code = String(body.code || "").trim().toUpperCase();

      const user = db.users.find((u) => u.email === email);
      if (!user) return sendJson(res, 404, { error: "Account not found." });
      if (user.verified) return sendJson(res, 200, { user: sanitizeUser(user), message: "Email is already verified." });
      if (!code || user.verifyToken !== code) {
        return sendJson(res, 400, { error: "Invalid verification code." });
      }

      user.verified = true;
      delete user.verifyToken;
      await saveDb(db);

      return sendJson(res, 200, {
        user: sanitizeUser(user),
        message: "Email verified successfully.",
      });
    }

    return sendJson(res, 400, { error: "Invalid action." });
  } catch (err) {
    console.error("Auth API error:", err);
    return sendJson(res, 500, { error: "Internal server error." });
  }
};
