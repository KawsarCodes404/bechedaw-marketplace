export default function Loading() {
  return <main className="container page" aria-busy="true" aria-label="Loading marketplace">
    <div className="route-loading-title"/><div className="listing-grid">{Array.from({ length: 4 }, (_, i) => <div className="skeleton-card" key={i}><div/><span/><span/></div>)}</div>
  </main>;
}
