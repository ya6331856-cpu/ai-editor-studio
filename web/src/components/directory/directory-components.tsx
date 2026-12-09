import type { Business } from "@/lib/directory";

export function Logo() {
  return (
    <a className="brand" href="#top" aria-label="BizBridge home">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" role="img">
          <path d="M16 3.5c-6.1 0-11 4.8-11 10.8 0 8.2 11 14.2 11 14.2s11-6 11-14.2c0-6-4.9-10.8-11-10.8Z" fill="currentColor" opacity=".18" />
          <path d="M16 6.5a7.5 7.5 0 0 0-7.5 7.5c0 5.5 7.5 9.8 7.5 9.8s7.5-4.3 7.5-9.8A7.5 7.5 0 0 0 16 6.5Z" fill="currentColor" />
          <circle cx="16" cy="14" r="2.6" fill="#fff" />
        </svg>
      </span>
      <span>biz<span className="brand-strong">bridge</span></span>
    </a>
  );
}

export function VerifiedMark() {
  return (
    <span className="verified-mark" aria-label="Demo verification indicator">
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 1.2 9.8 2l2-.1.8 1.8 1.6 1.1-.5 1.9.5 1.9-1.6 1.1-.8 1.8-2-.1L8 13.8l-1.8-.6-2 .1-.8-1.8-1.6-1.1.5-1.9-.5-1.9 1.6-1.1.8-1.8 2 .1L8 1.2Z" fill="currentColor" />
        <path d="m4.9 7.7 2 2 4.2-4.2" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function MapPreview({
  items,
  onSelect,
}: {
  items: Business[];
  onSelect: (business: Business) => void;
}) {
  const positions = [
    { left: "19%", top: "24%" },
    { left: "48%", top: "17%" },
    { left: "72%", top: "35%" },
    { left: "34%", top: "65%" },
    { left: "65%", top: "72%" },
    { left: "84%", top: "57%" },
  ];

  return (
    <div className="map-frame" aria-label="Illustrative local business map">
      <div className="map-toolbar">
        <span className="map-live-dot" />
        <span>Bilariyaganj area</span>
        <span className="map-scale">Illustrative map · not to scale</span>
      </div>
      <div className="map-canvas">
        <svg className="map-art" viewBox="0 0 800 500" preserveAspectRatio="none" aria-hidden="true">
          <path d="M-40 100 C140 160 190 10 360 110 S620 185 850 80" />
          <path d="M-30 300 C150 225 240 380 400 280 S650 210 850 350" />
          <path d="M170 -30 C240 100 130 180 250 290 S300 430 250 540" />
          <path d="M540 -30 C450 120 610 190 525 300 S560 420 650 540" />
          <path className="minor-road" d="M20 210 L780 210 M20 405 L780 405 M95 0 L95 500 M390 0 L390 500 M730 0 L730 500" />
        </svg>
        <div className="map-park park-one" />
        <div className="map-park park-two" />
        <span className="map-place place-one">Main Market</span>
        <span className="map-place place-two">Station Road</span>
        <span className="map-place place-three">Civil Lines</span>
        {items.map((business, index) => {
          const pos = positions[index % positions.length];
          return (
            <button key={business.id} type="button" className="map-pin" style={pos} onClick={() => onSelect(business)} aria-label={"Open " + business.name}>
              <span>{business.initials.slice(0, 1)}</span>
            </button>
          );
        })}
        <div className="map-legend">
          <span><i /> {items.every((item) => item.isDemo !== false) ? "Demo business locations" : "Illustrative listing positions"}</span>
          <span className="legend-hint">Select a pin to preview a listing</span>
        </div>
      </div>
    </div>
  );
}

export function BusinessCard({
  business,
  onDetails,
  onRequest,
}: {
  business: Business;
  onDetails: (business: Business) => void;
  onRequest: (business: Business) => void;
}) {
  return (
    <article className="business-card">
      <div className={"business-avatar " + business.tone}>{business.initials}</div>
      <div className="business-main">
        <div className="business-title-row">
          <div className="business-title-wrap">
            <p className="business-category">{business.category}</p>
            <h3>{business.name}</h3>
          </div>
          <span className="demo-badge">{business.isDemo === false ? "LISTED" : "DEMO"}</span>
        </div>
        <p className="business-description">{business.description}</p>
        <div className="business-meta">
          {business.isDemo !== false ? (
            <><span className="rating"><b>★</b> {business.rating.toFixed(1)} <small>({business.reviewCount} demo reviews)</small></span><span className="meta-separator">·</span><span>{business.distance}</span><span className="meta-separator">·</span><span className={business.open ? "open-now" : "closed-now"}>{business.open ? "Open today" : "Closed now"}</span></>
          ) : <><span>{business.area}</span><span className="meta-separator">·</span><span>New listing · ratings not available</span></>}
        </div>
        <div className="business-tags">
          <span className="verification-tag"><VerifiedMark /> {business.verificationLabel}</span>
          {business.services.slice(0, 2).map((service) => <span className="service-tag" key={service}>{service}</span>)}
        </div>
        <div className="business-actions">
          <button className="button button-secondary" type="button" onClick={() => onDetails(business)}>View profile</button>
          <button className="button button-primary" type="button" onClick={() => onRequest(business)}>Request service <span aria-hidden="true">↗</span></button>
        </div>
      </div>
    </article>
  );
}
