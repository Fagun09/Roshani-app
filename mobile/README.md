# Roshani Technologies – Android Mobile Application & LMS

This directory contains the mobile application built with React Native, Expo (SDK 58), TypeScript, and connected directly to the Supabase PostgreSQL database (`https://kcfiouejnkqlpqhexyih.supabase.co`).

## 📱 Features & Portal Modules

### 👑 Admin Portal:
- **Overview Analytics:** Database-driven counts for students, faculty, courses, enquiries, and support tickets.
- **Student Management:** View and create student accounts in the database.
- **Faculty Management:** Generate Faculty Login Credentials (Email/Password/Course) & **Revoke / Delete Accounts**.
- **Website CMS:** Add new courses to the website catalog or delete existing courses.
- **Portal Controls:** Real-time system toggles for Sign-ups, Maintenance Mode, Assignment Submissions, Downloads, Quizzes, and Payments.
- **Support Tickets Queue:** Manage help queries submitted by Faculty and Students, change status, and send response notes.

### 👨‍🏫 Faculty Portal:
- **My Batches & Live Classes:** View batch rosters and schedule live lectures.
- **Study Materials Upload:** Upload learning resources in **any format** (PDF, DOCX, PPTX, CAD, ZIP, Images) or attach external URL links.
- **Assignments:** Publish course assignments with attached reference files/URLs.
- **Student Submissions Review:** Download student submissions, review project links, and enter marks.
- **Announcements:** Broadcast course announcements directly to student feeds (saved to Supabase table `roshani_announcements`).
- **Help Request Form:** Submit support tickets directly to the Admin Portal.

### 🎓 Student Portal:
- **My Courses & Catalogue:** Browse and enrol in CAD, BIM, and engineering programs.
- **Live Classes & Materials:** Join live lectures and download study materials or open external resource links.
- **Assignment Submissions:** Submit homework in **all file formats** or attach external project links (Google Drive, GitHub, Figma).
- **Quizzes & Certificates:** Attempt online quizzes and view issued certificates.
- **Payments:** View fee dues and process fee payments.
- **Help Request Form:** Submit support tickets directly to the Admin Portal.

---

## 🛠️ Running Locally

1. **Navigate to the mobile directory:**
   ```bash
   cd mobile
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the Expo server:**
   ```bash
   npx expo start
   ```
   * Press `w` to launch the web preview at `http://localhost:8081`.
   * Scan the QR code with **Expo Go** on Android or press `a` for Android Emulator.

---

## 🔑 Demo Login Credentials

- **Admin:** `admin@roshani.net` / `Roshani@Admin2026`
- **Faculty:** `faculty@roshani.net` / `Roshani@Faculty2026`
- **Student:** `student@roshani.net` / `Roshani@Student2026`
