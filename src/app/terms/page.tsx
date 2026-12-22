import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { SiteFooter, SiteNav } from '@/components/SiteNav';
import { breadcrumbLd, pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Terms of service',
  description:
    'The terms that apply when you use TrimPulse: your account, credits and plans, Stripe subscriptions, your content, acceptable use, AI output and liability.',
  path: '/terms',
});

const TOC = [
  { id: 'agreement', title: 'Agreement and eligibility' },
  { id: 'account', title: 'Your account' },
  { id: 'service', title: 'The service' },
  { id: 'credits', title: 'Credits and plans' },
  { id: 'billing', title: 'Subscriptions, billing and cancellation' },
  { id: 'your-content', title: 'Your content and licence' },
  { id: 'acceptable-use', title: 'Acceptable use' },
  { id: 'ai-output', title: 'AI output and no guarantees' },
  { id: 'third-parties', title: 'Third-party services' },
  { id: 'availability', title: 'Availability and changes' },
  { id: 'termination', title: 'Suspension and termination' },
  { id: 'disclaimers', title: 'Disclaimers' },
  { id: 'liability', title: 'Limitation of liability' },
  { id: 'indemnity', title: 'Indemnity' },
  { id: 'law', title: 'Governing law and disputes' },
  { id: 'changes', title: 'Changes to these terms' },
  { id: 'contact', title: 'Contact' },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen">
      <SiteNav minimal />
      <main id="main" className="container-tp section">
        <div className="mx-auto max-w-[760px]">
          <span className="eyebrow">Legal</span>
          <h1 className="h1-tp mt-4">Terms of service</h1>
          <p className="mt-3 text-sm text-muted">Last updated: 22 December 2026</p>
          <p className="lead-tp mt-6 max-w-[680px]">
            These terms are the agreement between you and the operator of this TrimPulse deployment. They cover your account,
            credits and plans, subscriptions handled by Stripe, the content you upload and the limits of what the AI editor agent
            can promise. By creating an account or using the service, you agree to them.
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
            <section id="agreement" className="scroll-mt-24">
              <h2>1. Agreement and eligibility</h2>
              <p>
                TrimPulse is operated by the operator of this TrimPulse deployment (&ldquo;TrimPulse&rdquo;, &ldquo;we&rdquo;,
                &ldquo;us&rdquo; or &ldquo;our&rdquo;). You must be at least 18 years old, or the age of majority where you live, to
                create an account or use the service. If you use TrimPulse for an organisation, you confirm you may accept these
                terms for it.
              </p>
            </section>

            <section id="account" className="scroll-mt-24">
              <h2>2. Your account</h2>
              <ul>
                <li>Give accurate information and keep your email address up to date.</li>
                <li>Keep your password private and do not share your account. You are responsible for what happens under it.</li>
                <li>Tell us through the <Link href="/contact">contact page</Link> if you believe someone else has accessed it.</li>
                <li>One person or organisation per account; do not create accounts to get around plan limits.</li>
              </ul>
            </section>

            <section id="service" className="scroll-mt-24">
              <h2>3. The service</h2>
              <p>
                TrimPulse is an all-in-one AI editor agent. You upload a long video and the service transcribes it, finds the
                strongest moments, cuts short clips, writes titles and word-timed captions, reframes them to 9:16, 1:1 or 16:9,
                adds music that lowers under your voice, and renders MP4 files, SRT subtitle files and cover images. You can adjust
                every clip in the studio before you export it.
              </p>
              <p>
                The service is provided &ldquo;as is&rdquo;. We work to keep it available and accurate, but we do not guarantee
                uninterrupted or error-free operation, and features may change as we improve the product.
              </p>
            </section>

            <section id="credits" className="scroll-mt-24">
              <h2>4. Credits and plans</h2>
              <ul>
                <li>
                  One credit is one minute of uploaded source video, rounded up per upload. A 12-minute video costs 12 credits.
                </li>
                <li>
                  Credits are deducted when an upload is accepted, after we confirm the file is a readable video and within your
                  plan limits. If we reject the file, nothing is charged.
                </li>
                <li>
                  Credits reset at the start of each calendar month (UTC). Unused credits do not roll over. Edits, caption styles,
                  music tracks and MP4, SRT and cover exports are included in the plan.
                </li>
                <li>
                  Failed exports never cost credits. If processing fails after credits were charged, the upload&rsquo;s credits are
                  refunded to your monthly balance automatically.
                </li>
                <li>
                  Each upload size, length, resolution, storage and per-upload clip limit is enforced by the server for your plan.
                  Current plans and prices are listed on the <Link href="/pricing">pricing page</Link> and charged in US dollars.
                </li>
                <li>All plans are self-serve. The Free plan costs $0 and needs no card.</li>
              </ul>
            </section>

            <section id="billing" className="scroll-mt-24">
              <h2>5. Subscriptions, billing and cancellation</h2>
              <ul>
                <li>
                  Paid plans are monthly subscriptions billed in advance through Stripe. They renew automatically each month until
                  you cancel.
                </li>
                <li>
                  You can change or cancel your plan at any time from the Stripe billing portal in your settings. Cancelling stops
                  future renewals; at the end of the paid period your account returns to the Free plan limits, and your existing
                  files stay in your library.
                </li>
                <li>
                  Fees already paid are non-refundable except where the law requires a refund. If you cancel, you keep access to the
                  paid features until the end of the period you paid for.
                </li>
                <li>
                  We may change prices or plan limits. We will give notice before your next renewal, and the change applies from
                  that renewal unless you cancel.
                </li>
                <li>Prices are exclusive of taxes; Stripe may add applicable taxes at checkout. Promotion codes are subject to their terms.</li>
              </ul>
            </section>

            <section id="your-content" className="scroll-mt-24">
              <h2>6. Your content and licence</h2>
              <p>
                You keep ownership of the videos you upload and the clips you make. You give us a limited licence to store,
                transcribe, process, render, display and deliver that content only to provide the service to you. You confirm that
                you own your uploads or have the permissions needed to use them, including any footage, voices and music in them.
                You can delete a project at any time from your dashboard.
              </p>
            </section>

            <section id="acceptable-use" className="scroll-mt-24">
              <h2>7. Acceptable use</h2>
              <p>Do not use TrimPulse to upload, process or publish content that:</p>
              <ul>
                <li>is illegal, or infringes someone else&rsquo;s copyright, trademark, privacy or other rights;</li>
                <li>sexualizes minors, promotes violence or harasses, threatens or defames others;</li>
                <li>is intended to deceive, impersonate or commit fraud, or spreads malware;</li>
                <li>you do not have permission to record or use.</li>
              </ul>
              <p>
                Do not try to break or bypass usage limits, rate limits or security controls; disrupt other users; resell or
                white-label access without permission; or reverse-engineer the service except as the law allows.
              </p>
            </section>

            <section id="ai-output" className="scroll-mt-24">
              <h2>8. AI output and no guarantees</h2>
              <p>
                Clip scores, suggested moments, titles, hooks, descriptions and captions are automated estimates. They do not
                predict views, engagement, reach or income, and transcription can make mistakes. TrimPulse does not guarantee that a
                clip will perform, go viral or earn money. Review every clip before you publish it. You are responsible for what you
                post and where you post it.
              </p>
            </section>

            <section id="third-parties" className="scroll-mt-24">
              <h2>9. Third-party services</h2>
              <ul>
                <li>
                  <strong>Stripe</strong> processes payments, receipts and the billing portal under its own terms and privacy policy.
                </li>
                <li>
                  <strong>Hosting and storage</strong> are provided by the infrastructure the operator deploys TrimPulse on.
                </li>
                <li>
                  <strong>OpenAI</strong> is used only if the operator turns on the optional AI editor, and then only transcript text
                  is sent. See the <Link href="/privacy">privacy policy</Link> for details.
                </li>
              </ul>
            </section>

            <section id="availability" className="scroll-mt-24">
              <h2>10. Availability and changes</h2>
              <p>
                We may perform maintenance, update the service, or adjust limits and features. We may limit usage that threatens the
                stability of the service or breaks these terms. Where a change materially reduces a paid feature you rely on, we
                will give reasonable notice and you may cancel before it takes effect.
              </p>
            </section>

            <section id="termination" className="scroll-mt-24">
              <h2>11. Suspension and termination</h2>
              <p>
                You can stop using the service at any time and cancel a paid plan from the billing portal. We may suspend or close
                an account that breaks these terms or puts the service or other people at risk. Where lawful and reasonable, we
                will tell you why. You can ask for a copy of your content before closure where the law gives you that right.
              </p>
            </section>

            <section id="disclaimers" className="scroll-mt-24">
              <h2>12. Disclaimers</h2>
              <p>
                To the extent permitted by law, the service is provided without warranties of any kind, whether express or implied.
                We do not warrant that the service will be uninterrupted, secure or error-free, or that transcripts, captions,
                scores or exports will be accurate or fit for a particular purpose.
              </p>
            </section>

            <section id="liability" className="scroll-mt-24">
              <h2>13. Limitation of liability</h2>
              <p>
                To the extent permitted by law, TrimPulse is not liable for indirect or consequential losses, lost profits, lost
                revenue, lost views, lost content or goodwill. Our total liability for any claim connected to the service is
                limited to the amount you paid us in the three months before the event that gave rise to the claim. Nothing in these
                terms limits liability that cannot be limited by law, including liability for fraud or for death or personal injury
                caused by negligence.
              </p>
            </section>

            <section id="indemnity" className="scroll-mt-24">
              <h2>14. Indemnity</h2>
              <p>
                You agree to cover claims, losses and reasonable costs from third parties that arise from the content you upload or
                publish, or from your breach of these terms or of someone else&rsquo;s rights, to the extent that is permitted by
                law.
              </p>
            </section>

            <section id="law" className="scroll-mt-24">
              <h2>15. Governing law and disputes</h2>
              <p>
                These terms are governed by the laws of the operator&rsquo;s principal place of business, and the courts there have
                jurisdiction over disputes, unless mandatory consumer law in your country of residence gives you the right to bring
                a claim in your local courts or under local law. If a provision is unenforceable, the rest stays in force.
              </p>
            </section>

            <section id="changes" className="scroll-mt-24">
              <h2>16. Changes to these terms</h2>
              <p>
                We may update these terms as the service changes. We will post the new version here and update the &ldquo;Last
                updated&rdquo; date. If a change is significant, we will notify you by email or in the product before it takes
                effect where the law requires it. Continuing to use the service after a change means you accept the updated terms.
              </p>
            </section>

            <section id="contact" className="scroll-mt-24">
              <h2>17. Contact</h2>
              <p>
                Questions about these terms? Use the <Link href="/contact">contact page</Link>. See also the{' '}
                <Link href="/privacy">Privacy policy</Link> and the <Link href="/cookies">Cookie policy</Link>.
              </p>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
      <JsonLd
        data={breadcrumbLd([
          { name: 'Home', path: '/' },
          { name: 'Terms of service', path: '/terms' },
        ])}
      />
    </div>
  );
}
