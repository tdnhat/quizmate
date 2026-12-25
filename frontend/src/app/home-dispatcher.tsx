import { lazy, Suspense } from 'react';
import { useSession } from '@/shared/auth/use-session';
import { ShellSkeleton } from '@/shared/ui';

const StudentHomePage = lazy(() => import('@/features/discover/student-home.page'));
const ParentHomePage = lazy(() => import('@/features/personal-family/parent-home.page'));
const TeacherHomePage = lazy(() => import('@/features/classrooms/teacher-home.page'));
const AdminHomePage = lazy(() => import('@/features/admin/admin-home.page'));

export function HomeDispatcher() {
	const { activeRole } = useSession();
	if (activeRole === 'Student') {
		return (
			<Suspense fallback={<ShellSkeleton />}>
				<StudentHomePage />
			</Suspense>
		);
	}
	if (activeRole === 'Parent') {
		return (
			<Suspense fallback={<ShellSkeleton />}>
				<ParentHomePage />
			</Suspense>
		);
	}
	if (activeRole === 'Teacher') {
		return (
			<Suspense fallback={<ShellSkeleton />}>
				<TeacherHomePage />
			</Suspense>
		);
	}
	return (
		<Suspense fallback={<ShellSkeleton />}>
			<AdminHomePage />
		</Suspense>
	);
}
