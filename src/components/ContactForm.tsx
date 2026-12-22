'use client';

import { useState } from 'react';
import { PREVIEW_MESSAGE } from '@/lib/runtime';

const TOPICS = ['General question', 'Billing and plans', 'Bug report', 'Partnership', 'Privacy request'] as const;

const MESSAGE_MIN = 10;
const MESSAGE_MAX = 2000;

export function ContactForm({ preview = false }: { preview?: boolean }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<string>(TOPICS[0]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (preview) return;
    setError(null);

    const cleanEmail = email.trim();
    const cleanMessage = message.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setError('Enter a valid email address so the team can reply.');
      return;
    }
    if (cleanMessage.length < MESSAGE_MIN) {
      setError(`Tell us a little more — at least ${MESSAGE_MIN} characters.`);
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: cleanEmail, topic, message: cleanMessage }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Could not send your message. Try again in a moment.');
        setBusy(false);
        return;
      }
      setSent(true);
      setName('');
      setEmail('');
      setTopic(TOPICS[0]);
      setMessage('');
      setBusy(false);
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div role="status" className="flex flex-col items-start">
        <span className="pill pill-good">Message received</span>
        <h2 className="h3-tp mt-4">Thank you — your message is saved.</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          Your message is stored for the TrimPulse team. Keep a copy of what you sent for your own records.
        </p>
        <button type="button" onClick={() => setSent(false)} className="btn btn-ghost mt-6">
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="w-full">
      <h2 className="h3-tp">Send a message</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">All fields except your name are needed.</p>

      {preview ? (
        <div role="status" className="mt-5 rounded-2xl border border-line bg-accent-soft px-4 py-3 text-sm leading-relaxed text-ink-2">
          <span className="font-semibold text-ink">The contact form is off on this hosted site.</span> {PREVIEW_MESSAGE}
        </div>
      ) : null}

      {error ? (
        <div role="alert" className="mt-5 rounded-2xl border border-[color:var(--bad)]/30 bg-bad-soft px-4 py-3 text-sm text-bad">
          {error}
        </div>
      ) : null}

      <div className="mt-6 space-y-4">
        <div>
          <label htmlFor="contact-name" className="label">
            Name <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            autoComplete="name"
            maxLength={80}
            className="input"
            placeholder="Alex Rivera"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="contact-email" className="label">
            Email
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            className="input"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="contact-topic" className="label">
            Topic
          </label>
          <select
            id="contact-topic"
            name="topic"
            required
            className="input"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          >
            {TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="contact-message" className="label">
              Message
            </label>
            <span className="text-xs tabular-nums text-muted" aria-hidden="true">
              {message.length}/{MESSAGE_MAX}
            </span>
          </div>
          <textarea
            id="contact-message"
            name="message"
            required
            minLength={MESSAGE_MIN}
            maxLength={MESSAGE_MAX}
            rows={6}
            className="input"
            placeholder="Tell us what you need help with, and include the email on your account if it is about billing."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            aria-describedby="contact-message-hint"
          />
          <p id="contact-message-hint" className="mt-1.5 text-xs text-muted">
            {MESSAGE_MIN} to {MESSAGE_MAX.toLocaleString('en-US')} characters. Do not include passwords or card details.
          </p>
        </div>
      </div>

      <button type="submit" disabled={busy || preview} className="btn btn-primary mt-6 w-full !h-12">
        {busy ? 'Sending…' : 'Send message'}
      </button>
      <p className="mt-3 text-center text-xs text-muted">Your message is stored in the TrimPulse database for the team.</p>
    </form>
  );
}
