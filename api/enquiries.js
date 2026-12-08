const crypto = require("crypto");
const { loadDb, saveDb, addNotification, addActivity } = require("./_lib/store");
const { readBody, sendJson } = require("./_lib/auth");

module.exports = async function handler(req, res) {
  try {
    const db = await loadDb();

    if (req.method === "GET") {
      return sendJson(res, 200, { enquiries: db.enquiries || [] });
    }

    if (req.method !== "POST") {
      return sendJson(res, 405, { error: "Method not allowed" });
    }

    const body = await readBody(req);
    const type = String(body.type || "general").trim();
    const data = body.data && typeof body.data === "object" ? body.data : body;
    const email = String(data.email || "").trim().toLowerCase();

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return sendJson(res, 400, { error: "Valid email required." });
    }

    const entry = {
      id: "enq-" + crypto.randomBytes(6).toString("hex"),
      type,
      data,
      createdAt: new Date().toISOString(),
    };

    db.enquiries = db.enquiries || [];
    db.enquiries.unshift(entry);

    (db.users || [])
      .filter((u) => u.role === "admin")
      .forEach((adm) =>
        addNotification(
          db,
          adm.id,
          "New enquiry received",
          `${type} enquiry from ${data.name || data.company || email}`
        )
      );

    addActivity(db, null, `Submitted ${type} enquiry`, email);
    await saveDb(db);

    return sendJson(res, 201, {
      enquiry: entry,
      message: "Thank you. Your enquiry has been received by Roshani Technologies.",
    });
  } catch (err) {
    console.error("Enquiries API error:", err);
    return sendJson(res, 500, { error: "Internal server error." });
  }
};
