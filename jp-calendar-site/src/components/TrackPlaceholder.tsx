interface TrackModule {
  code: string;
  title: string;
  desc: string;
  status: string;
}

interface TrackPlaceholderProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  modules: TrackModule[];
  onBackToCalendar: () => void;
}

export default function TrackPlaceholder({
  eyebrow,
  title,
  subtitle,
  modules,
  onBackToCalendar,
}: TrackPlaceholderProps) {
  return (
    <section className="track-page" aria-labelledby="track-heading">
      <div className="card track-hero">
        <div className="track-hero-top">
          <div>
            <p className="eyebrow accent">{eyebrow}</p>
            <h2 id="track-heading">{title}</h2>
            <p className="track-sub">{subtitle}</p>
          </div>
          <button
            type="button"
            className="btn-paper-back"
            onClick={onBackToCalendar}
          >
            ← カレンダーへ
          </button>
        </div>
      </div>

      <div className="track-modules-grid">
        {modules.map((m) => (
          <article key={m.code} className="card track-module-card">
            <div className="track-module-head">
              <span className="track-code">{m.code}</span>
              <span className="track-status-pill">{m.status}</span>
            </div>
            <h3>{m.title}</h3>
            <p>{m.desc}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
