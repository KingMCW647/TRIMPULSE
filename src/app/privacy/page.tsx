import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { SiteFooter, SiteNav } from '@/components/SiteNav';
import { breadcrumbLd, pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Privacy policy',
  description:
    'How TrimPulse collects, uses, stores and protects your account data, videos, transcripts, clips and billing details. No selling of personal data, no AI training on your content, no advertising cookies.',
  path: '/privacy',
});

const TOC = [
  { id: 'who-we-are', title: 'Who we are and scope' },
  { id: 'data-we-collect', title: 'Data we collect' },
  { id: 'how-we-use', title: 'How we use data and why' },
  { id: 'cookies', title: 'Cookies and local storage' },
  { id: 'ai-processing', title: 'AI processing' },
  { id: 'sharing', title: 'Who processes data for us' },
  { id: 'transfers', title: 'International transfers' },
  { id: 'retention', title: 'How long we keep data' },
  { id: 'security', title: 'How we protect data' },
  { id: 'your-rights', title: 'Your rights and choices' },
  { id: 'children', title: 'Children' },
  { id: 'changes', title: 'Changes to this policy' },
  { id: 'contact', title: 'Contact' },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen">
      <SiteNav minimal />
      <main id="main" className="container-tp section">
        <div className="mx-auto max-w-[760px]">
          <span className="eyebrow">Legal</span>
          <h1 className="h1-tp mt-4">Privacy policy</h1>
          <p className="mt-3 text-sm text-muted">Last updated: 22 December 2026</p>
          <p className="lead-tp mt-6 max-w-[680px]">
            This policy explains what personal data TrimPulse collects, why we collect it, who processes it for us and the
            choices you have. In short: we use your data to run the editor agent for you, we do not sell it, we do not use
            your videos or transcripts to train AI models, and we do not use advertising or tracking cookies.
          </p>

          <nav aria-label="On this page" className="mt-8 rounded-2xl border border-line bg-surface p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">On this page</p>
            <ol className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
              {TOC.map((item, i) => (
                <li key={item.id}>
                  <a href={`#${item.id}`} className="link text-ink-2">
                    {i + 1}. {item.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="prose-tp mt-10">
            <section id="who-we-are" className="scroll-mt-24">
              <h2>1. Who we are and scope</h2>
              <p>
                TrimPulse is an all-in-one AI editor agent for creators. It is operated by the operator of this TrimPulse
                deployment (&ldquo;TrimPulse&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo; or &ldquo;our&rdquo;), who decides how and why
                personal data is processed. This policy applies to this website, the studio and every plan, whether free or paid.
              </p>
              <p>
                Where the operator must name a legal entity and contact address under applicable law, the operator can provide
                those details on request. You can reach us through the <Link href="/contact">contact page</Link>.
              </p>
            </section>

            <section id="data-we-collect" className="scroll-mt-24">
              <h2>2. Data we collect</h2>
              <ul>
                <li>
                  <strong>Account data:</strong> your name, your email address and your password. Passwords are stored only as a
                  salted scrypt hash; we never store your password in plain text.
                </li>
                <li>
                  <strong>Your content:</strong> videos you upload, audio extracted for transcription, transcripts, suggested
                  clips, captions, edits and settings, rendered clips, cover images and other project files.
                </li>
                <li>
                  <strong>Usage records:</strong> uploaded minutes and credits charged, exported seconds, job status and error
                  messages, storage used, estimated processing cost and timestamps. These records enforce your plan limits and
                  power the usage meter in your account.
                </li>
                <li>
                  <strong>Billing data:</strong> when you subscribe, Stripe shares your Stripe customer ID, subscription ID, plan,
                  subscription status and current period end with us. Card details are entered on Stripe&rsquo;s checkout page and
                  never reach our servers.
                </li>
                <li>
                  <strong>Messages you send us:</strong> your name, email address, chosen topic and message when you use the{' '}
                  <Link href="/contact">contact form</Link>.
                </li>
                <li>
                  <strong>Technical data:</strong> one session cookie that keeps you signed in, and server logs that may include
                  your IP address, browser type, requested page and time of the request. We use logs for security, rate limiting
                  and debugging.
                </li>
              </ul>
            </section>

            <section id="how-we-use" className="scroll-mt-24">
              <h2>3. How we use data and why</h2>
              <ul>
                <li>
                  <strong>To provide the service</strong> — creating your account, transcribing your video, finding and editing
                  clips, rendering exports and storing your library. This is necessary to perform our contract with you.
                </li>
                <li>
                  <strong>To enforce plan limits and keep the service safe</strong> — credit balances, upload caps, storage quotas,
                  rate limits, abuse prevention and error logs. This is based on our legitimate interest in running a reliable,
                  secure service.
                </li>
                <li>
                  <strong>To process payments</strong> — starting subscriptions, managing renewals and cancellations through Stripe,
                  and keeping billing records. This is necessary for our contract with you and to meet legal and accounting
                  obligations.
                </li>
                <li>
                  <strong>To answer you</strong> — responding to messages sent through the contact form, including privacy requests.
                  This is based on our legitimate interest and on steps you ask for before entering into a contract.
                </li>
                <li>
                  <strong>To meet legal obligations</strong> — for example tax, accounting or lawful requests from authorities.
                </li>
              </ul>
              <p>
                We do not sell your personal data, we do not share it with advertisers or data brokers, and we do not use your
                videos, audio or transcripts to train AI models. We do not send marketing email today; if we ever do, we will only
                send it where the law allows and you can opt out at any time.
              </p>
            </section>

            <section id="cookies" className="scroll-mt-24">
              <h2>4. Cookies and local storage</h2>
              <p>
                We use one strictly necessary cookie to keep you signed in, and a browser storage entry to remember whether you
                chose light or dark mode. We do not use analytics, advertising, profiling or cross-site tracking cookies. Read the{' '}
                <Link href="/cookies">cookie policy</Link> for the full list, including the cookies Stripe sets on its own pages
                when you pay or manage a subscription.
              </p>
            </section>

            <section id="ai-processing" className="scroll-mt-24">
              <h2>5. AI processing</h2>
              <ul>
                <li>
                  Speech-to-text runs on the service&rsquo;s own server with an open-source Whisper model. Your video and audio do
                  not leave the deployment for transcription.
                </li>
                <li>
                  If the operator enables the optional AI editor, only transcript text is sent to OpenAI to help title and select
                  clips. Your video and audio are never sent to OpenAI.
                </li>
                <li>
                  Clip scores, titles and captions are automated estimates. They do not predict views, engagement or income, and
                  transcription can make mistakes. Review every clip before you publish it.
                </li>
              </ul>
            </section>

            <section id="sharing" className="scroll-mt-24">
              <h2>6. Who processes data for us</h2>
              <p>We share personal data only with service providers that help us run TrimPulse, and only as needed:</p>
              <ul>
                <li>
                  <strong>Stripe</strong> — payment processing, checkout, invoices and the billing portal. Stripe receives your
                  email, billing details and payment details to process your subscription.
                </li>
                <li>
                  <strong>Hosting and storage infrastructure</strong> — the servers, disks, databases, object storage and backups
                  the operator of this deployment uses to run TrimPulse.
                </li>
                <li>
                  <strong>OpenAI (optional)</strong> — only when the operator turns on the optional AI editor; receives transcript
                  text only.
                </li>
                <li>
                  <strong>Authorities and advisers</strong> — where required by law, or to establish, exercise or defend legal
                  claims.
                </li>
              </ul>
              <p>
                Each provider processes data under its own agreement with the operator. We do not sell personal data, and we do not
                share personal data with advertising networks.
              </p>
            </section>

            <section id="transfers" className="scroll-mt-24">
              <h2>7. International transfers</h2>
              <p>
                We and our providers may process personal data in countries other than the one where you live, including the
                United States. Where the law requires it, we rely on appropriate safeguards such as standard contractual clauses
                approved by the relevant authority. You can ask about these safeguards through the{' '}
                <Link href="/contact">contact page</Link>.
              </p>
            </section>

            <section id="retention" className="scroll-mt-24">
              <h2>8. How long we keep data</h2>
              <ul>
                <li>
                  <strong>Your content</strong> stays in your library until you delete the project. Deleting a project removes its
                  video, clips and exports from storage. Backups, if any, are overwritten on their normal rotation.
                </li>
                <li>
                  <strong>Account data</strong> is kept while your account exists. When you ask us to delete your account, we delete
                  or anonymize the account data within a reasonable period, unless the law requires us to keep specific records.
                </li>
                <li>
                  <strong>Usage records</strong> are kept while needed to enforce monthly limits, calculate billing, resolve
                  disputes and meet accounting obligations.
                </li>
                <li>
                  <strong>Contact messages</strong> are kept while needed to answer you and for a reasonable period afterwards as a
                  record of the request.
                </li>
                <li>
                  <strong>Billing records</strong> held by Stripe are kept as long as Stripe and tax law require.
                </li>
              </ul>
            </section>

            <section id="security" className="scroll-mt-24">
              <h2>9. How we protect data</h2>
              <p>
                Passwords are hashed with scrypt. Sessions use HTTP-only cookies with SameSite protection and are required for
                every private page. Uploads, clips, renders and cover images are served only after we check that the signed-in
                account owns the project. Card details never reach our servers; they are entered on Stripe&rsquo;s checkout page.
                No online service is perfectly secure, so use a unique password and keep it private.
              </p>
            </section>

            <section id="your-rights" className="scroll-mt-24">
              <h2>10. Your rights and choices</h2>
              <p>
                Depending on where you live (for example under the GDPR or UK GDPR, or the CCPA/CPRA in California), you may have
                the right to:
              </p>
              <ul>
                <li>ask what personal data we hold about you and get a copy of it;</li>
                <li>correct data that is wrong or incomplete;</li>
                <li>ask us to delete your account and personal data;</li>
                <li>receive your data in a portable format;</li>
                <li>restrict or object to certain processing, or withdraw consent where we relied on it;</li>
                <li>complain to your data protection authority.</li>
              </ul>
              <p>
                You can delete any project yourself from your dashboard at any time. For other requests, use the{' '}
                <Link href="/contact">contact page</Link> and pick the privacy topic. We may need to verify your identity before
                we act. We do not sell or share personal data for cross-context behavioral advertising, so there is nothing to opt
                out of, and we will not discriminate against you for exercising your rights.
              </p>
            </section>

            <section id="children" className="scroll-mt-24">
              <h2>11. Children</h2>
              <p>
                TrimPulse is not directed to children. You must be at least 18 years old, or the age of majority where you live, to
                use the service. We do not knowingly collect personal data from children. If you believe a child has created an
                account, contact us and we will delete it.
              </p>
            </section>

            <section id="changes" className="scroll-mt-24">
              <h2>12. Changes to this policy</h2>
              <p>
                We may update this policy as the service changes. We will post the new version on this page and change the
                &ldquo;Last updated&rdquo; date. If a change is significant, we will give notice by email or in the product before
                it takes effect where the law requires it.
              </p>
            </section>

            <section id="contact" className="scroll-mt-24">
              <h2>13. Contact</h2>
              <p>
                Questions about this policy or your data? Use the <Link href="/contact">contact page</Link> and choose the privacy
                topic. See also the <Link href="/terms">Terms of service</Link> and the <Link href="/cookies">Cookie policy</Link>.
              </p>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
      <JsonLd
        data={breadcrumbLd([
          { name: 'Home', path: '/' },
          { name: 'Privacy policy', path: '/privacy' },
        ])}
      />
    </div>
  );
}
