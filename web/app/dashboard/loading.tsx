export default function DashboardLoading() {
  return (
    <main className="container page dashboard">
      <div className="section-kicker">Loading dashboard</div>
      <div className="dashboard-layout">
        <aside className="dashboard-menu">
          <span className="category-loading" />
        </aside>
        <section>
          <div className="stat-grid">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="stat-card">
                <span>Loading…</span>
                <strong>—</strong>
              </div>
            ))}
          </div>
          <div className="dashboard-box">Loading your workspace…</div>
        </section>
      </div>
    </main>
  );
}
