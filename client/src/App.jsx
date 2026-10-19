import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { getToken } from './api.js';
import Navbar from './components/Navbar.jsx';
import Auth from './pages/Auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Upload from './pages/Upload.jsx';
import ReportView from './pages/ReportView.jsx';
import History from './pages/History.jsx';
import Reminders from './pages/Reminders.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';

function Private({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="center-note">ஏற்றுகிறது…</div>;
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { user, token: authToken } = useAuth();

  // வலைத்தளம் மூடப்பட்டிருந்தாலும் நோட்டிபிகேஷன் வர Service Worker மற்றும் Push Subscription பதிவு செய்தல்
  useEffect(() => {
    if (user && 'serviceWorker' in navigator && 'PushManager' in window) {
      navigator.serviceWorker.register('/sw.js')
        .then(async (reg) => {
          console.log('Service Worker registered successfully', reg);

          // உங்களிடம் உள்ள உண்மையான Public VAPID Key-ஐ இங்கே உள்ளிடவும் (BN... எனத் தொடங்கும்)
          const PUBLIC_VAPID_KEY = 'BLoC3x9lTm0SiLTPQPnq2Vhr0Hz1cv4UZeqKO64q5u2P_m6Q_1m07VLRgfNd2ctun9W4TZF4mpZ_fSDHyQ65Dl8';

          try {
            // லோக்கல் ஸ்டோரேஜில் இருந்து டோக்கனை எடுத்தல்
            const token = getToken();
            if (!token) {
              console.warn('Token not found, skipping subscription registration');
              return;
            }
            

            let subscription = await reg.pushManager.getSubscription();
            if (!subscription) {
              const convertedKey = urlBase64ToUint8Array(PUBLIC_VAPID_KEY.trim());
              subscription = await reg.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: convertedKey
              });
            }

            // சப்ஸ்கிரிப்ஷனை டோக்கனுடன் சர்வரில் சேமிக்க அனுப்புதல்
            const res = await fetch('/api/auth/save-subscription', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify(subscription)
            });

            if (res.ok) {
              console.log('Push subscription saved successfully');
            } else {
              console.error('Failed to save subscription:', res.status);
            }
          } catch (err) {
            console.error('Push subscription error:', err);
          }
        })
        .catch(err => console.error('Service Worker registration failed:', err));
    }
  }, [user]);

  return (
    <>
      {user && <Navbar />}
      <Routes>
        <Route path="/forgot-password" element={user ? <Navigate to="/" /> : <ForgotPassword />} />
        <Route path="/reset-password/:token" element={user ? <Navigate to="/" /> : <ResetPassword />} />
        <Route path="/login" element={user ? <Navigate to="/" /> : <Auth mode="login" />} />
        <Route path="/register" element={user ? <Navigate to="/" /> : <Auth mode="register" />} />
        <Route path="/" element={<Private><Dashboard /></Private>} />
        <Route path="/upload" element={<Private><Upload /></Private>} />
        <Route path="/reports/:id" element={<Private><ReportView /></Private>} />
        <Route path="/history" element={<Private><History /></Private>} />
        <Route path="/reminders" element={<Private><Reminders /></Private>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
}

// VAPID Key-ஐ மாற்ற உதவும் ஹெல்பர் ஃபங்ஷன்
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}