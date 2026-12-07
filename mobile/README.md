# Roshani Technologies - Android Mobile Application

This directory contains the fully converted **Roshani Technologies Android Application** built with React Native, Expo, and TypeScript.

## 🚀 Features Preserved & Converted
- **Landing & Hero Section:** Company introduction, tagline ("Shaping Tomorrow Through Precision Design & Engineering"), and quick call-to-actions.
- **Training Programmes Catalogue:** Categorized courses (Architecture, Civil & BIM / Product Designing & Manufacturing) with search, tag filters, and detailed syllabi.
- **Engineering Services & Methodology:** Four-stage learning approach (Understand, Practise, Apply, Review) and technical consultancy services.
- **Corporate Enquiry & Contact Form:** Direct integration with backend API (`/api/enquiries`).
- **Portal & Role-Based Dashboards:** Authentication login supporting Student, Faculty, and Admin dashboards with statistics and management.
- **Visual Branding:** Matching Roshani Technologies' exact color palette (`#18382B` deep green, `#C96B50` terracotta, `#F6F0E4` warm cream).

---

## 🛠️ Getting Started & Running Locally

1. **Navigate to the mobile directory:**
   ```bash
   cd mobile
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the Expo development server:**
   ```bash
   npx expo start
   ```
   * Scan the QR code using the **Expo Go** app on your Android device, or press `a` to open in an Android Emulator.

---

## 📦 Building Android APK & AAB

### Generate Preview APK (for direct installation on Android phone):
```bash
npx eas build -p android --profile preview --local
```

### Generate Production AAB (for Google Play Store submission):
```bash
npx eas build -p android --profile production --local
```
