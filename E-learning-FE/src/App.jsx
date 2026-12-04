import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, homePathFor, useAuth } from '@/context/AuthContext';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { GuestRoute, ProtectedRoute } from '@/components/layout/ProtectedRoute';
import AppLayout from '@/components/layout/AppLayout';
import { FullPageLoader } from '@/components/common/LoadingState';

const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage'));
const ForbiddenPage = lazy(() => import('@/pages/ForbiddenPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

const StudentDashboard = lazy(() => import('@/pages/student/StudentDashboard'));
const CoursesPage = lazy(() => import('@/pages/student/CoursesPage'));
const CourseDetailsPage = lazy(() => import('@/pages/student/CourseDetailsPage'));
const MyCoursesPage = lazy(() => import('@/pages/student/MyCoursesPage'));
const TestsPage = lazy(() => import('@/pages/student/TestsPage'));
const TakeTestPage = lazy(() => import('@/pages/student/TakeTestPage'));
const ResultsPage = lazy(() => import('@/pages/student/ResultsPage'));

const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboard'));
const AdminCoursesPage = lazy(() => import('@/pages/admin/AdminCoursesPage'));
const CourseStudentsPage = lazy(() => import('@/pages/admin/CourseStudentsPage'));
const AdminTestsPage = lazy(() => import('@/pages/admin/AdminTestsPage'));
const TestEditorPage = lazy(() => import('@/pages/admin/TestEditorPage'));

function HomeRedirect() {
    const { user, initializing } = useAuth();
    if (initializing) return <FullPageLoader />;
    return <Navigate to={user ? homePathFor(user) : '/login'} replace />;
}

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <TooltipProvider>
                    <Suspense fallback={<FullPageLoader />}>
                    <Routes>
                        <Route path="/" element={<HomeRedirect />} />

                        <Route element={<GuestRoute />}>
                            <Route path="/login" element={<LoginPage />} />
                            <Route path="/register" element={<RegisterPage />} />
                        </Route>

                        <Route element={<ProtectedRoute roles={['student']} />}>
                            <Route element={<AppLayout />}>
                                <Route path="/dashboard" element={<StudentDashboard />} />
                                <Route path="/courses" element={<CoursesPage />} />
                                <Route path="/courses/:id" element={<CourseDetailsPage />} />
                                <Route path="/my-courses" element={<MyCoursesPage />} />
                                <Route path="/tests" element={<TestsPage />} />
                                <Route path="/tests/:id/take" element={<TakeTestPage />} />
                                <Route path="/results" element={<ResultsPage />} />
                            </Route>
                        </Route>

                        <Route element={<ProtectedRoute roles={['admin']} />}>
                            <Route element={<AppLayout />}>
                                <Route path="/admin" element={<AdminDashboard />} />
                                <Route path="/admin/courses" element={<AdminCoursesPage />} />
                                <Route path="/admin/courses/:id/students" element={<CourseStudentsPage />} />
                                <Route path="/admin/tests" element={<AdminTestsPage />} />
                                <Route path="/admin/tests/:id" element={<TestEditorPage />} />
                            </Route>
                        </Route>

                        <Route element={<ProtectedRoute />}>
                            <Route path="/forbidden" element={<ForbiddenPage />} />
                        </Route>

                        <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                    </Suspense>
                    <Toaster richColors position="top-right" closeButton />
                </TooltipProvider>
            </AuthProvider>
        </BrowserRouter>
    );
}
