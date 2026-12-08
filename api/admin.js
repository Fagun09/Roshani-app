const { loadDb, saveDb, addNotification, addActivity } = require("./_lib/store");
const { getSessionUser, sanitizeUser, readBody, sendJson } = require("./_lib/auth");

const VALID_ROLES = new Set(["student", "faculty", "trainer", "guest", "admin"]);

module.exports = async function handler(req, res) {
  try {
    const db = await loadDb();
    const user = getSessionUser(req, db);
    if (!user || user.role !== "admin") {
      return sendJson(res, 403, { error: "Administrator access required." });
    }

    if (req.method === "GET") {
      const blogs = db.blogs || [];
      const users = (db.users || []).map(sanitizeUser);
      const enquiries = db.enquiries || [];
      const activity = (db.activity || []).slice(0, 30);

      const analytics = {
        totalUsers: users.length,
        verifiedUsers: users.filter((u) => u.verified).length,
        publishedBlogs: blogs.filter((b) => b.status === "Published").length,
        pendingBlogs: blogs.filter((b) => b.status === "Pending Review").length,
        totalBlogs: blogs.length,
        totalEnquiries: enquiries.length,
      };

      return sendJson(res, 200, { users, enquiries, activity, analytics });
    }

    if (req.method === "PATCH") {
      const body = await readBody(req);
      const targetId = String(body.userId || "").trim();
      const target = (db.users || []).find((u) => u.id === targetId);
      if (!target) return sendJson(res, 404, { error: "User not found." });

      if (body.role && VALID_ROLES.has(body.role)) {
        if (target.id === user.id && body.role !== "admin") {
          return sendJson(res, 400, { error: "You cannot demote your own administrator account." });
        }
        target.role = body.role;
        addNotification(db, target.id, "Role updated", `An administrator updated your role to ${body.role}.`);
        addActivity(db, user, "Updated user role", `${target.email} -> ${body.role}`);
      }

      if (body.status && (body.status === "active" || body.status === "suspended")) {
        if (target.id === user.id && body.status === "suspended") {
          return sendJson(res, 400, { error: "You cannot suspend your own account." });
        }
        target.status = body.status;
        addActivity(db, user, "Updated user status", `${target.email} -> ${body.status}`);
      }

      await saveDb(db);
      return sendJson(res, 200, { user: sanitizeUser(target), message: "User updated." });
    }

    if (req.method === "DELETE") {
      const url = new URL(req.url || "/", "http://localhost");
      const targetQuery = String(url.searchParams.get("userId") || url.searchParams.get("email") || (await readBody(req).catch(() => ({}))).userId || "").trim().toLowerCase();
      if (!targetQuery) return sendJson(res, 400, { error: "User ID or email required." });
      if (targetQuery === user.id || targetQuery === user.email) return sendJson(res, 400, { error: "You cannot delete your own account." });

      const idx = (db.users || []).findIndex(
        (u) => String(u.id || "").toLowerCase() === targetQuery || String(u.email || "").toLowerCase() === targetQuery
      );
      if (idx < 0) return sendJson(res, 404, { error: "User not found in database." });

      const removed = db.users.splice(idx, 1)[0];
      addActivity(db, user, "Deleted user", removed.email);

      const SUPABASE_URL = process.env.SUPABASE_URL || "https://kcfiouejnkqlpqhexyih.supabase.co";
      const SUPABASE_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
      if (SUPABASE_URL && SUPABASE_KEY) {
        try {
          const { createClient } = require("@supabase/supabase-js");
          const client = createClient(SUPABASE_URL, SUPABASE_KEY);
          await client.from("roshani_faculty_profiles").delete().eq("user_id", removed.id);
          await client.from("roshani_student_profiles").delete().eq("user_id", removed.id);
          await client.from("roshani_users").delete().eq("id", removed.id);
          await client.from("roshani_users").delete().eq("email", removed.email);
        } catch (e) {
          console.error("Supabase direct delete error:", e.message);
        }
      }

      await saveDb(db);
      return sendJson(res, 200, { ok: true, removed, message: `User ${removed.email} deleted from database.` });
    }

    return sendJson(res, 405, { error: "Method not allowed" });
  } catch (err) {
    console.error("Admin API error:", err);
    return sendJson(res, 500, { error: "Internal server error." });
  }
};
