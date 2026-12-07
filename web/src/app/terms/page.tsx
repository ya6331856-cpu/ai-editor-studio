import Link from "next/link";

export const metadata = {
  title: "Terms of Service | FutureNet Social",
  description: "Preview terms for using FutureNet Social.",
};

const sections = [
  {
    title: "1. About this preview",
    body: "FutureNet Social is an early-stage social platform operated under the FutureNet Labs name. Features may be incomplete, changed, suspended, or removed while the service is being developed. This preview is not a promise that any planned feature will be delivered.",
  },
  {
    title: "2. Accounts and eligibility",
    body: "You must provide accurate information, keep your sign-in details secure, and use the service only where you are legally allowed to do so. You are responsible for activity carried out through your account. Do not share your password, verification codes, or recovery links with anyone. Registration is currently paused.",
  },
  {
    title: "3. Your content",
    body: "You retain ownership of content you create, subject to rights belonging to other people. By submitting content, you give FutureNet Social permission to host, store, reproduce, and display it only as needed to operate, secure, and improve the features you choose to use. You must have the rights and permissions needed to upload or share that content.",
  },
  {
    title: "4. Acceptable use",
    body: "Do not use the service to break the law, threaten or harass people, impersonate others, distribute malware, infringe intellectual property, invade privacy, manipulate engagement, spam users, or interfere with the platform. Do not attempt to bypass security controls or access another person's account or private content.",
  },
  {
    title: "5. Messages and privacy",
    body: "Use care when sharing private or sensitive information. Direct messages and voice notes are intended for the participants in a conversation, but the current service does not promise end-to-end encryption. Do not assume that content is immune from lawful requests, security incidents, or technical failure.",
  },
  {
    title: "6. AI-assisted features",
    body: "AI features may produce inaccurate, incomplete, or inappropriate suggestions. You are responsible for reviewing generated material before using or publishing it. The optional AI Assistant sends the message you type and up to six earlier messages (seven messages total at most) to Google's Gemini API only after you give consent in the product. Google's free-tier Gemini API data may be used to improve Google products; do not send passwords, OTPs, financial credentials, confidential information, or private information about other people. Read the Privacy Notice and Google's applicable terms before using the AI feature. AI suggestions do not replace your judgement. The current assistant cannot publish posts, send messages, or make payments. Any future feature that sends, publishes, schedules, or otherwise acts on your behalf must require the permissions and confirmations shown in the product.",
  },
  {
    title: "7. Availability and changes",
    body: "We may update, limit, suspend, or discontinue features to maintain safety, security, or the service. We will take reasonable steps to communicate material changes when appropriate. We do not guarantee uninterrupted access or permanent storage of content.",
  },
  {
    title: "8. Enforcement and account closure",
    body: "We may restrict or suspend access when reasonably necessary to address abuse, security risks, legal requirements, or violations of these terms. You may stop using the service at any time. Account deletion and data-retention processes will be explained before public registration opens.",
  },
  {
    title: "9. Disclaimers and liability",
    body: "To the extent permitted by applicable law, the preview is provided on an as-available basis without guarantees that it will be error-free, uninterrupted, or suitable for a particular purpose. Nothing in these terms excludes rights or remedies that cannot legally be excluded.",
  },
  {
    title: "10. Governing terms and contact",
    body: "These preview terms are subject to applicable laws. Before registration reopens, this page will be completed with the legal operator identity, a working contact channel, and any additional jurisdiction-specific terms required for launch.",
  },
];

export default function TermsPage() {
  return (
    <main className="policy-page">
      <header className="policy-top">
        <Link className="brand" href="/"><span className="brand-mark">F</span><span>FutureNet <b>Social</b></span></Link>
        <Link className="policy-back" href="/login">Sign in</Link>
      </header>
      <article className="policy-content">
        <p className="policy-kicker">FUTURENET LABS · PRE-LAUNCH PREVIEW</p>
        <h1>Terms of Service</h1>
        <p className="policy-lead">These draft terms explain the basic rules for using the FutureNet Social preview.</p>
        <p className="policy-date">Last updated: 7 December 2026</p>
        <div className="policy-notice" role="note">
          <strong>Registration is still paused.</strong>
          <span>This is a preview document, not final legal advice. The legal operator details, contact channel, and launch-specific terms must be completed and reviewed before account registration opens.</span>
        </div>
        {sections.map((section) => (
          <section className="policy-section" key={section.title}>
            <h2>{section.title}</h2>
            <p>{section.body}</p>
          </section>
        ))}
        <nav className="policy-related" aria-label="Related policies">
          <Link href="/privacy">Read the Privacy Notice</Link>
          <Link href="/login">Back to sign in</Link>
        </nav>
      </article>
    </main>
  );
}
