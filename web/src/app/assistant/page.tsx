import type { Metadata } from "next";
import Link from "next/link";
import AssistantChat from "./AssistantChat";

export const metadata: Metadata = {
  title: "FutureNet AI Assistant | FutureNet Social",
  description: "Meet the planned FutureNet AI companion for content creation, creator insights, planning, and safer workflows.",
};
import styles from "./assistant.module.css";

const capabilities = [
  {
    number: "01",
    title: "Create with confidence",
    description: "Turn a rough idea into a post draft, title, caption, or content outline that you can review and edit.",
    tag: "Content creation",
  },
  {
    number: "02",
    title: "Plan your next move",
    description: "Build a practical content calendar and get suggestions based on the goals you choose.",
    tag: "Planning",
  },
  {
    number: "03",
    title: "Understand your progress",
    description: "Explain your real Creator Studio numbers in simple language and highlight useful next steps.",
    tag: "Creator insights",
  },
  {
    number: "04",
    title: "Stay on top of conversations",
    description: "Prepare message replies and organise your inbox. Sending remains under your control.",
    tag: "Smart inbox",
  },
];

export default function AssistantPage() {
  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <Link className={styles.brand} href="/">
          <span className={styles.mark}>F</span>
          <span className={styles.brandName}>FutureNet <b>Social</b></span>
        </Link>
        <Link className={styles.backLink} href="/">Back to feed <span aria-hidden="true">↗</span></Link>
      </header>

      <div className={styles.content}>
        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            <span className={styles.eyebrow}>FUTURENET INTELLIGENCE</span>
            <h1>Your ideas.<br />A little more momentum.</h1>
            <p className={styles.lead}>
              A creative companion designed to help you plan, write, learn from your progress,
              and manage busywork — while you stay in control.
            </p>
            <div className={styles.status} role="status">
              <span className={styles.statusDot} />
              AI connection status is shown below
            </div>
          </div>
          <div className={styles.orb} aria-hidden="true">
            <span className={styles.orbCore}>✦</span>
            <i className={styles.orbitOne} />
            <i className={styles.orbitTwo} />
          </div>
        </section>

        <AssistantChat />

        <section className={styles.section}>
          <div className={styles.sectionHeading}>
            <div>
              <span className={styles.eyebrow}>WHAT IT IS BEING BUILT TO DO</span>
              <h2>One companion. Useful work.</h2>
            </div>
            <span className={styles.sectionIndex}>01 / 03</span>
          </div>
          <div className={styles.capabilityGrid}>
            {capabilities.map((item) => (
              <article className={styles.capabilityCard} key={item.number}>
                <div className={styles.cardTop}>
                  <span className={styles.cardNumber}>{item.number}</span>
                  <span className={styles.cardTag}>{item.tag}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <span className={styles.planned}>PLANNED CAPABILITY</span>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.controlSection}>
          <div>
            <span className={styles.eyebrow}>YOUR ACCOUNT. YOUR DECISIONS.</span>
            <h2>AI can prepare.<br />You approve.</h2>
            <p>
              FutureNet is being designed so an assistant never silently takes important actions
              on your behalf.
            </p>
          </div>
          <div className={styles.controlList}>
            <div><span>✓</span><p>Review and edit drafts before publishing.</p></div>
            <div><span>✓</span><p>Approve messages before they are sent.</p></div>
            <div><span>✓</span><p>Keep payment credentials, passwords, and OTPs private.</p></div>
            <div><span>✓</span><p>See clearly when an action needs your permission.</p></div>
          </div>
        </section>

        <section className={styles.connectionNote}>
          <div className={styles.noteIcon}>⌁</div>
          <div>
            <h2>Why is AI chat not available yet?</h2>
            <p>
              The AI provider and secure server-side connection have not been configured.
              This page is the product foundation, not a live AI chat. No message is being sent
              to an AI service from this screen.
            </p>
          </div>
        </section>

        <div className={styles.footerActions}>
          <Link className={styles.primaryLink} href="/create">Create a post <span aria-hidden="true">↗</span></Link>
          <Link className={styles.secondaryLink} href="/creator-studio">Open Creator Studio</Link>
        </div>
      </div>
      <footer className={styles.footer}>FutureNet Labs <span>·</span> FutureNet Social</footer>
    </main>
  );
}
