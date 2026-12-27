import { Route, Routes } from 'react-router-dom'
import {
  AccountSettingsPage, AnalyticsPage, CreateLinkPage, DashboardPage, EditLinkPage, ForgotPasswordPage,
  LandingPage, LegalPage, LinkDetailsPage, LinksPage, LoginPage, NotFoundPage, ProfileSettingsPage,
  ProtectedLayout, ResetPasswordPage, SecuritySettingsPage, SignupPage, UnavailablePage,
} from './pages'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
      <Route path="/privacy" element={<LegalPage kind="privacy" />} />
      <Route path="/terms" element={<LegalPage kind="terms" />} />
      <Route path="/link-unavailable" element={<UnavailablePage />} />
      <Route path="/dashboard" element={<ProtectedLayout><DashboardPage /></ProtectedLayout>} />
      <Route path="/links" element={<ProtectedLayout><LinksPage /></ProtectedLayout>} />
      <Route path="/links/new" element={<ProtectedLayout><CreateLinkPage /></ProtectedLayout>} />
      <Route path="/links/:id/edit" element={<ProtectedLayout><EditLinkPage /></ProtectedLayout>} />
      <Route path="/links/:id" element={<ProtectedLayout><LinkDetailsPage /></ProtectedLayout>} />
      <Route path="/analytics" element={<ProtectedLayout><AnalyticsPage /></ProtectedLayout>} />
      <Route path="/settings/profile" element={<ProtectedLayout><ProfileSettingsPage /></ProtectedLayout>} />
      <Route path="/settings/security" element={<ProtectedLayout><SecuritySettingsPage /></ProtectedLayout>} />
      <Route path="/settings/account" element={<ProtectedLayout><AccountSettingsPage /></ProtectedLayout>} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
