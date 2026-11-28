'use client';
import { useState } from 'react';
import { enquirySchema } from '@/lib/validation';
export function EnquiryForm({
  interest = '',
  categories,
  title,
}: {
  interest?: string;
  categories: string[];
  title: string;
}) {
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [success, setSuccess] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const valid = enquirySchema.safeParse(data);
    if (!valid.success) {
      setFeedback(valid.error.issues[0].message);
      return;
    }
    setPending(true);
    setFeedback('');
    try {
      const r = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(valid.data),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setSuccess(true);
      setFeedback(j.message);
      form.reset();
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : 'Unable to submit your enquiry.');
    } finally {
      setPending(false);
    }
  }
  return (
    <form className="enquiry-form" onSubmit={submit}>
      <p className="eyebrow">WHOLESALE ENQUIRY</p>
      <h2>{title}</h2>
      <p>Fields marked * are required.</p>
      <div className="form-grid">
        <label>
          Full name *
          <input
            name="name"
            autoComplete="name"
            required
            minLength={2}
            maxLength={120}
            placeholder="Your full name"
          />
        </label>
        <label>
          Company / shop name *
          <input
            name="company"
            autoComplete="organization"
            required
            minLength={2}
            maxLength={160}
            placeholder="Your business name"
          />
        </label>
        <label>
          Phone number *
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            maxLength={40}
            placeholder="01XXXXXXXXX"
          />
        </label>
        <label>
          Email <span>(optional)</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            placeholder="you@company.com"
          />
        </label>
        <label>
          Product or category interest *
          <input
            name="interest"
            list="category-options"
            defaultValue={interest}
            required
            minLength={2}
            maxLength={200}
            placeholder="Select or describe your interest"
          />
          <datalist id="category-options">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
        <label>
          Estimated quantity <span>(optional)</span>
          <input name="quantity" maxLength={80} placeholder="e.g. 100 pairs" />
        </label>
        <label className="full-field">
          Your message *
          <textarea
            name="message"
            rows={5}
            required
            minLength={10}
            maxLength={4000}
            placeholder="Tell us about the footwear, styles or requirements you would like to discuss."
          />
        </label>
      </div>
      <div className="honeypot" aria-hidden="true">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <button className="button dark" disabled={pending}>
        {pending ? 'Sending your enquiry…' : 'Send wholesale enquiry'}
      </button>
      <p className="form-privacy">Your details are used to respond to your business enquiry.</p>
      {feedback && (
        <p role="status" className={success ? 'feedback success' : 'feedback error'}>
          {feedback}
        </p>
      )}
    </form>
  );
}
