"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./AssistantShortcut.module.css";

export default function AssistantShortcut() {
  const pathname = usePathname();

  if (pathname === "/assistant" || pathname?.startsWith("/assistant/")) {
    return null;
  }

  return (
    <Link
      href="/assistant"
      className={styles.shortcut}
      aria-label="Open FutureNet AI assistant"
      title="FutureNet AI assistant"
    >
      <span aria-hidden="true">✦</span>
      <span className={styles.label}>AI</span>
    </Link>
  );
}
