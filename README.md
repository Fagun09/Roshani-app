# Roshani Technologies – Multi-Role Mobile Application & LMS Platform

**Engineering Ideas Into Reality.**

An enterprise, multi-role mobile application and Learning Management System (LMS) developed for **Roshani Technologies Pvt. Ltd.** (Vadodara, Gujarat). Built using React Native (Expo SDK 58), TypeScript, Node.js Express backend APIs, and connected directly to a Supabase PostgreSQL database.

**GitHub Repository:** [https://github.com/Fagun09/Roshani-app](https://github.com/Fagun09/Roshani-app)

---

## 🗄️ Connected Database & Backend Infrastructure

- **Production Supabase Project URL:** `https://kcfiouejnkqlpqhexyih.supabase.co`
- **PostgreSQL Database Host:** `db.kcfiouejnkqlpqhexyih.supabase.co:5432`
- **Backend API Server:** Node.js HTTP/Express server running on `http://localhost:4000` (`server.js`) serving REST handlers under `/api/`.
- **Mobile Frontend:** Expo Web / Android build running on `http://localhost:8081` (`mobile/`).

---

## 📱 Portals & Key Capabilities

### 👑 1. Admin Portal Operations
- **Live Dashboard Statistics:** Real-time metrics for enrolled students, faculty roster, active course catalogue, and corporate enquiries.
- **Student Management:** Register and manage student accounts directly in the database.
- **Faculty Credentials Management:** Generate Faculty Full Name, Email/Login ID, Password, and Assigned Course. Includes instant **Revoke / Delete Account** capability.
- **Website CMS (Add & Delete Courses):** Create and publish new engineering courses or delete existing courses from the platform and website catalog.
- **Portal Controls (System Switches):** System-wide toggles for Student Sign-ups, Maintenance Mode, Assignment Submissions, Material Downloads, Quizzes, Faculty Announcements, and Online Payments.
- **Support Tickets & Help Desk:** Review help requests submitted by Faculty and Students, update ticket status (`Open`, `In Progress`, `Resolved`), and reach out directly with replies.

### 👨‍🏫 2. Faculty Portal
- **Batch Rosters & Live Classes:** View assigned batch strength, schedule live lectures, set meeting URLs, and start sessions.
- **Study Materials Upload:** Upload learning resources in **any file format** (PDF, DOCX, PPTX, Images, CAD, ZIP) or attach external URL links (Google Drive, GitHub).
- **Assignments & Course Assign:** Create course-specific assignments, set deadlines, and attach reference files/URLs.
- **Student Submissions Review Queue:** Download and review student submitted files/URLs, enter grades, and leave feedback.
- **Faculty Announcements:** Broadcast course announcements directly to student notification feeds.
- **Help & Support Request Form:** Submit support tickets directly to the Admin Portal.

### 🎓 3. Student Portal
- **Learning Dashboard:** Track course progress, active tracks, pending assignment alerts, and fee payment dues.
- **Browse & Enrol Courses:** Search and enrol in technical training programs (*AutoCAD*, *Revit BIM*, *CATIA*, *Tekla*, *Nav Nirman*, etc.).
- **Live Classes & Study Materials:** Join scheduled live lectures via meeting links, and view/download study documents or external links.
- **Assignment Submissions:** Submit project files in **all file formats** (PDF, DOCX, DWG, CAD, ZIP, Images) or attach external project links (Google Drive, GitHub, Figma).
- **Quizzes & Certificates:** Attempt online assessments and view/download issued course completion certificates.
- **Fee Payments:** Interactive fee breakdown (*Total*, *Paid*, *Due*) with online fee payment processing.
- **Help & Support Form:** Submit help requests directly to the Admin Portal.

---

## 🛠️ Technology Stack

- **Mobile Frontend:** React Native, Expo (SDK 58), TypeScript, React Navigation.
- **Backend API:** Node.js, Express, JavaScript, CORS Middleware.
- **Database:** Supabase PostgreSQL, `@supabase/supabase-js` client SDK.
- **Asset & File Pickers:** `expo-document-picker`, `expo-image-picker`.
- **Branding Palette:** `#18382B` (Roshani Deep Green), `#C96B50` (Terracotta Accent), `#F6F0E4` (Warm Cream).

---

## 📂 Project Structure

```text
Roshani-main/
│
├── mobile/                        # Expo React Native Mobile Application
│   ├── src/
│   │   ├── components/            # Header, Navigation, Dropdown
│   │   ├── data/                  # Course catalog static dataset
│   │   ├── screens/               # HomeScreen, CoursesScreen, ServicesScreen, ContactScreen, PortalScreen
│   │   ├── services/              # api.ts (Central API Client), supabase.ts (Supabase DB Client)
│   │   └── styles/                # theme.ts (Colors & Typography)
│   ├── .env                       # Mobile environment variables (git-ignored)
│   └── package.json
│
├── api/                           # Backend API endpoints (Vercel & Node serverless handlers)
│   ├── auth.js                    # User login & registration
│   ├── admin.js                   # Admin dashboard data, user roles & deletion
│   ├── enquiries.js               # Corporate training enquiries
│   ├── blogs.js                   # Articles and CMS posts
│   └── _lib/                      # Database store & authentication helpers
│
├── .env                           # Backend environment variables (git-ignored)
├── server.js                      # Local Node.js Express API server (Port 4000)
├── supabase/
│   └── schema.sql                 # Complete Supabase PostgreSQL DDL database schema
└── README.md
```

---

## ⚙️ Environment Variables Setup

### 1. Root `.env` (Ignored by git):
```env
DATABASE_URL=postgresql://postgres:<your_password>@db.kcfiouejnkqlpqhexyih.supabase.co:5432/postgres
POSTGRES_URL=postgresql://postgres:<your_password>@db.kcfiouejnkqlpqhexyih.supabase.co:5432/postgres
SUPABASE_URL=https://kcfiouejnkqlpqhexyih.supabase.co
SUPABASE_SECRET_KEY=<your_supabase_secret_key>
SUPABASE_PUBLISHABLE_KEY=<your_supabase_publishable_key>
AUTH_SECRET=roshani-technologies-session-secret-2026
```

### 2. Mobile `.env` (`mobile/.env` - Ignored by git):
```env
EXPO_PUBLIC_SUPABASE_URL=https://kcfiouejnkqlpqhexyih.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<your_supabase_publishable_key>
```

---

## 🚀 Running the Project Locally

### 1. Start the Backend API Server (Port 4000):
Open a terminal in the project root directory:
```bash
npm start
```
*Outputs: `Roshani Technologies server running at http://localhost:4000`*

### 2. Start the Mobile Expo Development Server:
Open a second terminal window in the `mobile/` directory:
```bash
cd mobile
npx expo start
```
* Press `w` to open the web browser preview at `http://localhost:8081`.
* Scan the QR code using **Expo Go** on Android or press `a` for Android Emulator.

---

## 🔑 Default Portal Login Credentials

- **Admin Portal:** `admin@roshani.net` / `Roshani@Admin2026`
- **Faculty Portal:** `faculty@roshani.net` / `Roshani@Faculty2026`
- **Student Portal:** `student@roshani.net` / `Roshani@Student2026`

---

⭐ *Designed and developed for Roshani Technologies Pvt. Ltd. — Shaping Tomorrow Through Precision Design & Engineering.*
