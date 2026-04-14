export function StatusLegend() {
  return (
    <section className="legend" aria-label="状态图例">
      <div className="legend-item">
        <span className="legend-chip legend-chip--normal" />
        <span>正常</span>
      </div>
      <div className="legend-item">
        <span className="legend-chip legend-chip--warning" />
        <span>警告</span>
      </div>
      <div className="legend-item">
        <span className="legend-chip legend-chip--critical" />
        <span>异常</span>
      </div>
    </section>
  );
}
