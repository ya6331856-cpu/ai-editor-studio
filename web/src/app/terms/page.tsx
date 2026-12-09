import Link from "next/link";

export const metadata = {
  title: "Terms & Conditions — BizBridge",
  description: "Read the preview terms for using BizBridge.",
};

export default function TermsPage() {
  return (
    <main className="policy-shell">
      <header className="policy-header"><Link className="brand" href="/"><span className="brand-mark">B.</span><span>biz<span className="brand-strong">bridge</span></span></Link><Link className="policy-back" href="/">Back to welcome</Link></header>
      <article className="policy-content">
        <div className="eyebrow">CLEAR RULES, BETTER CONNECTIONS</div>
        <h1>Terms & Conditions</h1>
        <p className="policy-updated">Preview draft · Last updated: 9 December 2026</p>
        <div className="policy-notice"><strong>Important:</strong> BizBridge is currently a product preview. These draft terms need legal review and completion of operator/contact details before public launch.</div>

        <h2>1. About BizBridge</h2>
        <p>BizBridge is being developed as a platform to discover local businesses, view public business information and, when available, contact a business through a user-initiated enquiry or booking. Some listings, ratings, map positions and interactions in the preview may be illustrative or demo content, not real-world claims.</p>

        <h2>2. Using the platform</h2>
        <p>You agree to use BizBridge lawfully and respectfully. Do not misuse the platform, interfere with its security, submit misleading information, scrape personal information, impersonate another person or use the service to harass or spam others.</p>

        <h2>3. Accounts and OTP</h2>
        <p>Browsing public information may be available without an account. Certain actions, such as submitting an enquiry, booking, messaging or saving favourites, may require account verification. Keep your one-time password private and do not share it with anyone. You are responsible for activity performed through your account, subject to applicable law.</p>

        <h2>4. Business listings</h2>
        <p>Businesses are responsible for the accuracy and legality of the information they submit, including services, prices, operating details and images. A listing is not automatically verified merely because it appears on BizBridge. Verification status must be displayed accurately.</p>

        <h2>5. Enquiries and contact sharing</h2>
        <p>BizBridge should share enquiry information only with the business you select and only after clearly describing what will be shared and obtaining your affirmative choice. Viewing a listing or signing in does not authorise a business to call or message you. Do not include sensitive information in an enquiry unless it is necessary.</p>

        <h2>6. Availability and third parties</h2>
        <p>The preview may change, be interrupted or contain incomplete information. BizBridge may link to or rely on third-party services; their services are governed by their own terms and privacy notices. BizBridge does not guarantee the quality, availability, price or outcome of a service offered by an independent business.</p>

        <h2>7. Intellectual property and content</h2>
        <p>BizBridge branding, software and original platform content are protected by applicable intellectual-property laws. You must have the rights needed to submit any text, logo, photo or other content you provide and must not upload unlawful or infringing material.</p>

        <h2>8. Suspension and reporting</h2>
        <p>We may restrict access where reasonably necessary to protect users, investigate abuse, comply with law or maintain platform security. A reporting and appeal process should be provided as the live service is completed.</p>

        <h2>9. Liability and governing terms</h2>
        <p>Nothing in these draft terms excludes rights or remedies that cannot lawfully be excluded. Final provisions covering liability, dispute handling, governing law and jurisdiction must be completed by the platform operator with qualified legal advice before launch.</p>

        <h2>10. Updates and contact</h2>
        <p>We may revise these terms as the platform evolves. Material changes should be communicated clearly and, where required, fresh acceptance should be requested. The operator&apos;s legal name and contact details will be added before public launch.</p>

        <div className="policy-notice"><strong>Before launch:</strong> Operator identity, registered/contact address, support route, complaint handling, dispute process and final legal wording remain to be confirmed. Do not treat this preview as a final enforceable contract.</div>
        <Link className="button button-primary" href="/">Back to BizBridge</Link>
      </article>
    </main>
  );
}
