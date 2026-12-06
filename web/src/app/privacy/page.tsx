import Link from "next/link";

export const metadata = {
  title: "Privacy Notice | FutureNet Social",
  description: "Preview privacy notice for FutureNet Social.",
};

const sections = [
  {
    title: "1. Who this notice is for",
    body: "This preview notice describes how FutureNet Social, a project developed under the FutureNet Labs name, is expected to handle information when you use the features currently available. The legal operator identity and privacy contact channel will be added before public registration opens.",
  },
  {
    title: "2. Information you provide",
    body: "Depending on the features you use, this may include your email address and authentication data, profile name, username, biography and avatar, posts, comments, reactions, follows, messages, and voice notes. Do not upload information about another person unless you have a lawful basis and permission to do so.",
  },
  {
    title: "3. Information created when you use the service",
    body: "The service and its hosting or security providers may process technical information needed to run and protect the platform, such as device and browser details, IP address, timestamps, diagnostic events, and security logs. The exact analytics and cookie practices will be documented before public launch.",
  },
  {
    title: "4. How information is used",
    body: "Information is used to create and secure accounts, show profiles and content, deliver messages, operate features you request, maintain service reliability, prevent abuse, troubleshoot errors, and meet legal obligations. We do not currently offer public advertising or creator payouts in this preview.",
  },
  {
    title: "5. Private messages and voice notes",
    body: "Messages and voice notes are stored so conversation participants can use the messaging feature. Access controls are intended to limit access to conversation members. The current messaging service does not promise end-to-end encryption. Avoid sending passwords, one-time codes, financial credentials, or other highly sensitive information.",
  },
  {
    title: "6. Service providers and sharing",
    body: "We use infrastructure providers to host and operate the service, including Supabase for authentication, database, realtime messaging, and storage functions. Providers process information to deliver their services under their own terms and applicable agreements. Information may also be disclosed when required by law, to protect users or the service, or as part of a business transfer subject to applicable law. We do not sell personal information.",
  },
  {
    title: "7. AI features",
    body: "AI-assisted features are part of the product roadmap. Before any feature sends your content or personal information to an AI provider, the relevant feature, purpose, provider role, and available controls must be explained to you. Do not assume private content is analysed by AI unless the product clearly tells you and you choose to use that feature.",
  },
  {
    title: "8. Storage, security, and retention",
    body: "We use access controls and reasonable technical measures designed to protect information. No online service can guarantee absolute security. Information is retained for as long as needed to operate the feature, meet legal obligations, resolve disputes, and protect the service. Detailed retention periods and account deletion steps will be published before registration reopens.",
  },
  {
    title: "9. Your choices and rights",
    body: "Depending on the laws that apply to you, you may have rights to access, correct, delete, or otherwise control personal information. The self-service privacy controls and a working channel for privacy requests must be published before public registration opens. You can avoid sharing optional profile or post content in the meantime.",
  },
  {
    title: "10. Children and regional requirements",
    body: "The service is not currently open for public registration. Before launch, age eligibility, parental or guardian consent where required, child-safety measures, and country-specific privacy requirements will be reviewed and clearly described.",
  },
  {
    title: "11. Changes and contact",
    body: "This notice may change as features are built. Material updates will be reflected on this page. Before registration reopens, we will publish the legal operator identity, a working privacy contact channel, and any required grievance or privacy-request process.",
  },
];

export default function PrivacyPage() {
  return (
    <main className="policy-page">
      <header className="policy-top">
        <Link className="brand" href="/"><span className="brand-mark">F</span><span>FutureNet <b>Social</b></span></Link>
        <Link className="policy-back" href="/login">Sign in</Link>
      </header>
      <article className="policy-content">
        <p className="policy-kicker">FUTURENET LABS · PRE-LAUNCH PREVIEW</p>
        <h1>Privacy Notice</h1>
        <p className="policy-lead">A plain-language overview of information used by the FutureNet Social preview.</p>
        <p className="policy-date">Last updated: 6 December 2026</p>
        <div className="policy-notice" role="note">
          <strong>Registration is still paused.</strong>
          <span>This is a preview notice, not a final compliance statement. The operator identity, privacy contact, retention schedule, and launch-specific disclosures must be completed and reviewed before registration opens.</span>
        </div>
        {sections.map((section) => (
          <section className="policy-section" key={section.title}>
            <h2>{section.title}</h2>
            <p>{section.body}</p>
          </section>
        ))}
        <nav className="policy-related" aria-label="Related policies">
          <Link href="/terms">Read the Terms of Service</Link>
          <Link href="/login">Back to sign in</Link>
        </nav>
      </article>
    </main>
  );
}
