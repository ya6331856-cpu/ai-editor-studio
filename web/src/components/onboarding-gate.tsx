"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase";

const CONSENT_KEY = "bizbridge_onboarding_v1";
const TERMS_VERSION = "terms-preview-2026-12-09-v1";
const PRIVACY_VERSION = "privacy-preview-2026-12-09-v1";
const TERMS_VERSION_KEY = "bizbridge_terms_version";
const PRIVACY_VERSION_KEY = "bizbridge_privacy_version";

export default function OnboardingGate() {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [termsChecked, setTermsChecked] = useState(false);
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(false);

  const recordAcceptanceForSession = useCallback((session: Session | null) => {
    if (!session) return;

    try {
      if (
        window.localStorage.getItem(CONSENT_KEY) !== "accepted" ||
        window.localStorage.getItem(TERMS_VERSION_KEY) !== TERMS_VERSION ||
        window.localStorage.getItem(PRIVACY_VERSION_KEY) !== PRIVACY_VERSION
      ) return;
    } catch {
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    void supabase.functions.invoke("record-policy-acceptance", {
      body: {
        termsVersion: TERMS_VERSION,
        privacyVersion: PRIVACY_VERSION,
        termsAccepted: true,
        privacyAcknowledged: true,
      },
    }).then(({ error }) => {
      if (error) console.warn("BizBridge policy acceptance sync is pending:", error.message);
    }).catch((error: unknown) => {
      console.warn("BizBridge policy acceptance sync is pending:", error);
    });
  }, []);

  useEffect(() => {
    const readyTimer = window.setTimeout(() => {
      try {
        const currentAcceptance =
          window.localStorage.getItem(CONSENT_KEY) === "accepted" &&
          window.localStorage.getItem(TERMS_VERSION_KEY) === TERMS_VERSION &&
          window.localStorage.getItem(PRIVACY_VERSION_KEY) === PRIVACY_VERSION;
        setAccepted(currentAcceptance);
      } catch {
        setAccepted(false);
      }
      setReady(true);
    }, 0);

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return () => window.clearTimeout(readyTimer);

    // Check an existing session and also listen for a later OTP sign-in.
    void supabase.auth.getSession().then(({ data }) => {
      recordAcceptanceForSession(data.session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer the network call until after the auth callback has returned.
      window.setTimeout(() => recordAcceptanceForSession(session), 0);
    });

    return () => {
      window.clearTimeout(readyTimer);
      subscription.unsubscribe();
    };
  }, [recordAcceptanceForSession]);

  // Keep policy documents directly accessible before the user accepts.
  if (pathname === "/privacy" || pathname === "/terms" || pathname?.startsWith("/privacy/") || pathname?.startsWith("/terms/")) return null;
  if (!ready || accepted) return null;

  function continueToBizBridge() {
    if (!termsChecked || !privacyAcknowledged) return;
    try {
      window.localStorage.setItem(CONSENT_KEY, "accepted");
      window.localStorage.setItem(TERMS_VERSION_KEY, TERMS_VERSION);
      window.localStorage.setItem(PRIVACY_VERSION_KEY, PRIVACY_VERSION);
      window.localStorage.setItem("bizbridge_onboarding_accepted_at", new Date().toISOString());
    } catch {
      // If storage is unavailable, keep the gate open rather than silently losing the choice.
      return;
    }

    setAccepted(true);
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      void supabase.auth.getSession().then(({ data }) => {
        recordAcceptanceForSession(data.session);
      });
    }
  }

  return (
    <div className="onboarding-backdrop">
      <section className="onboarding-card" role="dialog" aria-modal="true" aria-labelledby="onboarding-title">
        <div className="onboarding-brand"><span className="onboarding-mark">B.</span><span>biz<span>bridge</span></span></div>
        <div className="onboarding-eyebrow">DISCOVER WITH CONFIDENCE</div>
        <h1 id="onboarding-title">Welcome to BizBridge</h1>
        <p className="onboarding-intro">Find local businesses and services while staying in control of your personal information.</p>

        <div className="onboarding-promise">
          <span aria-hidden="true">⌑</span>
          <div><strong>Your privacy comes first</strong><p>Browsing does not require an account. We do not sell customer contact details or send businesses your number just because you view a listing.</p></div>
        </div>

        <div className="onboarding-documents">
          <a href="/terms"><span><strong>Terms & Conditions</strong><small>Understand the rules for using BizBridge.</small></span><b aria-hidden="true">↗</b></a>
          <a href="/privacy"><span><strong>Privacy Policy</strong><small>See what information may be used and why.</small></span><b aria-hidden="true">↗</b></a>
        </div>

        <div className="onboarding-checks">
          <label><input type="checkbox" checked={termsChecked} onChange={(event) => setTermsChecked(event.target.checked)} /><span>I agree to the <a href="/terms">Terms & Conditions</a>.</span></label>
          <label><input type="checkbox" checked={privacyAcknowledged} onChange={(event) => setPrivacyAcknowledged(event.target.checked)} /><span>I have read and understood the <a href="/privacy">Privacy Policy</a>.</span></label>
        </div>

        <button className="button button-primary onboarding-continue" type="button" disabled={!termsChecked || !privacyAcknowledged} onClick={continueToBizBridge}>Continue to BizBridge <span aria-hidden="true">↗</span></button>
        <p className="onboarding-footnote">Location, camera, photos and notification permissions are requested only if you choose a feature that needs them. You can browse without signing in.</p>
      </section>
    </div>
  );
}
