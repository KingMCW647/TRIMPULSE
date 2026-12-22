import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/AuthForm';
import { AuthLayout } from '@/components/AuthLayout';
import { PreviewGate } from '@/components/PreviewGate';
import { getCurrentUser } from '@/lib/auth';
import { isWorkersRuntime } from '@/lib/runtime';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Sign in',
  description: 'Sign in to TrimPulse to open your projects, clips and exports.',
  path: '/login',
  noIndex: true,
});

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; plan?: string }> }) {
  if (isWorkersRuntime()) {
    return (
      <AuthLayout>
        <PreviewGate title="Sign-in is not open yet." />
      </AuthLayout>
    );
  }
  const user = await getCurrentUser();
  if (user) redirect('/dashboard');
  const params = await searchParams;
  return (
    <AuthLayout>
      <AuthForm mode="login" next={params.next} plan={params.plan} />
    </AuthLayout>
  );
}
