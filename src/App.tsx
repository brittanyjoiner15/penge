import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/lib/auth/AuthProvider';
import { ProtectedArea } from '@/app/ProtectedArea';
import { RootRedirect } from '@/app/RootRedirect';
import { TabLayout } from '@/app/TabLayout';
import { Pause } from '@/features/pause/Pause';
import { SignIn } from '@/features/auth/SignIn';
import { Onboarding } from '@/features/onboarding/Onboarding';
import { Home } from '@/features/home/Home';
import { LogPayment } from '@/features/payment/LogPayment';
import { Celebration } from '@/features/payment/Celebration';
import { Settings } from '@/features/settings/Settings';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/signin" element={<SignIn />} />
          <Route element={<ProtectedArea />}>
            <Route index element={<RootRedirect />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route element={<TabLayout />}>
              <Route path="/home" element={<Home />} />
              <Route path="/pause" element={<Pause />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
            <Route path="/log" element={<LogPayment />} />
            <Route path="/celebrate" element={<Celebration />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
