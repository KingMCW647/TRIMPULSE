import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/AuthForm';
import { AuthLayout } from '@/components/AuthLayout';
import { PreviewGate } from '@/components/PreviewGate';
import { getCurrentUser } from '@/lib/auth';
import { isWorkersRuntime } from '@/lib/runtime';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Create your free account',
  description:
    'Create a free TrimPulse account and get 15 credits. Upload one long video and the AI editor agent cuts, captions, reframes and exports short clips. No card needed.',
  path: '/signup',
  noIndex: true,
});

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; plan?: string; interval?: string; email?: string }>;
}) {
  if (isWorkersRuntime()) {
    return (
      <AuthLayout>
        <PreviewGate title="Sign-up is not open yet." />
      </AuthLayout>
    );
  }
  const user = await getCurrentUser();
  if (user) redirect('/dashboard');
  const params = await searchParams;
  const email = typeof params.email === 'string' ? params.email.slice(0, 254) : '';
  return (
    <AuthLayout>
      <AuthForm mode="signup" next={params.next} plan={params.plan} interval={params.interval} initialEmail={email} />
    </AuthLayout>
  );
}
