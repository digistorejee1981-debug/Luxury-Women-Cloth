import { useState, type FormEvent } from 'react';
import { ArrowLeft, Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { ResilientImage } from './ResilientImage.tsx';

export function AboutView() {
  const { policies, setActiveView, scrollToCatalog } = useStore();
  return (
    <div className="bg-white dark:bg-zinc-950 py-12 sm:py-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <button
          type="button"
          onClick={() => setActiveView('store')}
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Storefront
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-6 space-y-4">
            <p className="text-xs font-medium tracking-[0.2em] text-stone-600 dark:text-stone-400">OUR HERITAGE</p>
            <h1 className="font-display text-3xl sm:text-4xl font-medium text-zinc-950 dark:text-white leading-tight">
              Quiet Architectural Tailoring for Modern Women
            </h1>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed">
              {policies?.brandStory}
            </p>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 italic">{policies?.atelierQuote}</p>
            <button
              type="button"
              onClick={() => scrollToCatalog('All Products')}
              className="mt-2 px-6 py-3 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold tracking-wider rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
            >
              EXPLORE THE COLLECTION
            </button>
          </div>
          <div className="md:col-span-6 aspect-[3/4] rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-900">
            <ResilientImage
              src="/src/assets/images/editorial_atelier_lookbook_1796896544710.jpg"
              alt="Maison Véra Atelier Craftsmanship"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ContactView() {
  const { policies, setActiveView, pushToast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      if (!res.ok) throw new Error('Unable to send inquiry.');
      setSentSuccess(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      pushToast('Message sent to Maison Véra concierge');
    } catch {
      pushToast('Could not send message. Please try again.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-zinc-50 dark:bg-zinc-950 py-12 sm:py-16 min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setActiveView('store')}
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Storefront
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-stone-600 dark:text-stone-400">CLIENT CONCIERGE</p>
              <h1 className="font-display text-3xl font-medium text-zinc-950 dark:text-white mt-1">Contact Us</h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-300 mt-2">
                Our styling specialists and order care desk respond Monday through Saturday, 10 AM – 7 PM IST.
              </p>
            </div>
            <div className="space-y-4 text-sm text-zinc-700 dark:text-zinc-300">
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 mt-1 text-zinc-800 dark:text-zinc-200 shrink-0" />
                <span>{policies?.contactEmail || 'concierge@maisonvera.com'}</span>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 mt-1 text-zinc-800 dark:text-zinc-200 shrink-0" />
                <span>{policies?.contactPhone || '+91 22 4890 3210'}</span>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 mt-1 text-zinc-800 dark:text-zinc-200 shrink-0" />
                <span>{policies?.contactAddress}</span>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 sm:p-8 space-y-4"
          >
            <h2 className="font-display text-xl font-medium text-zinc-950 dark:text-white">Send a Message</h2>
            {sentSuccess && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs text-emerald-800 dark:text-emerald-300">
                Thank you for reaching out. Our concierge team has logged your inquiry.
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name"
                className="px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
              />
            </div>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject (Sizing, Order Support, Private Styling)"
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
            />
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How may we assist you?"
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
            />
            <button
              type="submit"
              disabled={sending}
              className="px-7 py-3 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold tracking-wider rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
            >
              {sending ? 'SENDING...' : 'SEND MESSAGE'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function PolicyView() {
  const { selectedPolicy, policies, setActiveView } = useStore();

  const titles: Record<string, string> = {
    faqs: 'Frequently Asked Questions',
    shippingPolicy: 'Shipping & Delivery Policy',
    returnPolicy: 'Return & Refund Policy',
    privacyPolicy: 'Privacy Policy',
    termsConditions: 'Terms & Conditions',
    disclaimer: 'Disclaimer',
    cancellationPolicy: 'Cancellation Policy',
  };

  return (
    <div className="bg-white dark:bg-zinc-950 py-12 sm:py-16 min-h-[70vh]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <button
          type="button"
          onClick={() => setActiveView('store')}
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Storefront
        </button>

        <p className="text-xs font-medium tracking-[0.2em] text-stone-600 dark:text-stone-400">CLIENT CARE & LEGAL</p>
        <h1 className="font-display text-3xl font-medium text-zinc-950 dark:text-white mt-1 mb-6">
          {titles[selectedPolicy] || 'Store Policy'}
        </h1>

        {selectedPolicy === 'faqs' ? (
          <div className="space-y-4">
            {(policies?.faqs || []).map((f) => (
              <div key={f.id} className="p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-1.5">
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">{f.question}</h2>
                <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">{f.answer}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 sm:p-8 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
            {policies ? policies[selectedPolicy] : ''}
          </div>
        )}
      </div>
    </div>
  );
}
