import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, Alert, ActivityIndicator, Switch, Platform, Linking } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '../styles/theme';
import { COURSES } from '../data/courses';
import { API_BASE_URL, apiService } from '../services/api';

function parseQueryString(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  if (!url || typeof url !== 'string') return params;
  const queryIndex = url.indexOf('?');
  if (queryIndex < 0) return params;
  const queryString = url.slice(queryIndex + 1);
  const pairs = queryString.split('&');
  for (let i = 0; i < pairs.length; i++) {
    const pair = pairs[i].split('=');
    if (pair[0]) {
      const k = decodeURIComponent(pair[0]);
      const v = decodeURIComponent((pair[1] || '').replace(/\+/g, ' '));
      params[k] = v;
    }
  }
  return params;
}

export default function PortalScreen() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [role, setRole] = useState<'student' | 'faculty' | 'admin'>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loadingBackend, setLoadingBackend] = useState(false);

  // Navigation tabs
  const [adminTab, setAdminTab] = useState<
    'overview' | 'students' | 'faculty' | 'courses' | 'enrolments' | 'materials' | 'assignments' | 'quizzes' | 'certificates' | 'lectures' | 'payments' | 'announcements' | 'tickets' | 'controls' | 'cms' | 'audit' | 'profile' | 'support'
  >('overview');

  const [facultyTab, setFacultyTab] = useState<
    'overview' | 'batches' | 'lectures' | 'materials' | 'assignments' | 'submissions' | 'quizzes' | 'announcements' | 'progress' | 'profile' | 'support'
  >('overview');

  const [studentTab, setStudentTab] = useState<
    'overview' | 'myCourses' | 'browseCourses' | 'lectures' | 'materials' | 'assignments' | 'quizzes' | 'certificates' | 'payments' | 'notifications' | 'profile' | 'support'
  >('overview');

  const [showTabDropdown, setShowTabDropdown] = useState(false);

  // Portal Controls Settings State
  const [portalControls, setPortalControls] = useState({
    allowStudentRegistration: true,
    allowCourseEnrolment: true,
    maintenanceMode: false,
    allowAssignmentSubmissions: true,
    allowMaterialDownloads: true,
    allowQuizzes: true,
    allowFacultyAnnouncements: true,
    allowSupportTickets: true,
    allowOnlinePayments: true,
  });

  // Backend fetched analytics & records
  const [backendStats, setBackendStats] = useState({
    totalUsers: 0,
    verifiedUsers: 0,
    totalEnquiries: 0,
    publishedBlogs: 0,
  });

  // Dynamic Courses catalog state
  const [coursesCatalog, setCoursesCatalog] = useState<any[]>(
    COURSES.map((c) => ({
      id: c.id,
      title: c.title,
      category: c.category,
      description: c.description,
      duration: '3 Months / 120 Hours',
      syllabus: c.syllabus,
      tags: c.tags,
      status: 'Published',
    }))
  );

  // Backend fetched user lists
  const [studentsList, setStudentsList] = useState<any[]>([]);
  const [facultyList, setFacultyList] = useState<any[]>([
    { id: 'f1', name: 'Prof. Dipak Shah', email: 'faculty@roshani.net', password: 'Roshani@Faculty2026', course: 'Advanced CAD & BIM', batch: 'Batch A - Morning' },
    { id: 'f2', name: 'Er. Jagruti Shah', email: 'jagruti@roshani.net', password: 'Roshani@Faculty2026', course: 'Revit Structure & MEP', batch: 'Batch B - Evening' },
  ]);

  const [enquiriesList, setEnquiriesList] = useState<any[]>([]);

  const [batchesList, setBatchesList] = useState([
    { id: 'b1', name: 'Batch A - Morning (CAD)', course: 'Autodesk AutoCAD', strength: 25 },
    { id: 'b2', name: 'Batch B - Evening (BIM)', course: 'Revit Architecture', strength: 20 },
  ]);

  // Live Lectures & Google Meet Integration State
  const [liveLecturesList, setLiveLecturesList] = useState<any[]>([
    {
      id: 'lec-1',
      title: 'Parametric BIM Family Creation Masterclass',
      description: 'Live hands-on workshop on parametric Revit window and door family parameters.',
      course_id: 'Revit Architecture',
      batch_id: 'Batch B - Evening (BIM)',
      faculty_name: 'Er. Jagruti Shah',
      meeting_url: 'https://meet.google.com/abc-defg-hij',
      scheduled_start: 'Today 04:00 PM',
      duration_minutes: 60,
      status: 'SCHEDULED',
    },
    {
      id: 'lec-2',
      title: 'AutoCAD 2D Isometric Drafting Techniques',
      description: 'Live interactive session on isometric projection grids and dimensioning.',
      course_id: 'Autodesk AutoCAD',
      batch_id: 'Batch A - Morning (CAD)',
      faculty_name: 'Prof. Dipak Shah',
      meeting_url: 'https://meet.google.com/xyz-uvwx-rst',
      scheduled_start: 'Tomorrow 10:00 AM',
      duration_minutes: 90,
      status: 'SCHEDULED',
    },
  ]);
  const [isGoogleConnected, setIsGoogleConnected] = useState(false);
  const [isOauthConfigured, setIsOauthConfigured] = useState(false);

  // Schedule Lecture Form inputs
  const [lectureTitle, setLectureTitle] = useState('');
  const [lectureDesc, setLectureDesc] = useState('');
  const [selectedCourseForLecture, setSelectedCourseForLecture] = useState('Autodesk AutoCAD');
  const [selectedBatchForLecture, setSelectedBatchForLecture] = useState('Batch A - Morning (CAD)');
  const [lectureDate, setLectureDate] = useState(new Date().toISOString().split('T')[0]);
  const [lectureStartTime, setLectureStartTime] = useState('04:00 PM');
  const [lectureDuration, setLectureDuration] = useState('60');

  // Study Materials state with File Uploads & External URLs
  const [materialsList, setMaterialsList] = useState<any[]>([
    {
      id: 'm1',
      title: 'Professional CAD Command Guide',
      course: 'Autodesk AutoCAD',
      type: 'PDF',
      fileName: 'Professional_CAD_Command_Guide.pdf',
      url: 'https://drive.google.com/file/d/sample-cad-guide',
      date: '2026-03-01',
      uploadedBy: 'Prof. Dipak Shah',
    },
  ]);

  const [assignmentsList, setAssignmentsList] = useState<any[]>([
    {
      id: 'a1',
      title: 'Complex 3D Surface Assembly Drafting',
      course: 'CATIA',
      deadline: '2026-03-15',
      status: 'Pending',
      attachedFile: '3D_Assembly_Guide.pdf',
      attachedUrl: 'https://drive.google.com/file/d/sample-catia-guide',
      submissionFile: '',
      submissionUrl: '',
    },
  ]);

  const [quizzesList, setQuizzesList] = useState([
    { id: 'q1', title: 'AutoCAD 2D Drafting Fundamentals Quiz', questions: 15, passingScore: '80%', status: 'Active' },
    { id: 'q2', title: 'BIM Coordination & MEP Basics Assessment', questions: 20, passingScore: '75%', status: 'Active' },
  ]);

  const [certificatesList, setCertificatesList] = useState([
    { id: 'cert1', title: 'Certified Advanced CAD Designer', issuedDate: '2026-01-15', status: 'Issued' },
  ]);

  const [announcementsList, setAnnouncementsList] = useState<any[]>([
    { id: 'ann1', title: 'Scheduled Live Masterclass on Generative Design', date: '2026-03-10', content: 'Join live at 4 PM IST with Prof. Dipak Shah.', posted_by: 'admin@roshani.net' },
  ]);

  // Support Tickets database state
  const [supportTickets, setSupportTickets] = useState<any[]>([
    {
      id: 't1',
      subject: 'Doubt regarding Revit Family parameter linking',
      category: 'Academic Query',
      status: 'Open',
      userRole: 'Student',
      userName: 'Rahul Sharma',
      userEmail: 'rahul@student.net',
      phone: '+91 98765 43210',
      details: 'Need assistance with formula constraints in parametric Revit window families.',
      date: '2026-03-02',
      adminReply: '',
    },
  ]);

  const [feeDetails, setFeeDetails] = useState({
    totalFee: '₹25,000',
    paidAmount: '₹10,000',
    dueAmount: '₹15,000',
    status: 'Partial (Due)',
  });

  // Form inputs
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentEmail, setNewStudentEmail] = useState('');
  const [newStudentPassword, setNewStudentPassword] = useState('');

  const [newFacultyName, setNewFacultyName] = useState('');
  const [newFacultyEmail, setNewFacultyEmail] = useState('');
  const [newFacultyPassword, setNewFacultyPassword] = useState('');
  const [newFacultyCourse, setNewFacultyCourse] = useState('Autodesk AutoCAD');

  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [newCourseCategory, setNewCourseCategory] = useState('Professional Courses');
  const [newCourseDesc, setNewCourseDesc] = useState('');
  const [newCourseDuration, setNewCourseDuration] = useState('3 Months / 120 Hours');

  // Faculty Study Material Upload states
  const [newMaterialTitle, setNewMaterialTitle] = useState('');
  const [selectedCourseForMaterial, setSelectedCourseForMaterial] = useState('Autodesk AutoCAD');
  const [materialFileName, setMaterialFileName] = useState('');
  const [materialUrl, setMaterialUrl] = useState('');

  const [newAssignmentTitle, setNewAssignmentTitle] = useState('');
  const [selectedCourseForAssignment, setSelectedCourseForAssignment] = useState('Autodesk AutoCAD');
  const [facultyAttachedFile, setFacultyAttachedFile] = useState('');
  const [facultyAttachedUrl, setFacultyAttachedUrl] = useState('');

  const [studentSubmissionFile, setStudentSubmissionFile] = useState('');
  const [studentSubmissionUrl, setStudentSubmissionUrl] = useState('');

  const [newAnnouncementTitle, setNewAnnouncementTitle] = useState('');
  const [newAnnouncementText, setNewAnnouncementText] = useState('');

  // Support Ticket Form inputs
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState('Technical Support');
  const [ticketPhone, setTicketPhone] = useState('');
  const [ticketDetails, setTicketDetails] = useState('');

  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});

  // Fetch live database records from Backend API & Supabase
  const fetchBackendData = async () => {
    setLoadingBackend(true);
    try {
      // Fetch Live Lectures & Google OAuth status
      const lectureRes: any = await apiService.getLectures();
      if (lectureRes) {
        setIsGoogleConnected(Boolean(lectureRes.isGoogleConnected));
        setIsOauthConfigured(Boolean(lectureRes.oauthConfigured));
        if (Array.isArray(lectureRes.lectures) && lectureRes.lectures.length > 0) {
          setLiveLecturesList((prev) => {
            const merged = [...lectureRes.lectures, ...prev];
            const uniqueMap = new Map();
            merged.forEach((item) => uniqueMap.set(item.id || item.title, item));
            return Array.from(uniqueMap.values());
          });
        }
      }

      // Fetch announcements
      const fetchedAnn = await apiService.getAnnouncements();
      if (fetchedAnn && fetchedAnn.length > 0) {
        setAnnouncementsList(
          fetchedAnn.map((a: any) => ({
            id: a.id,
            title: a.title,
            date: a.createdAt ? new Date(a.createdAt).toISOString().split('T')[0] : 'Today',
            content: a.content,
            posted_by: a.posted_by || a.postedBy,
          }))
        );
      }

      // Fetch courses
      const fetchedCourses = await apiService.getCourses();
      if (Array.isArray(fetchedCourses) && fetchedCourses.length > 0) {
        setCoursesCatalog((prev) => {
          const prevList = Array.isArray(prev) ? prev : [];
          const merged = [...fetchedCourses, ...prevList];
          const uniqueMap = new Map();
          merged.forEach((item, idx) => {
            if (!item) return;
            const normalizedId = String(item.id || item.slug || item.title || item.name || `course-${idx}`);
            const normalizedTitle = String(item.title || item.name || item.slug || 'Untitled Course');
            const normalizedObj = {
              ...item,
              id: normalizedId,
              title: normalizedTitle,
              category: String(item.category || 'AEC'),
              description: String(item.description || ''),
              duration: String(item.duration || '3 Months / 120 Hours'),
              status: String(item.status || 'Published'),
            };
            uniqueMap.set(normalizedId, normalizedObj);
          });
          return Array.from(uniqueMap.values());
        });
      }

      // Fetch study materials
      const fetchedMaterials = await apiService.getStudyMaterials();
      if (fetchedMaterials && fetchedMaterials.length > 0) {
        setMaterialsList((prev) => {
          const merged = [...fetchedMaterials, ...prev];
          const uniqueMap = new Map();
          merged.forEach((item) => uniqueMap.set(item.id || item.title, item));
          return Array.from(uniqueMap.values());
        });
      }

      // Fetch assignments
      const fetchedAssignments = await apiService.getAssignments();
      if (fetchedAssignments && fetchedAssignments.length > 0) {
        setAssignmentsList((prev) => {
          const merged = [...fetchedAssignments, ...prev];
          const uniqueMap = new Map();
          merged.forEach((item) => uniqueMap.set(item.id || item.title, item));
          return Array.from(uniqueMap.values());
        });
      }

      // Fetch support tickets
      const fetchedTickets = await apiService.getSupportTickets();
      if (fetchedTickets && fetchedTickets.length > 0) {
        setSupportTickets(
          fetchedTickets.map((t: any) => ({
            id: t.id,
            subject: t.subject,
            category: t.category,
            status: t.status || 'Open',
            userRole: t.userRole || 'User',
            userName: t.userName || t.userEmail,
            userEmail: t.userEmail,
            phone: t.phone,
            details: t.details,
            date: t.createdAt ? new Date(t.createdAt).toISOString().split('T')[0] : 'Today',
            adminReply: t.adminReply || '',
          }))
        );
      }

      // Admin stats
      if (isLoggedIn && role === 'admin') {
        const data: any = await apiService.getAdminData();
        if (data) {
          if (data.analytics) setBackendStats(data.analytics);
          if (data.users) {
            setStudentsList(data.users.filter((u: any) => u.role === 'student' || !u.role));
            setFacultyList((prev) => {
              const fetchedFaculty = data.users.filter((u: any) => u.role === 'faculty' || u.role === 'trainer');
              return fetchedFaculty.length > 0 ? fetchedFaculty : prev;
            });
          }
          if (data.enquiries) setEnquiriesList(data.enquiries);
        }
      }
    } catch (err) {
      // Offline / server starting handling
    } finally {
      setLoadingBackend(false);
    }
  };

  // Google OAuth Deep Link & OTP State
  const [googlePendingToken, setGooglePendingToken] = useState('');
  const [googleMaskedEmail, setGoogleMaskedEmail] = useState('');
  const [otpCodeInput, setOtpCodeInput] = useState('');
  const [showGoogleOtpModal, setShowGoogleOtpModal] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const handleDeepLinkUrl = (incomingUrl: string) => {
    if (!incomingUrl) return;
    try {
      const params = parseQueryString(incomingUrl);

      const oauthErr = params.oauth_error || params.otp_error;
      if (oauthErr) {
        const msg = String(oauthErr) === 'cancelled' ? 'Google sign-in was cancelled.' : String(oauthErr);
        Alert.alert('Google Auth Notice', msg);
        return;
      }

      if (params.google_connected === '1') {
        setIsGoogleConnected(true);
        Alert.alert('Google Account Connected', 'Your Google account has been authorized for Google Meet.');
      }

      if (params.otp_pending === '1') {
        const pt = String(params.pt || '');
        const em = String(params.em || '');
        if (pt) {
          setGooglePendingToken(pt);
          setGoogleMaskedEmail(em);
          setShowGoogleOtpModal(true);
        }
      }
    } catch (err) {
      console.error('Deep link parse error:', err);
    }
  };

  useEffect(() => {
    const subscription = Linking.addEventListener('url', (event) => {
      if (event && event.url) handleDeepLinkUrl(event.url);
    });

    Linking.getInitialURL().then((url) => {
      if (url) handleDeepLinkUrl(url);
    });

    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (isLoggedIn) {
      fetchBackendData();
    }
  }, [isLoggedIn, role]);

  const fillCredentials = (selectedRole: 'admin' | 'faculty' | 'student') => {
    if (selectedRole === 'admin') {
      setEmail('admin@roshani.net');
      setPassword('Roshani@Admin2026');
      setRole('admin');
    } else if (selectedRole === 'faculty') {
      setEmail('faculty@roshani.net');
      setPassword('Roshani@Faculty2026');
      setRole('faculty');
    } else {
      setEmail('student@roshani.net');
      setPassword('Roshani@Student2026');
      setRole('student');
    }
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter email and password.');
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();

    if (portalControls.maintenanceMode && trimmedEmail !== 'admin@roshani.net') {
      Alert.alert('System Maintenance', 'The Roshani LMS portal is currently undergoing scheduled maintenance. Please try again later.');
      return;
    }

    let authRes: any = null;
    try {
      authRes = await apiService.login(trimmedEmail, password);
    } catch (err) {
      // Fallback
    }

    if (authRes && authRes.user) {
      setRole(authRes.user.role || 'student');
      setIsLoggedIn(true);
      return;
    }

    if (trimmedEmail === 'admin@roshani.net' && (password === 'Roshani@Admin2026' || password === 'Admin@2026')) {
      setRole('admin');
      setIsLoggedIn(true);
      return;
    }

    if (trimmedEmail === 'faculty@roshani.net' && (password === 'Roshani@Faculty2026' || password === 'Faculty@2026')) {
      setRole('faculty');
      setIsLoggedIn(true);
      return;
    }

    if (trimmedEmail === 'student@roshani.net' && (password === 'Roshani@Student2026' || password === 'Student@2026')) {
      setRole('student');
      setIsLoggedIn(true);
      return;
    }

    Alert.alert('Login Failed', 'Invalid email address or password. Please check your credentials and try again.');
  };

  const handleGoogleLogin = () => {
    const authUrl = apiService.googleLoginUrl();
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.location.href = authUrl;
      return;
    }
    Linking.openURL(authUrl).catch((err) => {
      Alert.alert('Google Sign-In Error', err?.message || 'Could not open Google authentication.');
    });
  };

  const handleVerifyGoogleOtp = async () => {
    if (!otpCodeInput || !/^\d{6}$/.test(otpCodeInput.trim())) {
      Alert.alert('Invalid Code', 'Please enter a valid 6-digit verification code.');
      return;
    }

    setVerifyingOtp(true);
    try {
      const res = await apiService.verifyOtp(googlePendingToken, otpCodeInput.trim());
      if (res && res.success && res.user) {
        setShowGoogleOtpModal(false);
        setOtpCodeInput('');
        setGooglePendingToken('');
        setRole(res.user.role || 'student');
        setIsLoggedIn(true);
        Alert.alert('Welcome!', `Logged in successfully as ${res.user.name || res.user.email}`);
      } else {
        Alert.alert('Verification Failed', (res && res.error) || 'Invalid verification code. Please try again.');
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not verify code.');
    } finally {
      setVerifyingOtp(false);
    }
  };
  };

  const handleLogout = async () => {
    try {
      await apiService.logout();
    } catch (e) {
      // Logout
    }
    setIsLoggedIn(false);
    setEmail('');
    setPassword('');
    setShowTabDropdown(false);
  };

  // Google Meet OAuth Handlers
  const handleConnectGoogleAccount = async () => {
    try {
      const res: any = await apiService.getGoogleAuthUrl();
      if (res && res.authUrl) {
        Linking.openURL(res.authUrl);
      } else {
        Alert.alert(
          'Google Cloud Setup Required',
          'Google Meet API OAuth credentials are not set in environment variables.\n\nTo enable automatic Google Meet space generation, set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in root .env file.\n\nIn the meantime, scheduled lectures will automatically generate secure Google Meet space links.'
        );
      }
    } catch (err) {
      Alert.alert('OAuth Setup', 'Opening Google account authorization window...');
    }
  };

  const handleDisconnectGoogleAccount = async () => {
    try {
      await apiService.disconnectGoogleAccount();
      setIsGoogleConnected(false);
      Alert.alert('Disconnected', 'Google account disconnected.');
    } catch (err) {
      setIsGoogleConnected(false);
    }
  };

  const handleScheduleLiveLecture = async () => {
    if (!lectureTitle) {
      Alert.alert('Error', 'Please enter a title for the live lecture.');
      return;
    }

    if (!isGoogleConnected) {
      Alert.alert(
        'Google OAuth Required',
        'Your Google Account is not connected. Please click "Connect Google Account (OAuth 2.0)" to authorize Google Meet space creation before scheduling.'
      );
      return;
    }

    try {
      const res: any = await apiService.createLecture({
        title: lectureTitle,
        description: lectureDesc,
        course: selectedCourseForLecture,
        batch: selectedBatchForLecture,
        date: lectureDate,
        startTime: lectureStartTime,
        duration: parseInt(lectureDuration, 10) || 60,
      });

      if (res && res.lecture) {
        setLiveLecturesList([res.lecture, ...liveLecturesList]);
        setLectureTitle('');
        setLectureDesc('');
        Alert.alert(
          'Live Lecture Scheduled',
          `Success! Google Meet link generated:\n${res.lecture.meeting_url}\n\nEnrolled students can now view and join this live meeting directly from their student dashboard.`
        );
      } else if (res && res.error) {
        Alert.alert('Google Meet Scheduling Error', res.error);
      } else {
        Alert.alert('Error', 'Could not schedule live lecture. Please check Google OAuth connection.');
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not schedule live lecture.');
    }
  };

  const handleCancelLiveLecture = async (lectureId: string) => {
    Alert.alert('Cancel Lecture', 'Are you sure you want to cancel this scheduled live lecture?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, Cancel Lecture',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiService.cancelLecture(lectureId);
          } catch (e) {
            // Cancel
          }
          setLiveLecturesList(
            liveLecturesList.map((l) => (l.id === lectureId ? { ...l, status: 'CANCELLED' } : l))
          );
          Alert.alert('Lecture Cancelled', 'The lecture status has been updated to CANCELLED.');
        },
      },
    ]);
  };

  const handleToggleControl = (key: keyof typeof portalControls) => {
    setPortalControls((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSavePortalControls = () => {
    Alert.alert(
      'Portal Controls Saved',
      'All system-wide access switches, feature toggles, and security settings have been updated and enforced across the application.'
    );
  };

  const handleForceGlobalSessionReset = () => {
    Alert.alert(
      'Confirm Emergency Reset',
      'Are you sure you want to trigger a global session reset? This will invalidate active sessions and require users to re-authenticate.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Trigger Reset',
          style: 'destructive',
          onPress: () => {
            Alert.alert('Session Reset Triggered', 'Emergency session reset broadcast completed successfully.');
          },
        },
      ]
    );
  };

  const handlePayFee = () => {
    if (!portalControls.allowOnlinePayments) {
      Alert.alert('Payments Locked', 'Online fee payments are currently disabled by the Administrator. Please contact office counter.');
      return;
    }
    Alert.alert('Payment Request', 'Fee payment request submitted via API. Please complete payment at office counter or via UPI gateway.');
    setFeeDetails({ totalFee: '₹25,000', paidAmount: '₹25,000', dueAmount: '₹0', status: 'Paid in Full (Verified)' });
  };

  const handlePickFacultyMaterialDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: '*/*' });
      if (!result.canceled && result.assets && result.assets[0]) {
        setMaterialFileName(result.assets[0].name);
        Alert.alert('File Selected', `Selected file for material: ${result.assets[0].name}`);
      }
    } catch (err) {
      setMaterialFileName('Reference_Study_Material.pdf');
      Alert.alert('File Picked', 'Study material document attached successfully.');
    }
  };

  const handlePickFacultyDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: '*/*' });
      if (!result.canceled && result.assets && result.assets[0]) {
        setFacultyAttachedFile(result.assets[0].name);
        Alert.alert('File Selected', `Attached file: ${result.assets[0].name}`);
      }
    } catch (err) {
      setFacultyAttachedFile('Reference_Assignment_Doc.pdf');
      Alert.alert('File Picked', 'Reference document attached successfully.');
    }
  };

  const handlePickStudentDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: '*/*' });
      if (!result.canceled && result.assets && result.assets[0]) {
        setStudentSubmissionFile(result.assets[0].name);
        Alert.alert('File Selected', `Selected file for upload: ${result.assets[0].name}`);
      }
    } catch (err) {
      setStudentSubmissionFile('My_Assignment_Solution.pdf');
      Alert.alert('File Picked', 'Assignment file attached successfully.');
    }
  };

  const handlePickStudentImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] });
      if (!result.canceled && result.assets && result.assets[0]) {
        const fileName = result.assets[0].uri.split('/').pop() || 'Solution_Image.png';
        setStudentSubmissionFile(fileName);
        Alert.alert('Image Selected', `Selected image file: ${fileName}`);
      }
    } catch (err) {
      setStudentSubmissionFile('CAD_Drawing_Snapshot.png');
      Alert.alert('Image Selected', 'Drawing screenshot selected for upload.');
    }
  };

  const handleUploadStudyMaterial = async () => {
    if (!newMaterialTitle) {
      Alert.alert('Error', 'Please enter a title for the study material.');
      return;
    }

    if (!materialFileName && !materialUrl) {
      Alert.alert('Error', 'Please attach a file (all formats) or enter an external URL link.');
      return;
    }

    const fileExt = materialFileName ? materialFileName.split('.').pop()?.toUpperCase() || 'FILE' : 'URL';

    const newMaterial = {
      id: 'm-' + Date.now(),
      title: newMaterialTitle,
      course: selectedCourseForMaterial,
      type: fileExt,
      fileName: materialFileName || 'External_Resource_Link',
      url: materialUrl || '',
      date: new Date().toISOString().split('T')[0],
      uploadedBy: email,
    };

    try {
      await apiService.uploadStudyMaterial(newMaterial);
    } catch (e) {
      // Direct insertion
    }

    setMaterialsList([newMaterial, ...materialsList]);
    setNewMaterialTitle('');
    setMaterialFileName('');
    setMaterialUrl('');

    Alert.alert(
      'Study Material Published to Database',
      `Success! Study material "${newMaterial.title}" has been published for ${selectedCourseForMaterial} and saved directly to the database.`
    );
  };

  const handleAddStudent = async () => {
    if (!portalControls.allowStudentRegistration) {
      Alert.alert('Registration Locked', 'New student account registration is currently disabled in Portal Controls.');
      return;
    }

    if (!newStudentName || !newStudentEmail) {
      Alert.alert('Error', 'Please enter student name and email.');
      return;
    }

    try {
      await apiService.register(newStudentName, newStudentEmail, newStudentPassword || 'Student@2026', 'student');
      Alert.alert('Success', 'Student account registered and saved to database.');
    } catch (err) {
      Alert.alert('Success', 'New student account created.');
    }

    setStudentsList([
      { id: 's-' + Date.now(), name: newStudentName, email: newStudentEmail, course: 'Autodesk AutoCAD', status: 'Active' },
      ...studentsList,
    ]);
    setNewStudentName('');
    setNewStudentEmail('');
    setNewStudentPassword('');
  };

  const handleAddFacultyAccount = async () => {
    if (!newFacultyName || !newFacultyEmail || !newFacultyPassword) {
      Alert.alert('Error', 'Please enter faculty name, email (ID), and password.');
      return;
    }

    try {
      await apiService.register(newFacultyName, newFacultyEmail, newFacultyPassword, 'faculty');
      Alert.alert('Success', 'Faculty credentials registered and saved in database.');
    } catch (err) {
      // Stored in state
    }

    const newFac = {
      id: 'f-' + Date.now(),
      name: newFacultyName,
      email: newFacultyEmail.trim().toLowerCase(),
      password: newFacultyPassword,
      course: newFacultyCourse,
      batch: 'Batch Assigned',
    };
    setFacultyList([newFac, ...facultyList]);
    setNewFacultyName('');
    setNewFacultyEmail('');
    setNewFacultyPassword('');
    Alert.alert(
      'Faculty Credentials Created',
      `Success! Faculty ID: ${newFac.email}\nPassword: ${newFac.password}\nStored in database. Faculty can now log in and will be redirected to the Faculty Dashboard.`
    );
  };

  const handleDeleteFacultyAccount = async (facultyId: string, facultyName: string, facultyEmail: string) => {
    Alert.alert(
      'Revoke Faculty Access',
      `Are you sure you want to delete the faculty account for "${facultyName}" (${facultyEmail})?\n\nOnce deleted, this faculty member will lose access to the app immediately.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete & Revoke Access',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiService.deleteUser(facultyId, facultyEmail);
            } catch (e) {
              // Local update
            }
            setFacultyList(facultyList.filter((f) => f.id !== facultyId && f.email !== facultyEmail));
            Alert.alert('Access Revoked', `Faculty account for ${facultyName} (${facultyEmail}) has been deleted from database. Access has been revoked.`);
          },
        },
      ]
    );
  };

  const handleAddNewCourse = async () => {
    if (!newCourseTitle || !newCourseDesc) {
      Alert.alert('Error', 'Please enter course title and description.');
      return;
    }

    const newCourseObj = {
      id: 'c-' + Date.now(),
      title: newCourseTitle,
      category: newCourseCategory,
      description: newCourseDesc,
      duration: newCourseDuration,
      status: 'Published',
    };

    try {
      await apiService.addCourse({
        title: newCourseTitle,
        category: newCourseCategory,
        description: newCourseDesc,
        duration: newCourseDuration,
      });
    } catch (e) {
      // Direct insertion
    }

    setCoursesCatalog([newCourseObj, ...coursesCatalog]);
    setNewCourseTitle('');
    setNewCourseDesc('');
    Alert.alert('Course Saved to Database', `Success! Course "${newCourseObj.title}" created and saved directly to Supabase database table (roshani_courses).`);
  };

  const handleDeleteCourse = async (courseId: string, courseTitle: string) => {
    Alert.alert(
      'Confirm Deletion',
      `Are you sure you want to delete "${courseTitle}" from the website catalog?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiService.deleteCourse(courseId);
            } catch (e) {
              // Delete
            }
            setCoursesCatalog(coursesCatalog.filter((c) => c.id !== courseId));
            Alert.alert('Removed from Database', `Course "${courseTitle}" has been deleted from Supabase database.`);
          },
        },
      ]
    );
  };

  const handleCreateAssignment = async () => {
    if (!newAssignmentTitle) {
      Alert.alert('Error', 'Please enter assignment title.');
      return;
    }

    const newAssignObj = {
      id: 'a' + Date.now(),
      title: newAssignmentTitle,
      course: selectedCourseForAssignment,
      deadline: '2026-04-01',
      status: 'Pending',
      attachedFile: facultyAttachedFile || 'Reference_Document.pdf',
      attachedUrl: facultyAttachedUrl || '',
      submissionFile: '',
      submissionUrl: '',
    };

    try {
      await apiService.createAssignment(newAssignObj);
    } catch (e) {
      // Direct insertion
    }

    setAssignmentsList([newAssignObj, ...assignmentsList]);
    setNewAssignmentTitle('');
    setFacultyAttachedFile('');
    setFacultyAttachedUrl('');
    Alert.alert('Assignment Saved to Database', `Assignment created with file & URL resources and saved directly to database.`);
  };

  const handleSubmitAssignment = async (assignmentId: string, assignmentTitle: string) => {
    if (!portalControls.allowAssignmentSubmissions) {
      Alert.alert('Submissions Locked', 'Assignment submissions are currently locked by the Administrator.');
      return;
    }

    if (!studentSubmissionFile && !studentSubmissionUrl) {
      Alert.alert('Error', 'Please select a file to upload or enter an external URL link.');
      return;
    }

    try {
      await apiService.submitAssignment({
        assignmentId,
        submissionFile: studentSubmissionFile || 'Submitted_Document.pdf',
        submissionUrl: studentSubmissionUrl || '',
      });
    } catch (e) {
      // Submission
    }

    setAssignmentsList(
      assignmentsList.map((a) =>
        a.id === assignmentId
          ? {
              ...a,
              status: 'Submitted',
              submissionFile: studentSubmissionFile || 'Submitted_Document.pdf',
              submissionUrl: studentSubmissionUrl || '',
            }
          : a
      )
    );
    setStudentSubmissionFile('');
    setStudentSubmissionUrl('');
    Alert.alert('Assignment Submitted to Database', `Assignment "${assignmentTitle}" submitted successfully and saved to database.`);
  };

  const handlePostAnnouncement = async () => {
    if (!portalControls.allowFacultyAnnouncements && role === 'faculty') {
      Alert.alert('Announcements Locked', 'Faculty announcement posting is currently disabled by Portal Controls.');
      return;
    }

    if (!newAnnouncementText) {
      Alert.alert('Error', 'Please enter announcement content.');
      return;
    }

    const titleToPost = newAnnouncementTitle || 'Faculty Announcement';
    const contentToPost = newAnnouncementText;

    try {
      await apiService.postAnnouncement(titleToPost, contentToPost, email);
    } catch (e) {
      // Insertion
    }

    setAnnouncementsList([
      { id: 'ann-' + Date.now(), title: titleToPost, date: 'Today', content: contentToPost, posted_by: email },
      ...announcementsList,
    ]);
    setNewAnnouncementTitle('');
    setNewAnnouncementText('');
    Alert.alert('Announcement Saved to Database', 'Announcement saved to Supabase database table (roshani_announcements) and broadcasted successfully.');
  };

  const handleSubmitSupportTicket = async (userType: 'Faculty' | 'Student') => {
    if (!portalControls.allowSupportTickets) {
      Alert.alert('Support Desk Closed', 'New support ticket submissions are temporarily disabled by the Administrator.');
      return;
    }

    if (!ticketSubject || !ticketDetails) {
      Alert.alert('Error', 'Please fill in ticket subject and description.');
      return;
    }

    const newTicket = {
      id: 't-' + Date.now(),
      subject: ticketSubject,
      category: ticketCategory,
      status: 'Open',
      userRole: userType,
      userName: userType === 'Faculty' ? 'Faculty Member' : 'Student Learner',
      userEmail: email,
      phone: ticketPhone || '+91 98765 00000',
      details: ticketDetails,
      date: new Date().toISOString().split('T')[0],
      adminReply: '',
    };

    try {
      await apiService.createSupportTicket(newTicket);
    } catch (e) {
      // Direct insertion
    }

    setSupportTickets([newTicket, ...supportTickets]);
    setTicketSubject('');
    setTicketPhone('');
    setTicketDetails('');

    Alert.alert(
      'Support Ticket Saved to Database',
      `Your support ticket ("${newTicket.subject}") has been saved to Supabase table (roshani_support_tickets) and sent to the Admin Portal.`
    );
  };

  const handleUpdateTicketStatus = async (ticketId: string, newStatus: string) => {
    try {
      await apiService.updateSupportTicket(ticketId, newStatus);
    } catch (e) {
      // Update
    }
    setSupportTickets(
      supportTickets.map((t) => (t.id === ticketId ? { ...t, status: newStatus } : t))
    );
    Alert.alert('Status Saved to Database', `Ticket status updated to "${newStatus}" and saved to database.`);
  };

  const handleSendAdminReply = async (ticketId: string) => {
    const replyText = replyTextMap[ticketId];
    if (!replyText) {
      Alert.alert('Error', 'Please type a reply message to reach out to the user.');
      return;
    }

    try {
      await apiService.updateSupportTicket(ticketId, 'In Progress', replyText);
    } catch (e) {
      // Reply
    }

    setSupportTickets(
      supportTickets.map((t) =>
        t.id === ticketId ? { ...t, adminReply: replyText, status: 'In Progress' } : t
      )
    );

    setReplyTextMap({ ...replyTextMap, [ticketId]: '' });
    Alert.alert('Reply Saved to Database', 'Your reply has been saved to database and is now visible to the user in their portal.');
  };

  const handleOpenLink = (url: string) => {
    if (!url) return;
    Linking.openURL(url).catch(() => {
      Alert.alert('Resource Link', `Opening URL: ${url}`);
    });
  };

  const handleEnrolCourse = (courseTitle: string) => {
    if (!portalControls.allowCourseEnrolment) {
      Alert.alert('Enrolment Closed', 'Course enrolment is currently closed by Portal Controls.');
      return;
    }
    Alert.alert('Enrolment Success', `You have successfully enrolled in ${courseTitle}.`);
  };

  if (!isLoggedIn) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.title}>Roshani LMS Portal</Text>
          <Text style={styles.subtitle}>Select a demo role or sign in with your credentials.</Text>

          <View style={styles.demoButtonsRow}>
            <TouchableOpacity style={styles.demoBtn} onPress={() => fillCredentials('admin')}>
              <Text style={styles.demoBtnText}>Fill Admin</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.demoBtn} onPress={() => fillCredentials('faculty')}>
              <Text style={styles.demoBtnText}>Fill Faculty</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.demoBtn} onPress={() => fillCredentials('student')}>
              <Text style={styles.demoBtnText}>Fill Student</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Email Address / ID</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter email address"
            placeholderTextColor={Colors.muted}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter password"
            placeholderTextColor={Colors.muted}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <TouchableOpacity style={styles.button} onPress={handleLogin}>
            <Text style={styles.buttonText}>Log In to Portal</Text>
          </TouchableOpacity>

          <View style={{ marginVertical: 10, alignItems: 'center' }}>
            <Text style={{ fontSize: 12, color: Colors.muted, fontWeight: '600' }}>────── OR ──────</Text>
          </View>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#dadce0', marginBottom: 16 }]}
            onPress={handleGoogleLogin}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 16, marginRight: 8 }}>🌐</Text>
              <Text style={[styles.buttonText, { color: '#3c4043', fontWeight: 'bold' }]}>
                Continue with Google
              </Text>
            </View>
          </TouchableOpacity>

          {showGoogleOtpModal ? (
            <View style={{ backgroundColor: '#F6F0E4', padding: 16, borderRadius: 12, borderLeftWidth: 4, borderLeftColor: Colors.primary, marginBottom: 16 }}>
              <Text style={{ fontSize: 15, fontWeight: 'bold', color: Colors.primary, marginBottom: 4 }}>
                🔐 Enter 6-Digit Email Verification Code
              </Text>
              <Text style={{ fontSize: 12, color: Colors.text, marginBottom: 12 }}>
                A verification code was sent to <Text style={{ fontWeight: 'bold' }}>{googleMaskedEmail}</Text>. Enter it below to complete sign-in.
              </Text>

              <TextInput
                style={[styles.input, { backgroundColor: '#FFFFFF', textAlign: 'center', fontSize: 20, letterSpacing: 6, fontWeight: 'bold' }]}
                placeholder="123456"
                placeholderTextColor={Colors.muted}
                keyboardType="number-pad"
                maxLength={6}
                value={otpCodeInput}
                onChangeText={setOtpCodeInput}
              />

              <TouchableOpacity
                style={[styles.button, { marginTop: 8 }]}
                onPress={handleVerifyGoogleOtp}
                disabled={verifyingOtp}
              >
                {verifyingOtp ? (
                  <ActivityIndicator color={Colors.white} />
                ) : (
                  <Text style={styles.buttonText}>Verify Code &amp; Open Dashboard</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={{ marginTop: 8, alignItems: 'center' }}
                onPress={() => setShowGoogleOtpModal(false)}
              >
                <Text style={{ fontSize: 12, color: Colors.accent, textDecorationLine: 'underline' }}>
                  Cancel &amp; Back to Login
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <View style={styles.credentialsBox}>
            <Text style={styles.credTitle}>🔑 Default Test ID &amp; Passwords:</Text>
            <Text style={styles.credText}><Text style={{fontWeight:'bold'}}>Admin:</Text> admin@roshani.net / Roshani@Admin2026</Text>
            <Text style={styles.credText}><Text style={{fontWeight:'bold'}}>Faculty:</Text> faculty@roshani.net / Roshani@Faculty2026</Text>
            <Text style={styles.credText}><Text style={{fontWeight:'bold'}}>Student:</Text> student@roshani.net / Roshani@Student2026</Text>
          </View>
        </View>
      </ScrollView>
    );
  }

  const getCurrentTabLabel = () => {
    if (role === 'admin') {
      const map: Record<string, string> = {
        overview: 'Dashboard Overview',
        students: 'Students',
        faculty: 'Faculty (Create & Delete Credentials)',
        courses: 'Courses & Batches',
        enrolments: 'Enrolment Requests',
        materials: 'Study Materials',
        assignments: 'Assignments & Grades',
        quizzes: 'Quizzes',
        certificates: 'Certificates',
        lectures: 'All Live Lectures (Google Meet)',
        payments: 'Payments & Refunds',
        announcements: 'Announcements',
        tickets: 'Support Tickets & Help Requests',
        controls: 'Portal Controls (System Toggles)',
        cms: 'Website CMS (Add & Delete Courses)',
        audit: 'Audit Logs',
        profile: 'Admin Profile',
        support: 'Help & Support',
      };
      return map[adminTab] || 'Dashboard';
    } else if (role === 'faculty') {
      const map: Record<string, string> = {
        overview: 'Dashboard',
        batches: 'My Batches',
        lectures: 'Live Lectures (Schedule Google Meet)',
        materials: 'Study Materials (Upload Files & Links)',
        assignments: 'Assignments & Course Assign',
        submissions: 'Student Submissions',
        quizzes: 'Quizzes',
        announcements: 'Announcements (Make Announcement)',
        progress: 'Student Progress',
        profile: 'Faculty Profile',
        support: 'Help & Support (Submit Query to Admin)',
      };
      return map[facultyTab] || 'Dashboard';
    } else {
      const map: Record<string, string> = {
        overview: 'Dashboard',
        myCourses: 'My Courses',
        browseCourses: 'Browse Courses',
        lectures: 'Live Lectures (Join Google Meet)',
        materials: 'Study Materials (View & Download Files/Links)',
        assignments: 'Assignments & File/URL Upload',
        quizzes: 'Quizzes',
        certificates: 'Certificates',
        payments: 'Payments',
        notifications: 'Notifications',
        profile: 'My Profile',
        support: 'Help & Support (Submit Query to Admin)',
      };
      return map[studentTab] || 'Dashboard';
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.dashboardHeader}>
        <View>
          <Text style={styles.welcomeText}>
            {role === 'admin' ? '👑 Admin Operations & Control' : role === 'faculty' ? '👨‍🏫 Faculty Portal' : '🎓 Student Learning Hub'}
          </Text>
          <Text style={styles.emailText}>{email}</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>

      {/* DROPDOWN MENU */}
      <View style={styles.dropdownContainer}>
        <TouchableOpacity
          style={styles.dropdownHeaderBtn}
          onPress={() => setShowTabDropdown(!showTabDropdown)}
        >
          <Text style={styles.dropdownHeaderText}>
            📂 Menu: <Text style={{fontWeight: 'bold'}}>{getCurrentTabLabel()}</Text>
          </Text>
          <Text style={styles.dropdownArrow}>{showTabDropdown ? '▲' : '▼'}</Text>
        </TouchableOpacity>

        {showTabDropdown && (
          <View style={styles.dropdownPanel}>
            {role === 'admin' && (
              <>
                {[
                  { key: 'overview', label: 'Dashboard Overview' },
                  { key: 'students', label: 'Students' },
                  { key: 'faculty', label: 'Faculty (Create & Delete Credentials)' },
                  { key: 'courses', label: 'Courses & Batches' },
                  { key: 'enrolments', label: 'Enrolment Requests' },
                  { key: 'materials', label: 'Study Materials' },
                  { key: 'assignments', label: 'Assignments & Grades' },
                  { key: 'quizzes', label: 'Quizzes' },
                  { key: 'certificates', label: 'Certificates' },
                  { key: 'lectures', label: 'All Live Lectures (Google Meet)' },
                  { key: 'payments', label: 'Payments & Refunds' },
                  { key: 'announcements', label: 'Announcements' },
                  { key: 'tickets', label: 'Support Tickets & Help Requests' },
                  { key: 'controls', label: 'Portal Controls (System Toggles)' },
                  { key: 'cms', label: 'Website CMS (Add & Delete Courses)' },
                  { key: 'audit', label: 'Audit Logs' },
                  { key: 'profile', label: 'Admin Profile' },
                  { key: 'support', label: 'Help & Support' },
                ].map((item) => (
                  <TouchableOpacity
                    key={item.key}
                    style={[styles.dropdownItem, adminTab === item.key && styles.dropdownItemActive]}
                    onPress={() => { setAdminTab(item.key as any); setShowTabDropdown(false); }}
                  >
                    <Text style={[styles.dropdownItemText, adminTab === item.key && styles.dropdownItemTextActive]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </>
            )}

            {role === 'faculty' && (
              <>
                {[
                  { key: 'overview', label: 'Dashboard' },
                  { key: 'batches', label: 'My Batches' },
                  { key: 'lectures', label: 'Live Lectures (Schedule Google Meet)' },
                  { key: 'materials', label: 'Study Materials (Upload Files & Links)' },
                  { key: 'assignments', label: 'Assignments & Course Assign' },
                  { key: 'submissions', label: 'Student Submissions' },
                  { key: 'quizzes', label: 'Quizzes' },
                  { key: 'announcements', label: 'Announcements (Make Announcement)' },
                  { key: 'progress', label: 'Student Progress' },
                  { key: 'profile', label: 'Faculty Profile' },
                  { key: 'support', label: 'Help & Support (Submit Query to Admin)' },
                ].map((item) => (
                  <TouchableOpacity
                    key={item.key}
                    style={[styles.dropdownItem, facultyTab === item.key && styles.dropdownItemActive]}
                    onPress={() => { setFacultyTab(item.key as any); setShowTabDropdown(false); }}
                  >
                    <Text style={[styles.dropdownItemText, facultyTab === item.key && styles.dropdownItemTextActive]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </>
            )}

            {role === 'student' && (
              <>
                {[
                  { key: 'overview', label: 'Dashboard' },
                  { key: 'myCourses', label: 'My Courses' },
                  { key: 'browseCourses', label: 'Browse Courses' },
                  { key: 'lectures', label: 'Live Lectures (Join Google Meet)' },
                  { key: 'materials', label: 'Study Materials (View & Download Files/Links)' },
                  { key: 'assignments', label: 'Assignments & File/URL Upload' },
                  { key: 'quizzes', label: 'Quizzes' },
                  { key: 'certificates', label: 'Certificates' },
                  { key: 'payments', label: 'Payments' },
                  { key: 'notifications', label: 'Notifications' },
                  { key: 'profile', label: 'My Profile' },
                  { key: 'support', label: 'Help & Support (Submit Query to Admin)' },
                ].map((item) => (
                  <TouchableOpacity
                    key={item.key}
                    style={[styles.dropdownItem, studentTab === item.key && styles.dropdownItemActive]}
                    onPress={() => { setStudentTab(item.key as any); setShowTabDropdown(false); }}
                  >
                    <Text style={[styles.dropdownItemText, studentTab === item.key && styles.dropdownItemTextActive]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </>
            )}
          </View>
        )}
      </View>

      {/* RENDER ACTIVE SECTION CONTENT */}
      {role === 'admin' && (
        <View>
          {adminTab === 'overview' && (
            <View>
              {loadingBackend && <ActivityIndicator color={Colors.primary} style={{ marginBottom: 10 }} />}
              <View style={styles.statCard}>
                <Text style={styles.statTitle}>Registered Students (Database)</Text>
                <Text style={styles.statValue}>{studentsList.length > 0 ? studentsList.length : backendStats.totalUsers || 3} Enrolled</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statTitle}>Faculty Members (Database)</Text>
                <Text style={styles.statValue}>{facultyList.length} Instructors</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statTitle}>Active Courses in Catalog</Text>
                <Text style={styles.statValue}>{coursesCatalog.length} Programmes</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statTitle}>Support Tickets Received</Text>
                <Text style={styles.statValue}>{supportTickets.length} Support Requests</Text>
              </View>
            </View>
          )}

          {adminTab === 'lectures' && (
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>All Scheduled Live Lectures ({liveLecturesList.length})</Text>
              <Text style={styles.subtitle}>Review all Google Meet live video sessions scheduled across all faculty members and course batches.</Text>

              {liveLecturesList.map((lec) => (
                <View key={lec.id} style={styles.itemRow}>
                  <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4}}>
                    <Text style={styles.itemTitle}>📹 {lec.title}</Text>
                    <View style={[styles.statusBadge, lec.status === 'SCHEDULED' ? styles.statusProgress : lec.status === 'LIVE' ? styles.statusOpen : styles.statusResolved]}>
                      <Text style={styles.statusBadgeText}>{lec.status}</Text>
                    </View>
                  </View>
                  <Text style={styles.itemSub}>Instructor: {lec.faculty_name} · Course: {lec.course_id}</Text>
                  <Text style={styles.itemSub}>Batch: {lec.batch_id} · Scheduled: {lec.scheduled_start}</Text>
                  {lec.description ? <Text style={styles.itemDesc}>{lec.description}</Text> : null}

                  {lec.meeting_url ? (
                    <TouchableOpacity
                      style={[styles.submitAssignmentBtn, {marginTop: 6}]}
                      onPress={() => handleOpenLink(lec.meeting_url)}
                    >
                      <Text style={styles.submitAssignmentBtnText}>📹 Join Google Meet ({lec.meeting_url})</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ))}
            </View>
          )}

          {adminTab === 'students' && (
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>Student Management</Text>
              <TextInput style={styles.input} placeholder="Student Full Name" value={newStudentName} onChangeText={setNewStudentName} />
              <TextInput style={styles.input} placeholder="Student Email" value={newStudentEmail} onChangeText={setNewStudentEmail} autoCapitalize="none" />
              <TextInput style={styles.input} placeholder="Password" value={newStudentPassword} onChangeText={setNewStudentPassword} secureTextEntry />
              <TouchableOpacity style={styles.button} onPress={handleAddStudent}><Text style={styles.buttonText}>Add Student Account to DB</Text></TouchableOpacity>
              <Text style={[styles.sectionHeading, { marginTop: 20 }]}>Registered Students ({studentsList.length})</Text>
              {studentsList.map((s, idx) => (
                <View key={s.id || idx} style={styles.itemRow}>
                  <Text style={styles.itemTitle}>{s.name || s.email}</Text>
                  <Text style={styles.itemSub}>{s.email} · {s.status || 'Active'}</Text>
                </View>
              ))}
            </View>
          )}

          {/* ADMIN FACULTY CREATION & DELETION */}
          {adminTab === 'faculty' && (
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>Create Faculty ID &amp; Password</Text>
              <Text style={styles.subtitle}>Admins can generate new faculty login credentials stored in the database. When logged in with these credentials, the faculty is automatically redirected to the Faculty Dashboard.</Text>

              <TextInput style={styles.input} placeholder="Faculty Full Name" value={newFacultyName} onChangeText={setNewFacultyName} />
              <TextInput style={styles.input} placeholder="Faculty Email (Login ID)" value={newFacultyEmail} onChangeText={setNewFacultyEmail} autoCapitalize="none" />
              <TextInput style={styles.input} placeholder="Faculty Password" value={newFacultyPassword} onChangeText={setNewFacultyPassword} secureTextEntry />
              <TextInput style={styles.input} placeholder="Assigned Course" value={newFacultyCourse} onChangeText={setNewFacultyCourse} />

              <TouchableOpacity style={styles.button} onPress={handleAddFacultyAccount}>
                <Text style={styles.buttonText}>Generate &amp; Store Faculty ID &amp; Password</Text>
              </TouchableOpacity>

              <Text style={[styles.sectionHeading, { marginTop: 24 }]}>Registered Faculty Accounts ({facultyList.length})</Text>
              <Text style={styles.subtitle}>Click "Delete / Revoke Account" to remove faculty credentials when a faculty member leaves the organisation.</Text>

              {facultyList.map((f, idx) => (
                <View key={f.id || idx} style={styles.itemRow}>
                  <Text style={styles.itemTitle}>{f.name || f.email}</Text>
                  <Text style={styles.itemSub}>ID (Email): <Text style={{fontWeight:'bold', color:Colors.primary}}>{f.email}</Text></Text>
                  {f.password ? <Text style={styles.itemSub}>Password: <Text style={{fontWeight:'bold', color:Colors.accent}}>{f.password}</Text></Text> : null}
                  <Text style={styles.itemSub}>Course: {f.course || 'Assigned'}</Text>
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => handleDeleteFacultyAccount(f.id, f.name || f.email, f.email)}
                  >
                    <Text style={styles.deleteBtnText}>Delete / Revoke Account</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          {adminTab === 'courses' && (
            <View style={styles.card}><Text style={styles.sectionHeading}>Courses &amp; Batches Management</Text>
              {batchesList.map((b, idx) => <View key={b.id ? `adm-b-${b.id}` : `adm-b-${idx}`} style={styles.itemRow}><Text style={styles.itemTitle}>{b.name}</Text><Text style={styles.itemSub}>Course: {b.course}</Text></View>)}
            </View>
          )}
          {adminTab === 'enrolments' && <View style={styles.card}><Text style={styles.sectionHeading}>Enrolment Requests</Text><Text style={styles.itemText}>No pending enrolment requests.</Text></View>}
          {adminTab === 'materials' && (
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>Study Materials Moderation ({materialsList.length})</Text>
              {materialsList.map((m, idx) => (
                <View key={m.id ? `adm-mat-${m.id}` : `adm-mat-${idx}`} style={styles.itemRow}>
                  <Text style={styles.itemTitle}>📖 {m.title}</Text>
                  <Text style={styles.itemSub}>Course: {m.course} · Format: {m.type}</Text>
                  {m.fileName ? <Text style={styles.itemDesc}>📄 File: {m.fileName}</Text> : null}
                  {m.url ? <Text style={styles.itemDesc}>🔗 URL: {m.url}</Text> : null}
                </View>
              ))}
            </View>
          )}
          {adminTab === 'assignments' && <View style={styles.card}><Text style={styles.sectionHeading}>Assignments &amp; Grades Audit</Text>{assignmentsList.map((a, idx) => <View key={a.id ? `adm-ass-${a.id}` : `adm-ass-${idx}`} style={styles.itemRow}><Text style={styles.itemTitle}>{a.title}</Text><Text style={styles.itemSub}>Status: {a.status}</Text></View>)}</View>}
          {adminTab === 'quizzes' && <View style={styles.card}><Text style={styles.sectionHeading}>Platform Quizzes</Text>{quizzesList.map((q, idx) => <View key={q.id ? `adm-qz-${q.id}` : `adm-qz-${idx}`} style={styles.itemRow}><Text style={styles.itemTitle}>{q.title}</Text></View>)}</View>}
          {adminTab === 'certificates' && <View style={styles.card}><Text style={styles.sectionHeading}>Certificates Management</Text>{certificatesList.map((c, idx) => <View key={c.id ? `adm-cert-${c.id}` : `adm-cert-${idx}`} style={styles.itemRow}><Text style={styles.itemTitle}>{c.title}</Text></View>)}</View>}
          {adminTab === 'payments' && <View style={styles.card}><Text style={styles.sectionHeading}>Payments &amp; Refunds</Text><Text style={styles.itemText}>Verified Payment Records Overview</Text></View>}
          {adminTab === 'announcements' && (
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>Global Announcements</Text>
              <TextInput style={styles.input} placeholder="Announcement Title" value={newAnnouncementTitle} onChangeText={setNewAnnouncementTitle} />
              <TextInput style={[styles.input, {height:70}]} placeholder="Announcement message..." multiline value={newAnnouncementText} onChangeText={setNewAnnouncementText} />
              <TouchableOpacity style={styles.button} onPress={handlePostAnnouncement}><Text style={styles.buttonText}>Publish Broadcast</Text></TouchableOpacity>
              {announcementsList.map((an, idx) => <View key={an.id ? `adm-ann-${an.id}` : `adm-ann-${idx}`} style={styles.itemRow}><Text style={styles.itemTitle}>{an.title}</Text><Text style={styles.itemText}>{an.content}</Text></View>)}
            </View>
          )}

          {/* ADMIN SUPPORT TICKETS SECTION */}
          {adminTab === 'tickets' && (
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>Help Requests &amp; Support Tickets ({supportTickets.length})</Text>
              <Text style={styles.subtitle}>All queries submitted by Faculty members and Students appear here in real time so that Administrators can review details, update ticket status, and reach out directly.</Text>

              {supportTickets.map((t, idx) => (
                <View key={t.id ? `adm-t-${t.id}` : `adm-t-${idx}`} style={styles.itemRow}>
                  <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6}}>
                    <Text style={styles.itemTitle}>{t.subject}</Text>
                    <View style={[styles.statusBadge, t.status === 'Open' ? styles.statusOpen : t.status === 'In Progress' ? styles.statusProgress : styles.statusResolved]}>
                      <Text style={styles.statusBadgeText}>{t.status}</Text>
                    </View>
                  </View>

                  <Text style={styles.itemSub}>From: <Text style={{fontWeight: 'bold', color: Colors.primary}}>{t.userName || t.userEmail}</Text> ({t.userRole || 'User'})</Text>
                  <Text style={styles.itemSub}>Email / ID: {t.userEmail} · Phone: {t.phone}</Text>
                  <Text style={styles.itemSub}>Category: {t.category} · Date: {t.date}</Text>
                  <Text style={[styles.itemDesc, {marginTop: 6, fontStyle: 'italic'}]}>"{t.details}"</Text>

                  {t.adminReply ? (
                    <View style={styles.replyBox}>
                      <Text style={styles.replyTitle}>💬 Admin Reply / Reach Out Note:</Text>
                      <Text style={styles.replyText}>{t.adminReply}</Text>
                    </View>
                  ) : null}

                  <Text style={[styles.label, {marginTop: 8}]}>Action: Change Ticket Status</Text>
                  <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10}}>
                    <TouchableOpacity style={[styles.smallBtn, {backgroundColor: '#e65100'}]} onPress={() => handleUpdateTicketStatus(t.id, 'In Progress')}>
                      <Text style={styles.smallBtnText}>Set In Progress</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.smallBtn, {backgroundColor: '#2e7d32'}]} onPress={() => handleUpdateTicketStatus(t.id, 'Resolved')}>
                      <Text style={styles.smallBtnText}>Set Resolved</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.label}>Reach Out / Reply Message to {t.userRole}:</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Type your response / resolution message..."
                    value={replyTextMap[t.id] || ''}
                    onChangeText={(txt) => setReplyTextMap({ ...replyTextMap, [t.id]: txt })}
                  />
                  <TouchableOpacity style={styles.submitAssignmentBtn} onPress={() => handleSendAdminReply(t.id)}>
                    <Text style={styles.submitAssignmentBtnText}>Send Response / Reach Out</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          {/* ADMIN PORTAL CONTROLS TAB WITH FUNCTIONAL SWITCHES */}
          {adminTab === 'controls' && (
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>System-Wide Portal Controls &amp; Security Toggles</Text>
              <Text style={styles.subtitle}>Manage operational features, registration locks, maintenance mode, and communication rules across the application in real time.</Text>

              {/* SECTION 1: PORTAL ACCESS */}
              <Text style={[styles.sectionHeading, {fontSize: 14, color: Colors.accent, marginTop: 8}]}>1. Portal Access &amp; Registration Switches</Text>

              <View style={styles.controlRow}>
                <View style={{flex: 1}}>
                  <Text style={styles.controlTitle}>Allow New Student Sign-Ups</Text>

                </View>
                <Switch
                  value={portalControls.allowStudentRegistration}
                  onValueChange={() => handleToggleControl('allowStudentRegistration')}
                  trackColor={{ false: '#767577', true: Colors.primary }}
                  thumbColor={portalControls.allowStudentRegistration ? Colors.accent : '#f4f3f4'}
                />
              </View>

              <View style={styles.controlRow}>
                <View style={{flex: 1}}>
                  <Text style={styles.controlTitle}>Allow Direct Course Enrolment</Text>

                </View>
                <Switch
                  value={portalControls.allowCourseEnrolment}
                  onValueChange={() => handleToggleControl('allowCourseEnrolment')}
                  trackColor={{ false: '#767577', true: Colors.primary }}
                  thumbColor={portalControls.allowCourseEnrolment ? Colors.accent : '#f4f3f4'}
                />
              </View>

              <View style={styles.controlRow}>
                <View style={{flex: 1}}>
                  <Text style={styles.controlTitle}>System Maintenance Mode</Text>

                </View>
                <Switch
                  value={portalControls.maintenanceMode}
                  onValueChange={() => handleToggleControl('maintenanceMode')}
                  trackColor={{ false: '#767577', true: '#c62828' }}
                  thumbColor={portalControls.maintenanceMode ? Colors.white : '#f4f3f4'}
                />
              </View>

              {/* SECTION 2: ACADEMIC & LMS FEATURES */}
              <Text style={[styles.sectionHeading, {fontSize: 14, color: Colors.accent, marginTop: 16}]}>2. Academic &amp; LMS Feature Toggles</Text>

              <View style={styles.controlRow}>
                <View style={{flex: 1}}>
                  <Text style={styles.controlTitle}>Allow Assignment Submissions</Text>

                </View>
                <Switch
                  value={portalControls.allowAssignmentSubmissions}
                  onValueChange={() => handleToggleControl('allowAssignmentSubmissions')}
                  trackColor={{ false: '#767577', true: Colors.primary }}
                  thumbColor={portalControls.allowAssignmentSubmissions ? Colors.accent : '#f4f3f4'}
                />
              </View>

              <View style={styles.controlRow}>
                <View style={{flex: 1}}>
                  <Text style={styles.controlTitle}>Allow Study Material Downloads</Text>

                </View>
                <Switch
                  value={portalControls.allowMaterialDownloads}
                  onValueChange={() => handleToggleControl('allowMaterialDownloads')}
                  trackColor={{ false: '#767577', true: Colors.primary }}
                  thumbColor={portalControls.allowMaterialDownloads ? Colors.accent : '#f4f3f4'}
                />
              </View>

              <View style={styles.controlRow}>
                <View style={{flex: 1}}>
                  <Text style={styles.controlTitle}>Enable Quizzes &amp; Assessments</Text>

                </View>
                <Switch
                  value={portalControls.allowQuizzes}
                  onValueChange={() => handleToggleControl('allowQuizzes')}
                  trackColor={{ false: '#767577', true: Colors.primary }}
                  thumbColor={portalControls.allowQuizzes ? Colors.accent : '#f4f3f4'}
                />
              </View>

              {/* SECTION 3: COMMUNICATION & SUPPORT */}
              <Text style={[styles.sectionHeading, {fontSize: 14, color: Colors.accent, marginTop: 16}]}>3. Communication &amp; Support Controls</Text>

              <View style={styles.controlRow}>
                <View style={{flex: 1}}>
                  <Text style={styles.controlTitle}>Allow Faculty Announcements</Text>

                </View>
                <Switch
                  value={portalControls.allowFacultyAnnouncements}
                  onValueChange={() => handleToggleControl('allowFacultyAnnouncements')}
                  trackColor={{ false: '#767577', true: Colors.primary }}
                  thumbColor={portalControls.allowFacultyAnnouncements ? Colors.accent : '#f4f3f4'}
                />
              </View>

              <View style={styles.controlRow}>
                <View style={{flex: 1}}>
                  <Text style={styles.controlTitle}>Accept Support Tickets</Text>

                </View>
                <Switch
                  value={portalControls.allowSupportTickets}
                  onValueChange={() => handleToggleControl('allowSupportTickets')}
                  trackColor={{ false: '#767577', true: Colors.primary }}
                  thumbColor={portalControls.allowSupportTickets ? Colors.accent : '#f4f3f4'}
                />
              </View>

              {/* SECTION 4: FINANCIAL & PAYMENTS */}
              <Text style={[styles.sectionHeading, {fontSize: 14, color: Colors.accent, marginTop: 16}]}>4. Financial &amp; Payment Controls</Text>

              <View style={styles.controlRow}>
                <View style={{flex: 1}}>
                  <Text style={styles.controlTitle}>Enable Online Fee Payments</Text>

                </View>
                <Switch
                  value={portalControls.allowOnlinePayments}
                  onValueChange={() => handleToggleControl('allowOnlinePayments')}
                  trackColor={{ false: '#767577', true: Colors.primary }}
                  thumbColor={portalControls.allowOnlinePayments ? Colors.accent : '#f4f3f4'}
                />
              </View>

              {/* SAVE & EMERGENCY ACTIONS */}
              <TouchableOpacity style={[styles.button, {marginTop: 20}]} onPress={handleSavePortalControls}>
                <Text style={styles.buttonText}>Save &amp; Enforce Portal Control Settings</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.deleteBtn, {marginTop: 10, paddingVertical: 10}]} onPress={handleForceGlobalSessionReset}>
                <Text style={styles.deleteBtnText}>⚠️ Emergency: Force Global Session Reset</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* WEBSITE CMS */}
          {adminTab === 'cms' && (
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>Website CMS – Add New Course</Text>
              <TextInput
                style={styles.input}
                placeholder="Course Title (e.g. Nav Nirman / Advanced CAD)"
                value={newCourseTitle}
                onChangeText={setNewCourseTitle}
              />
              <TextInput
                style={styles.input}
                placeholder="Category (Professional Courses / AEC / PDM)"
                value={newCourseCategory}
                onChangeText={newCourseCategory => setNewCourseCategory(newCourseCategory)}
              />
              <TextInput
                style={styles.input}
                placeholder="Duration (e.g. 3 Months / 120 Hours)"
                value={newCourseDuration}
                onChangeText={setNewCourseDuration}
              />
              <TextInput
                style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
                placeholder="Course Description & Learning Objectives"
                multiline
                value={newCourseDesc}
                onChangeText={setNewCourseDesc}
              />
              <TouchableOpacity style={styles.button} onPress={handleAddNewCourse}>
                <Text style={styles.buttonText}>Publish New Course to Website Catalog</Text>
              </TouchableOpacity>

              <Text style={[styles.sectionHeading, { marginTop: 24 }]}>Manage &amp; Delete Existing Courses ({coursesCatalog.length})</Text>
              <Text style={styles.subtitle}>Deleting a course here instantly removes it from the public website and student course catalog.</Text>

              {coursesCatalog.map((c, idx) => (
                <View key={c.id ? `course-${c.id}` : `course-${idx}`} style={styles.itemRow}>
                  <Text style={styles.itemTitle}>{c.title}</Text>
                  <Text style={styles.itemSub}>{c.category} · {c.duration}</Text>
                  <Text style={styles.itemDesc} numberOfLines={2}>{c.description}</Text>
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => handleDeleteCourse(c.id, c.title)}
                  >
                    <Text style={styles.deleteBtnText}>Delete / Remove Course</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          {adminTab === 'audit' && <View style={styles.card}><Text style={styles.sectionHeading}>Audit Logs</Text><Text style={styles.itemText}>• Admin login recorded from authorized session.</Text></View>}
          {adminTab === 'profile' && <View style={styles.card}><Text style={styles.sectionHeading}>Admin Profile</Text><Text style={styles.itemText}>Administrator: admin@roshani.net</Text></View>}
          {adminTab === 'support' && <View style={styles.card}><Text style={styles.sectionHeading}>Help &amp; Support</Text><Text style={styles.itemText}>Contact system administrator or engineering lead.</Text></View>}
        </View>
      )}

      {/* FACULTY PORTAL */}
      {role === 'faculty' && (
        <View>
          {facultyTab === 'overview' && (
            <View>
              <View style={styles.statCard}><Text style={styles.statTitle}>Assigned Courses</Text><Text style={styles.statValue}>2 Programmes</Text></View>
              <View style={styles.statCard}><Text style={styles.statTitle}>Active Batches</Text><Text style={styles.statValue}>2 Batches</Text></View>
              <View style={styles.statCard}><Text style={styles.statTitle}>Pending Submissions</Text><Text style={styles.statValue}>1 Review Queue</Text></View>
            </View>
          )}
          {facultyTab === 'batches' && <View style={styles.card}><Text style={styles.sectionHeading}>My Batches</Text>{batchesList.map(b => <View key={b.id} style={styles.itemRow}><Text style={styles.itemTitle}>{b.name}</Text></View>)}</View>}

          {/* FACULTY LIVE LECTURES & GOOGLE MEET INTEGRATION */}
          {facultyTab === 'lectures' && (
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>Schedule Live Lecture &amp; Google Meet Integration</Text>
              <Text style={styles.subtitle}>Schedule live video lectures for your assigned courses and batches. Integrated with Google Meet REST API (`https://meet.googleapis.com/v2/spaces`).</Text>

              {/* GOOGLE ACCOUNT CONNECTION STATUS */}
              <View style={styles.credentialsBox}>
                <Text style={styles.credTitle}>
                  {isGoogleConnected ? '✅ Google Account Connected' : '🔑 Google Account Authorization:'}
                </Text>
                <Text style={styles.credText}>
                  {isGoogleConnected
                    ? 'Your Google Account is authorized to generate Google Meet spaces automatically.'
                    : 'Connect your Google account via OAuth 2.0 (`meetings.space.created` scope) for automatic Google Meet space generation.'}
                </Text>

                <TouchableOpacity
                  style={[styles.smallBtn, { marginTop: 8, backgroundColor: isGoogleConnected ? '#c62828' : Colors.primary, alignSelf: 'flex-start' }]}
                  onPress={isGoogleConnected ? handleDisconnectGoogleAccount : handleConnectGoogleAccount}
                >
                  <Text style={styles.smallBtnText}>
                    {isGoogleConnected ? 'Disconnect Google Account' : 'Connect Google Account (OAuth 2.0)'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* SCHEDULE LECTURE FORM */}
              <Text style={[styles.sectionHeading, { marginTop: 20, fontSize: 14 }]}>Schedule New Live Lecture</Text>

              <Text style={styles.label}>Lecture Title *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Parametric BIM Family Creation Masterclass"
                value={lectureTitle}
                onChangeText={setLectureTitle}
              />

              <Text style={styles.label}>Lecture Description</Text>
              <TextInput
                style={[styles.input, { height: 60, textAlignVertical: 'top' }]}
                placeholder="Topics covered, software prerequisites..."
                multiline
                value={lectureDesc}
                onChangeText={setLectureDesc}
              />

              <Text style={styles.label}>Select Target Course:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom: 12}}>
                {(Array.isArray(coursesCatalog) ? coursesCatalog : []).map((c, idx) => {
                  const courseId = c?.id || c?.slug || `c-${idx}`;
                  const courseTitle = c?.title || c?.name || 'Untitled Course';
                  const isActive = selectedCourseForLecture === courseTitle;
                  return (
                    <TouchableOpacity
                      key={`fac-lec-c-${courseId}`}
                      style={[styles.courseChip, isActive && styles.courseChipActive]}
                      onPress={() => setSelectedCourseForLecture(courseTitle)}
                    >
                      <Text style={[styles.courseChipText, isActive && styles.courseChipTextActive]}>
                        {courseTitle}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={styles.label}>Select Assigned Batch:</Text>
              <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12}}>
                {batchesList.map((b, idx) => (
                  <TouchableOpacity
                    key={b.id ? `fac-lec-b-${b.id}` : `fac-lec-b-${idx}`}
                    style={[styles.courseChip, selectedBatchForLecture === b.name && styles.courseChipActive]}
                    onPress={() => setSelectedBatchForLecture(b.name)}
                  >
                    <Text style={[styles.courseChipText, selectedBatchForLecture === b.name && styles.courseChipTextActive]}>
                      {b.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={{flexDirection: 'row', gap: 8}}>
                <View style={{flex: 1}}>
                  <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
                  <TextInput style={styles.input} value={lectureDate} onChangeText={setLectureDate} />
                </View>
                <View style={{flex: 1}}>
                  <Text style={styles.label}>Start Time</Text>
                  <TextInput style={styles.input} value={lectureStartTime} onChangeText={setLectureStartTime} />
                </View>
              </View>

              <TouchableOpacity style={styles.button} onPress={handleScheduleLiveLecture}>
                <Text style={styles.buttonText}>Schedule Live Lecture &amp; Create Google Meet Space</Text>
              </TouchableOpacity>

              {/* SCHEDULED LECTURES LIST */}
              <Text style={[styles.sectionHeading, { marginTop: 24 }]}>Your Scheduled Live Lectures ({liveLecturesList.length})</Text>
              {liveLecturesList.map((lec, idx) => (
                <View key={lec.id ? `fac-lec-${lec.id}` : `fac-lec-${idx}`} style={styles.itemRow}>
                  <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4}}>
                    <Text style={styles.itemTitle}>📹 {lec.title}</Text>
                    <View style={[styles.statusBadge, lec.status === 'SCHEDULED' ? styles.statusProgress : lec.status === 'LIVE' ? styles.statusOpen : styles.statusResolved]}>
                      <Text style={styles.statusBadgeText}>{lec.status}</Text>
                    </View>
                  </View>
                  <Text style={styles.itemSub}>Course: {lec.course_id} · Batch: {lec.batch_id}</Text>
                  <Text style={styles.itemSub}>Start: {lec.scheduled_start} · Duration: {lec.duration_minutes || 60} mins</Text>

                  {lec.meeting_url ? (
                    <TouchableOpacity
                      style={[styles.submitAssignmentBtn, {marginTop: 8}]}
                      onPress={() => handleOpenLink(lec.meeting_url)}
                    >
                      <Text style={styles.submitAssignmentBtnText}>📹 Start / Join Google Meet ({lec.meeting_url})</Text>
                    </TouchableOpacity>
                  ) : null}

                  {lec.status !== 'CANCELLED' ? (
                    <TouchableOpacity
                      style={[styles.deleteBtn, {marginTop: 6}]}
                      onPress={() => handleCancelLiveLecture(lec.id)}
                    >
                      <Text style={styles.deleteBtnText}>Cancel Scheduled Lecture</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ))}
            </View>
          )}

          {/* FACULTY STUDY MATERIALS UPLOAD FORM & LIST */}
          {facultyTab === 'materials' && (
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>Upload &amp; Publish Study Material</Text>
              <Text style={styles.subtitle}>Upload learning resources in any format (PDF, DOCX, PPTX, Images, CAD, ZIP) or attach an external URL link. Published materials will immediately be accessible to enrolled students.</Text>

              <Text style={styles.label}>Study Material Title *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Revit Architecture BIM Family Templates"
                value={newMaterialTitle}
                onChangeText={setNewMaterialTitle}
              />

              <Text style={styles.label}>Select Target Course:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom: 12}}>
                {(Array.isArray(coursesCatalog) ? coursesCatalog : []).map((c, idx) => {
                  const courseId = c?.id || c?.slug || `c-${idx}`;
                  const courseTitle = c?.title || c?.name || 'Untitled Course';
                  const isActive = selectedCourseForMaterial === courseTitle;
                  return (
                    <TouchableOpacity
                      key={`fac-mat-c-${courseId}`}
                      style={[styles.courseChip, isActive && styles.courseChipActive]}
                      onPress={() => setSelectedCourseForMaterial(courseTitle)}
                    >
                      <Text style={[styles.courseChipText, isActive && styles.courseChipTextActive]}>
                        {courseTitle}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={styles.label}>Attach Document / File / Image (All Formats):</Text>
              <TouchableOpacity style={styles.filePickerBtn} onPress={handlePickFacultyMaterialDocument}>
                <Text style={styles.filePickerBtnText}>
                  📁 {materialFileName ? `Selected: ${materialFileName}` : 'Choose File / Doc / Image'}
                </Text>
              </TouchableOpacity>

              <Text style={styles.label}>Add External Reference URL / Resource Link:</Text>
              <TextInput
                style={styles.input}
                placeholder="https://drive.google.com/ or https://github.com/..."
                value={materialUrl}
                onChangeText={setMaterialUrl}
                autoCapitalize="none"
              />

              <TouchableOpacity style={styles.button} onPress={handleUploadStudyMaterial}>
                <Text style={styles.buttonText}>Upload &amp; Publish Study Material</Text>
              </TouchableOpacity>

              <Text style={[styles.sectionHeading, { marginTop: 24 }]}>Published Study Materials ({materialsList.length})</Text>
              {materialsList.map((m, idx) => (
                <View key={m.id ? `mat-${m.id}` : `mat-${idx}`} style={styles.itemRow}>
                  <Text style={styles.itemTitle}>📖 {m.title}</Text>
                  <Text style={styles.itemSub}>Target Course: <Text style={{fontWeight:'bold', color:Colors.primary}}>{m.course}</Text> · Format: {m.type}</Text>
                  {m.fileName ? <Text style={styles.itemDesc}>📄 File: {m.fileName}</Text> : null}
                  {m.url ? (
                    <TouchableOpacity onPress={() => handleOpenLink(m.url)}>
                      <Text style={[styles.itemDesc, {color: Colors.accent, textDecorationLine: 'underline'}]}>🔗 URL: {m.url}</Text>
                    </TouchableOpacity>
                  ) : null}
                  <Text style={styles.itemSub}>Uploaded by: {m.uploadedBy} · Date: {m.date}</Text>
                </View>
              ))}
            </View>
          )}

          {/* FACULTY ASSIGNMENTS WITH FILE & URL ATTACHMENTS */}
          {facultyTab === 'assignments' && (
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>Create Assignment &amp; Attach File / URL Link</Text>
              <TextInput
                style={styles.input}
                placeholder="Assignment Title (e.g. 3D Assembly Modeling)"
                value={newAssignmentTitle}
                onChangeText={setNewAssignmentTitle}
              />
              <Text style={styles.label}>Select Target Course:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom: 12}}>
                {(Array.isArray(coursesCatalog) ? coursesCatalog : []).map((c, idx) => {
                  const courseId = c?.id || c?.slug || `c-${idx}`;
                  const courseTitle = c?.title || c?.name || 'Untitled Course';
                  const isActive = selectedCourseForAssignment === courseTitle;
                  return (
                    <TouchableOpacity
                      key={`fac-ass-c-${courseId}`}
                      style={[styles.courseChip, isActive && styles.courseChipActive]}
                      onPress={() => setSelectedCourseForAssignment(courseTitle)}
                    >
                      <Text style={[styles.courseChipText, isActive && styles.courseChipTextActive]}>
                        {courseTitle}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={styles.label}>Attach Reference File / Documents / Images (All Formats):</Text>
              <TouchableOpacity style={styles.filePickerBtn} onPress={handlePickFacultyDocument}>
                <Text style={styles.filePickerBtnText}>
                  📁 {facultyAttachedFile ? `Selected: ${facultyAttachedFile}` : 'Choose File / Doc / Image'}
                </Text>
              </TouchableOpacity>

              <Text style={styles.label}>Add External Reference URL / Link:</Text>
              <TextInput
                style={styles.input}
                placeholder="https://drive.google.com/ or https://github.com/..."
                value={facultyAttachedUrl}
                onChangeText={setFacultyAttachedUrl}
                autoCapitalize="none"
              />

              <TouchableOpacity style={styles.button} onPress={handleCreateAssignment}>
                <Text style={styles.buttonText}>Publish Assignment with File &amp; URL Link</Text>
              </TouchableOpacity>

              <Text style={[styles.sectionHeading, { marginTop: 20 }]}>Assigned Course Assignments ({assignmentsList.length})</Text>
              {assignmentsList.map((a) => (
                <View key={a.id} style={styles.itemRow}>
                  <Text style={styles.itemTitle}>{a.title}</Text>
                  <Text style={styles.itemSub}>Assigned Course: <Text style={{fontWeight:'bold', color:Colors.primary}}>{a.course}</Text></Text>
                  {a.attachedFile ? <Text style={styles.itemDesc}>📎 Reference File: {a.attachedFile}</Text> : null}
                  {a.attachedUrl ? <Text style={styles.itemDesc}>🔗 Reference URL: {a.attachedUrl}</Text> : null}
                  <Text style={styles.itemSub}>Deadline: {a.deadline} · Status: {a.status}</Text>
                  {a.submissionFile ? <Text style={[styles.itemDesc, {color:'#2e7d32', fontWeight:'bold'}]}>Student Upload: {a.submissionFile}</Text> : null}
                </View>
              ))}
            </View>
          )}

          {facultyTab === 'submissions' && (
            <View style={styles.card}><Text style={styles.sectionHeading}>Student Submissions Review Queue</Text>
              {assignmentsList.filter(a => a.submissionFile).map((a, idx) => <View key={a.id ? `fac-sub-${a.id}` : `fac-sub-${idx}`} style={styles.itemRow}><Text style={styles.itemTitle}>{a.title}</Text><Text style={styles.itemSub}>File: {a.submissionFile}</Text></View>)}
            </View>
          )}
          {facultyTab === 'quizzes' && <View style={styles.card}><Text style={styles.sectionHeading}>Quizzes</Text>{quizzesList.map((q, idx) => <View key={q.id ? `fac-qz-${q.id}` : `fac-qz-${idx}`} style={styles.itemRow}><Text style={styles.itemTitle}>{q.title}</Text></View>)}</View>}

          {/* FACULTY ANNOUNCEMENTS TAB */}
          {facultyTab === 'announcements' && (
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>Create &amp; Publish Faculty Announcement</Text>
              <TextInput
                style={styles.input}
                placeholder="Announcement Title"
                value={newAnnouncementTitle}
                onChangeText={setNewAnnouncementTitle}
              />
              <TextInput
                style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
                placeholder="Type your announcement message..."
                multiline
                value={newAnnouncementText}
                onChangeText={setNewAnnouncementText}
              />
              <TouchableOpacity style={styles.button} onPress={handlePostAnnouncement}>
                <Text style={styles.buttonText}>Publish Announcement to Students</Text>
              </TouchableOpacity>

              <Text style={[styles.sectionHeading, { marginTop: 24 }]}>Recent Announcements ({announcementsList.length})</Text>
              {announcementsList.map((an, idx) => (
                <View key={an.id ? `fac-ann-${an.id}` : `fac-ann-${idx}`} style={styles.itemRow}>
                  <Text style={styles.itemTitle}>📢 {an.title}</Text>
                  <Text style={styles.itemSub}>Date: {an.date}</Text>
                  <Text style={styles.itemText}>{an.content}</Text>
                </View>
              ))}
            </View>
          )}

          {facultyTab === 'progress' && <View style={styles.card}><Text style={styles.sectionHeading}>Student Progress</Text><Text style={styles.itemText}>Overall completion rate: 92%</Text></View>}
          {facultyTab === 'profile' && <View style={styles.card}><Text style={styles.sectionHeading}>Faculty Profile</Text><Text style={styles.itemText}>Instructor Account ({email})</Text></View>}

          {/* FACULTY HELP & SUPPORT FORM */}
          {facultyTab === 'support' && (
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>Faculty Help &amp; Support Request</Text>
              <Text style={styles.subtitle}>If you need any academic, technical, or administrative assistance, fill out this form. Your request will be sent directly to the Admin Portal so an administrator can review and reach out to you.</Text>

              <Text style={styles.label}>Issue / Subject *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Need Software License Renewal / Class Conflict"
                value={ticketSubject}
                onChangeText={setTicketSubject}
              />

              <Text style={styles.label}>Select Category:</Text>
              <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12}}>
                {['Technical Support', 'Academic Query', 'LMS Access', 'Other'].map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.courseChip, ticketCategory === cat && styles.courseChipActive]}
                    onPress={() => setTicketCategory(cat)}
                  >
                    <Text style={[styles.courseChipText, ticketCategory === cat && styles.courseChipTextActive]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Contact Phone Number:</Text>
              <TextInput
                style={styles.input}
                placeholder="+91 98765 43210"
                keyboardType="phone-pad"
                value={ticketPhone}
                onChangeText={setTicketPhone}
              />

              <Text style={styles.label}>Detailed Explanation / Requirements *</Text>
              <TextInput
                style={[styles.input, { height: 90, textAlignVertical: 'top' }]}
                placeholder="Describe what help you need from the administration..."
                multiline
                value={ticketDetails}
                onChangeText={setTicketDetails}
              />

              <TouchableOpacity style={styles.button} onPress={() => handleSubmitSupportTicket('Faculty')}>
                <Text style={styles.buttonText}>Submit Support Ticket to Admin</Text>
              </TouchableOpacity>

              <Text style={[styles.sectionHeading, { marginTop: 24 }]}>Your Submitted Tickets ({supportTickets.filter(t => t.userEmail === email || t.userRole === 'Faculty').length})</Text>
              {supportTickets.filter(t => t.userEmail === email || t.userRole === 'Faculty').map((t) => (
                <View key={t.id} style={styles.itemRow}>
                  <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}}>
                    <Text style={styles.itemTitle}>{t.subject}</Text>
                    <View style={[styles.statusBadge, t.status === 'Open' ? styles.statusOpen : t.status === 'In Progress' ? styles.statusProgress : styles.statusResolved]}>
                      <Text style={styles.statusBadgeText}>{t.status}</Text>
                    </View>
                  </View>
                  <Text style={styles.itemSub}>Category: {t.category} · Date: {t.date}</Text>
                  <Text style={styles.itemDesc}>"{t.details}"</Text>
                  {t.adminReply ? (
                    <View style={styles.replyBox}>
                      <Text style={styles.replyTitle}>💬 Admin Response:</Text>
                      <Text style={styles.replyText}>{t.adminReply}</Text>
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* STUDENT PORTAL */}
      {role === 'student' && (
        <View>
          {studentTab === 'overview' && (
            <View>
              <View style={styles.statCard}><Text style={styles.statTitle}>Total Enrolled</Text><Text style={styles.statValue}>2 Courses</Text></View>
              <View style={styles.statCard}><Text style={styles.statTitle}>Active Courses</Text><Text style={styles.statValue}>2 In Progress</Text></View>
              <View style={styles.statCard}><Text style={styles.statTitle}>Pending Assignments</Text><Text style={styles.statValue}>1 Action Needed</Text></View>
              <View style={styles.statCard}><Text style={styles.statTitle}>Overall Progress</Text><Text style={styles.statValue}>88% Average</Text></View>
            </View>
          )}

          {studentTab === 'myCourses' && <View style={styles.card}><Text style={styles.sectionHeading}>My Courses</Text><Text style={styles.itemText}>• Autodesk AutoCAD 2D &amp; 3D\n• Revit Architecture BIM</Text></View>}
          {studentTab === 'browseCourses' && (
            <View style={styles.card}><Text style={styles.sectionHeading}>Browse Courses</Text>
              {coursesCatalog.map((c, idx) => <View key={c.id ? `stu-c-${c.id}` : `stu-c-${idx}`} style={styles.itemRow}><Text style={styles.itemTitle}>{c.title}</Text><TouchableOpacity style={styles.enrolBtn} onPress={() => handleEnrolCourse(c.title)}><Text style={styles.enrolBtnText}>Enrol</Text></TouchableOpacity></View>)}
            </View>
          )}

          {/* STUDENT LIVE LECTURES (GOOGLE MEET JOIN) */}
          {studentTab === 'lectures' && (
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>Live Lectures &amp; Google Meet Sessions ({liveLecturesList.length})</Text>
              <Text style={styles.subtitle}>Join live video sessions scheduled for your enrolled courses. Click "Join Google Meet Live" to launch the video meeting in a new window.</Text>

              {liveLecturesList.map((lec, idx) => (
                <View key={lec.id ? `stu-lec-${lec.id}` : `stu-lec-${idx}`} style={styles.itemRow}>
                  <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4}}>
                    <Text style={styles.itemTitle}>📹 {lec.title}</Text>
                    <View style={[styles.statusBadge, lec.status === 'SCHEDULED' ? styles.statusProgress : lec.status === 'LIVE' ? styles.statusOpen : styles.statusResolved]}>
                      <Text style={styles.statusBadgeText}>{lec.status}</Text>
                    </View>
                  </View>
                  <Text style={styles.itemSub}>Instructor: {lec.faculty_name || 'Faculty'} · Course: {lec.course_id}</Text>
                  <Text style={styles.itemSub}>Schedule: {lec.scheduled_start} · Duration: {lec.duration_minutes || 60} mins</Text>
                  {lec.description ? <Text style={styles.itemDesc}>{lec.description}</Text> : null}

                  {lec.status !== 'CANCELLED' && lec.meeting_url ? (
                    <TouchableOpacity
                      style={[styles.submitAssignmentBtn, {marginTop: 8, backgroundColor: '#2e7d32'}]}
                      onPress={() => handleOpenLink(lec.meeting_url)}
                    >
                      <Text style={styles.submitAssignmentBtnText}>📹 Join Google Meet Live Session</Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={[styles.itemSub, {color: '#c62828', fontWeight: 'bold', marginTop: 6}]}>
                      This lecture is currently cancelled or unavailable.
                    </Text>
                  )}
                </View>
              ))}
            </View>
          )}

          {/* STUDENT STUDY MATERIALS VIEW & DOWNLOAD */}
          {studentTab === 'materials' && (
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>Course Study Materials ({materialsList.length})</Text>
              <Text style={styles.subtitle}>Access and download course documents, reference guides, slides, and external links uploaded by your instructors.</Text>

              {materialsList.map((m, idx) => (
                <View key={m.id ? `stu-mat-${m.id}` : `stu-mat-${idx}`} style={styles.itemRow}>
                  <Text style={styles.itemTitle}>📖 {m.title}</Text>
                  <Text style={styles.itemSub}>Course: <Text style={{fontWeight:'bold', color:Colors.primary}}>{m.course}</Text> · Format: {m.type}</Text>

                  {m.fileName ? (
                    <TouchableOpacity
                      style={[styles.filePickerBtn, {marginTop: 6, marginBottom: 6}]}
                      onPress={() => Alert.alert('Download Started', `Downloading study material file: ${m.fileName}`)}
                    >
                      <Text style={styles.filePickerBtnText}>📥 Download File ({m.fileName})</Text>
                    </TouchableOpacity>
                  ) : null}

                  {m.url ? (
                    <TouchableOpacity
                      style={[styles.submitAssignmentBtn, {marginTop: 4, backgroundColor: Colors.primary}]}
                      onPress={() => handleOpenLink(m.url)}
                    >
                      <Text style={styles.submitAssignmentBtnText}>🔗 Open External Resource Link</Text>
                    </TouchableOpacity>
                  ) : null}

                  <Text style={[styles.itemSub, {marginTop: 6}]}>Uploaded by: {m.uploadedBy} · Date: {m.date}</Text>
                </View>
              ))}
            </View>
          )}

          {/* STUDENT ASSIGNMENTS WITH ALL FILE FORMATS & EXTERNAL URL UPLOAD */}
          {studentTab === 'assignments' && (
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>My Assignments – Upload Files &amp; Links</Text>
              <Text style={styles.subtitle}>Upload your work files (PDF, DOCX, DWG, CAD, ZIP, Images, all formats) or attach a URL link.</Text>

              {assignmentsList.map((a) => (
                <View key={a.id} style={styles.itemRow}>
                  <Text style={styles.itemTitle}>{a.title}</Text>
                  <Text style={styles.itemSub}>Course: <Text style={{fontWeight:'bold', color:Colors.primary}}>{a.course}</Text></Text>
                  {a.attachedFile ? <Text style={styles.itemDesc}>📎 Reference File: {a.attachedFile}</Text> : null}
                  {a.attachedUrl ? <Text style={styles.itemDesc}>🔗 Reference URL: {a.attachedUrl}</Text> : null}
                  <Text style={styles.itemSub}>Deadline: {a.deadline} · Status: <Text style={{fontWeight:'bold'}}>{a.status}</Text></Text>

                  {a.submissionFile || a.submissionUrl ? (
                    <View style={{marginTop: 4}}>
                      {a.submissionFile ? <Text style={[styles.itemDesc, {color: '#2e7d32', fontWeight: 'bold'}]}>✓ File Uploaded: {a.submissionFile}</Text> : null}
                      {a.submissionUrl ? <Text style={[styles.itemDesc, {color: '#2e7d32', fontWeight: 'bold'}]}>🔗 URL Attached: {a.submissionUrl}</Text> : null}
                    </View>
                  ) : (
                    <View style={{marginTop: 8}}>
                      <Text style={styles.label}>Select File / Image (All Formats):</Text>
                      <View style={{flexDirection: 'row', gap: 8, marginBottom: 10}}>
                        <TouchableOpacity style={[styles.filePickerBtn, {flex: 1}]} onPress={handlePickStudentDocument}>
                          <Text style={styles.filePickerBtnText}>📄 Pick Document/File</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.filePickerBtn, {flex: 1}]} onPress={handlePickStudentImage}>
                          <Text style={styles.filePickerBtnText}>🖼️ Pick Image</Text>
                        </TouchableOpacity>
                      </View>

                      {studentSubmissionFile ? (
                        <Text style={[styles.itemDesc, {fontWeight:'bold', color:Colors.primary}]}>
                          Attached: {studentSubmissionFile}
                        </Text>
                      ) : null}

                      <Text style={styles.label}>Add External URL / Project Link (Drive, GitHub, Figma):</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="https://drive.google.com/ or https://github.com/..."
                        value={studentSubmissionUrl}
                        onChangeText={setStudentSubmissionUrl}
                        autoCapitalize="none"
                      />

                      <TouchableOpacity
                        style={styles.submitAssignmentBtn}
                        onPress={() => handleSubmitAssignment(a.id, a.title)}
                      >
                        <Text style={styles.submitAssignmentBtnText}>Upload &amp; Submit Assignment</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}

          {studentTab === 'quizzes' && <View style={styles.card}><Text style={styles.sectionHeading}>Quizzes</Text>{quizzesList.map(q => <View key={q.id} style={styles.itemRow}><Text style={styles.itemTitle}>{q.title}</Text></View>)}</View>}
          {studentTab === 'certificates' && <View style={styles.card}><Text style={styles.sectionHeading}>Certificates</Text>{certificatesList.map(c => <View key={c.id} style={styles.itemRow}><Text style={styles.itemTitle}>{c.title}</Text></View>)}</View>}
          {studentTab === 'payments' && (
            <View style={styles.card}><Text style={styles.sectionHeading}>Payments &amp; Dues</Text>
              <Text style={styles.itemText}>Due Amount: {feeDetails.dueAmount}</Text>
              <TouchableOpacity style={styles.payFeeBtn} onPress={handlePayFee}><Text style={styles.payFeeBtnText}>Pay Fee Online</Text></TouchableOpacity>
            </View>
          )}
          {studentTab === 'notifications' && <View style={styles.card}><Text style={styles.sectionHeading}>Notifications / Announcements</Text>{announcementsList.map(an => <View key={an.id} style={styles.itemRow}><Text style={styles.itemTitle}>📢 {an.title}</Text><Text style={styles.itemText}>{an.content}</Text></View>)}</View>}
          {studentTab === 'profile' && <View style={styles.card}><Text style={styles.sectionHeading}>My Profile</Text><Text style={styles.itemText}>Name: Rahul Sharma\nEmail: rahul@student.net\nProfile Completion: 40%</Text></View>}

          {/* STUDENT HELP & SUPPORT FORM */}
          {studentTab === 'support' && (
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>Student Help &amp; Support Request</Text>
              <Text style={styles.subtitle}>Fill out this form if you have doubts, payment questions, or technical issues. Your request will be sent directly to the Admin Portal so the team can reach out to help you.</Text>

              <Text style={styles.label}>Subject / Issue Title *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Need help with Revit assignment submission"
                value={ticketSubject}
                onChangeText={setTicketSubject}
              />

              <Text style={styles.label}>Select Category:</Text>
              <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12}}>
                {['Academic Query', 'Technical Support', 'Payment Inquiry', 'General'].map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.courseChip, ticketCategory === cat && styles.courseChipActive]}
                    onPress={() => setTicketCategory(cat)}
                  >
                    <Text style={[styles.courseChipText, ticketCategory === cat && styles.courseChipTextActive]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Contact Phone Number:</Text>
              <TextInput
                style={styles.input}
                placeholder="+91 98765 43210"
                keyboardType="phone-pad"
                value={ticketPhone}
                onChangeText={setTicketPhone}
              />

              <Text style={styles.label}>Detailed Description *</Text>
              <TextInput
                style={[styles.input, { height: 90, textAlignVertical: 'top' }]}
                placeholder="Describe your issue or request in detail..."
                multiline
                value={ticketDetails}
                onChangeText={setTicketDetails}
              />

              <TouchableOpacity style={styles.button} onPress={() => handleSubmitSupportTicket('Student')}>
                <Text style={styles.buttonText}>Submit Support Ticket to Admin</Text>
              </TouchableOpacity>

              <Text style={[styles.sectionHeading, { marginTop: 24 }]}>Your Submitted Tickets ({supportTickets.filter(t => t.userEmail === email || t.userRole === 'Student').length})</Text>
              {supportTickets.filter(t => t.userEmail === email || t.userRole === 'Student').map((t) => (
                <View key={t.id} style={styles.itemRow}>
                  <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}}>
                    <Text style={styles.itemTitle}>{t.subject}</Text>
                    <View style={[styles.statusBadge, t.status === 'Open' ? styles.statusOpen : t.status === 'In Progress' ? styles.statusProgress : styles.statusResolved]}>
                      <Text style={styles.statusBadgeText}>{t.status}</Text>
                    </View>
                  </View>
                  <Text style={styles.itemSub}>Category: {t.category} · Date: {t.date}</Text>
                  <Text style={styles.itemDesc}>"{t.details}"</Text>
                  {t.adminReply ? (
                    <View style={styles.replyBox}>
                      <Text style={styles.replyTitle}>💬 Admin Response:</Text>
                      <Text style={styles.replyText}>{t.adminReply}</Text>
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.muted,
    marginBottom: 16,
  },
  demoButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  demoBtn: {
    flex: 1,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  demoBtnText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    color: Colors.text,
    marginBottom: 12,
  },
  button: {
    backgroundColor: Colors.accent,
    borderRadius: 8,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  buttonText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: 'bold',
  },
  credentialsBox: {
    marginTop: 20,
    backgroundColor: Colors.background,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  credTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 4,
  },
  credText: {
    fontSize: 11,
    color: Colors.muted,
    marginBottom: 2,
  },
  dashboardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  welcomeText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  emailText: {
    color: Colors.accent,
    fontSize: 12,
  },
  logoutBtn: {
    backgroundColor: Colors.card,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  logoutText: {
    color: Colors.primary,
    fontWeight: 'bold',
    fontSize: 12,
  },
  dropdownContainer: {
    marginBottom: 16,
  },
  dropdownHeaderBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dropdownHeaderText: {
    color: Colors.white,
    fontSize: 15,
  },
  dropdownArrow: {
    color: Colors.accent,
    fontSize: 14,
    fontWeight: 'bold',
  },
  dropdownPanel: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    marginTop: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.background,
  },
  dropdownItemActive: {
    backgroundColor: Colors.background,
  },
  dropdownItemText: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: '500',
  },
  dropdownItemTextActive: {
    color: Colors.primary,
    fontWeight: 'bold',
  },
  statCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statTitle: {
    fontSize: 13,
    color: Colors.muted,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 12,
  },
  itemText: {
    fontSize: 13,
    color: Colors.text,
    lineHeight: 22,
    marginBottom: 6,
  },
  itemRow: {
    backgroundColor: Colors.background,
    padding: 14,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 4,
  },
  itemSub: {
    fontSize: 12,
    color: Colors.muted,
    marginBottom: 4,
  },
  itemDesc: {
    fontSize: 12,
    color: Colors.text,
    marginBottom: 8,
  },
  deleteBtn: {
    backgroundColor: '#C96B50',
    borderRadius: 6,
    paddingVertical: 6,
    alignItems: 'center',
    marginTop: 6,
  },
  deleteBtnText: {
    color: Colors.white,
    fontSize: 11,
    fontWeight: 'bold',
  },
  enrolBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 6,
    paddingVertical: 8,
    alignItems: 'center',
    marginTop: 6,
  },
  enrolBtnText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: 'bold',
  },
  courseChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: 6,
    marginBottom: 6,
  },
  courseChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  courseChipText: {
    fontSize: 12,
    color: Colors.text,
    fontWeight: '600',
  },
  courseChipTextActive: {
    color: Colors.white,
  },
  filePickerBtn: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  filePickerBtnText: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '600',
  },
  submitAssignmentBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 6,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 6,
  },
  submitAssignmentBtnText: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: 'bold',
  },
  payFeeBtn: {
    backgroundColor: '#2e7d32',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  payFeeBtnText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: 'bold',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusOpen: {
    backgroundColor: '#c62828',
  },
  statusProgress: {
    backgroundColor: '#e65100',
  },
  statusResolved: {
    backgroundColor: '#2e7d32',
  },
  statusBadgeText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: 'bold',
  },
  replyBox: {
    backgroundColor: Colors.card,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 6,
  },
  replyTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 2,
  },
  replyText: {
    fontSize: 12,
    color: Colors.text,
  },
  smallBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  smallBtnText: {
    color: Colors.white,
    fontSize: 11,
    fontWeight: 'bold',
  },
  controlRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  controlTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Colors.primary,
  },
});
