const crypto = require("crypto");
const { loadDb, saveDb, addActivity } = require("./_lib/store");
const { getSessionUser, readBody, sendJson } = require("./_lib/auth");

module.exports = async function handler(req, res) {
  try {
    const db = await loadDb();

    if (req.method === "GET") {
      return sendJson(res, 200, {
        courses: db.courses || [],
        announcements: db.announcements || [],
        supportTickets: db.supportTickets || [],
        studyMaterials: db.studyMaterials || [],
        assignments: db.assignments || [],
        services: db.services || [],
        categories: db.categories || [],
      });
    }

    if (req.method === "POST" || req.method === "PUT") {
      const body = await readBody(req);
      const action = String(body.action || body.type || "").trim();

      if (action === "add-course") {
        const courseObj = {
          id: "c-" + crypto.randomBytes(4).toString("hex"),
          slug: (body.title || "course").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          name: body.title,
          title: body.title,
          category: body.category || "Professional Courses",
          description: body.description || "",
          duration: body.duration || "3 Months / 120 Hours",
          status: "Published",
          createdAt: new Date().toISOString(),
        };
        db.courses = db.courses || [];
        db.courses.unshift(courseObj);
        await saveDb(db);
        return sendJson(res, 201, { course: courseObj, message: "Course added to database." });
      }

      if (action === "delete-course") {
        const courseId = String(body.courseId || "").trim();
        db.courses = (db.courses || []).filter((c) => c.id !== courseId && c.slug !== courseId && c.title !== courseId);
        await saveDb(db);
        return sendJson(res, 200, { ok: true, message: "Course deleted from database." });
      }

      if (action === "add-announcement") {
        const annObj = {
          id: "ann-" + crypto.randomBytes(4).toString("hex"),
          title: body.title || "Faculty Announcement",
          content: body.content || "",
          posted_by: body.postedBy || "Faculty",
          createdAt: new Date().toISOString(),
        };
        db.announcements = db.announcements || [];
        db.announcements.unshift(annObj);
        await saveDb(db);
        return sendJson(res, 201, { announcement: annObj, message: "Announcement published." });
      }

      if (action === "add-ticket") {
        const ticketObj = {
          id: body.id || "t-" + crypto.randomBytes(4).toString("hex"),
          subject: body.subject || "",
          category: body.category || "General",
          status: body.status || "Open",
          userRole: body.userRole || "Student",
          userName: body.userName || "",
          userEmail: body.userEmail || "",
          phone: body.phone || "",
          details: body.details || "",
          adminReply: "",
          createdAt: new Date().toISOString(),
        };
        db.supportTickets = db.supportTickets || [];
        db.supportTickets.unshift(ticketObj);
        await saveDb(db);
        return sendJson(res, 201, { ticket: ticketObj, message: "Support ticket registered." });
      }

      if (action === "update-ticket") {
        const ticketId = String(body.ticketId || "").trim();
        const ticket = (db.supportTickets || []).find((t) => t.id === ticketId);
        if (ticket) {
          if (body.status) ticket.status = body.status;
          if (body.adminReply) ticket.adminReply = body.adminReply;
          await saveDb(db);
          return sendJson(res, 200, { ticket, message: "Ticket updated." });
        }
        return sendJson(res, 404, { error: "Ticket not found." });
      }

      if (action === "add-material") {
        const materialObj = {
          id: "m-" + crypto.randomBytes(4).toString("hex"),
          title: body.title || "",
          course: body.course || "",
          type: body.type || "PDF",
          fileName: body.fileName || "",
          url: body.url || "",
          uploadedBy: body.uploadedBy || "",
          createdAt: new Date().toISOString(),
        };
        db.studyMaterials = db.studyMaterials || [];
        db.studyMaterials.unshift(materialObj);
        await saveDb(db);
        return sendJson(res, 201, { material: materialObj, message: "Study material published." });
      }

      if (action === "add-assignment") {
        const assignObj = {
          id: "a-" + crypto.randomBytes(4).toString("hex"),
          title: body.title || "",
          course: body.course || "",
          deadline: body.deadline || "2026-04-01",
          status: "Pending",
          attachedFile: body.attachedFile || "",
          attachedUrl: body.attachedUrl || "",
          submissionFile: "",
          submissionUrl: "",
          createdAt: new Date().toISOString(),
        };
        db.assignments = db.assignments || [];
        db.assignments.unshift(assignObj);
        await saveDb(db);
        return sendJson(res, 201, { assignment: assignObj, message: "Assignment created." });
      }

      if (action === "submit-assignment") {
        const assignmentId = String(body.assignmentId || "").trim();
        const item = (db.assignments || []).find((a) => a.id === assignmentId);
        if (item) {
          item.status = "Submitted";
          item.submissionFile = body.submissionFile || "";
          item.submissionUrl = body.submissionUrl || "";
          await saveDb(db);
          return sendJson(res, 200, { assignment: item, message: "Assignment submitted." });
        }
        return sendJson(res, 404, { error: "Assignment not found." });
      }

      return sendJson(res, 400, { error: "Unknown content action." });
    }

    return sendJson(res, 405, { error: "Method not allowed" });
  } catch (err) {
    console.error("Content API error:", err);
    return sendJson(res, 500, { error: "Internal server error." });
  }
};
