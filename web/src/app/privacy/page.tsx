import Link from "next/link";

export const metadata = {
  title: "Privacy Policy — BizBridge",
  description: "Learn how BizBridge approaches privacy and personal information.",
};

export default function PrivacyPage() {
  return (
    <main className="policy-shell">
      <header className="policy-header"><Link className="brand" href="/"><span className="brand-mark">B.</span><span>biz<span className="brand-strong">bridge</span></span></Link><Link className="policy-back" href="/">Back to welcome</Link></header>
      <article className="policy-content">
        <div className="eyebrow">YOUR PRIVACY MATTERS</div>
        <h1>Privacy Policy</h1>
        <p className="policy-updated">Preview draft · Last updated: 9 December 2026</p>
        <div className="policy-notice"><strong>Important:</strong> BizBridge is currently a product preview. This draft explains the intended privacy approach; it must be checked against the final live features, service providers and applicable law before public launch.</div>

        <h2>1. Our privacy promise</h2>
        <p>We aim to collect only information needed to operate BizBridge. We do not sell customer phone numbers, email addresses or personal information to businesses or third parties for marketing. Viewing a listing or signing in must not, by itself, reveal your private contact details to a business or trigger an unsolicited call or message.</p>

        <h2>2. Information that may be processed</h2>
        <ul>
          <li><strong>Account information:</strong> your mobile number and authentication details when you choose to create or access an account using OTP.</li>
          <li><strong>Enquiry or booking information:</strong> the details you submit for a specific request, along with the business you selected and the consent choice you make.</li>
          <li><strong>Business listing information:</strong> business name, public description, category, services, prices and public business locations supplied by the business.</li>
          <li><strong>Technical information:</strong> limited device, log and diagnostic information needed for security, reliability and abuse prevention, subject to the final implementation.</li>
          <li><strong>Location:</strong> only when you choose a location-based feature and grant the relevant device or browser permission. You can also enter an area manually.</li>
        </ul>

        <h2>3. How information is used</h2>
        <p>Information may be used to provide search, profiles, account access, a specific enquiry or booking you request, platform security, support and service improvements. Optional marketing messages, if introduced, will require a separate opt-in and an easy way to withdraw it.</p>

        <h2>4. When a business can receive your information</h2>
        <p>A business should receive only the information needed for the particular enquiry or booking you intentionally send to it, after a clear explanation of what will be shared and your affirmative choice. We do not provide businesses with customer lists, browsing histories or phone numbers for cold calling. No contact details should be shared merely because you opened a profile or signed in.</p>

        <h2>5. Permissions</h2>
        <p>We do not ask for every device permission at first launch. Location, camera, photo library or notification access should be requested at the moment you choose a feature that needs it. You can deny optional permissions and continue using other parts of the platform.</p>

        <h2>6. Storage, security and service providers</h2>
        <p>BizBridge is intended to use access controls and reasonable technical and organisational safeguards. Some platform functions may rely on infrastructure or communication providers. The final policy will identify relevant providers, retention periods and any cross-border processing before launch. No online service can promise absolute security.</p>

        <h2>7. Your choices and rights</h2>
        <p>You should be able to access and correct relevant account information, withdraw optional consent, manage notification preferences, and request account deletion, subject to lawful retention requirements. Contact and in-product request routes will be published before launch.</p>

        <h2>8. Children</h2>
        <p>BizBridge is not designed for independent use by children. A parent or guardian should assist where applicable. The final service will publish age-related rules before launch.</p>

        <h2>9. Changes and contact</h2>
        <p>We may update this policy as features change. We will show the effective date and provide a suitable notice for material changes. A verified privacy contact and grievance route must be added before public launch.</p>

        <div className="policy-notice"><strong>Before launch:</strong> The operator&apos;s legal name, privacy contact, grievance contact, data-retention schedule, vendor list and final user-rights process still need to be confirmed. This preview text is not a substitute for legal review.</div>
        <Link className="button button-primary" href="/">Back to BizBridge</Link>
      </article>
    </main>
  );
}
