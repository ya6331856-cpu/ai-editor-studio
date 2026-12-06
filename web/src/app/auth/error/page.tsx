import Link from "next/link";

export default function AuthErrorPage() {
  return (
    <main className="auth-page auth-message-page">
      <section className="auth-panel">
        <Link className="brand auth-brand" href="/">
          <span className="brand-mark">F</span><span>FutureNet <b>Social</b></span>
        </Link>
        <div className="auth-kicker">SECURE ACCOUNT</div>
        <h1>That link could not be verified.</h1>
        <p className="auth-intro">It may have expired or already been used. Return to sign in and request a fresh email.</p>
        <Link className="auth-submit auth-link-button" href="/login">Back to sign in <span>↗</span></Link>
      </section>
    </main>
  );
}
