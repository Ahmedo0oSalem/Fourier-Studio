import ImageViewport from '@/components/viewer/ImageViewport';
import MixerControls from '@/components/mixer/MixerControls';
import OutputViewport from '@/components/mixer/OutputViewport';
import useStore from '@/store/useStore';
import './MixerPage.css';

export default function MixerPage() {
  const { viewports } = useStore();
  const loadedCount = viewports.filter(v => v?.imageId).length;

  return (
    <div className="mixer-page">
      <div className="mixer-main">

        {/* ── Input grid ── */}
        <section className="mixer-section mixer-inputs">
          <header className="mixer-section-header">
            <span className="label">Input Images</span>
            <span className="badge badge-cyan">{loadedCount} / 4 loaded</span>
            <span className="mixer-hint text-xs">
              Double-click a slot to load · Drag &amp; drop supported · Drag on image to adjust brightness/contrast
            </span>
          </header>
          <div className="mixer-grid">
            {[0, 1, 2, 3].map(i => (
              <ImageViewport key={i} index={i} />
            ))}
          </div>
        </section>

        {/* ── Output row ── */}
        <section className="mixer-section mixer-outputs">
          <header className="mixer-section-header">
            <span className="label">Mix Output</span>
            <span className="badge badge-amber">2 Output Ports</span>
            <span className="mixer-hint text-xs">
              Click an output to set as target · Download result as PNG
            </span>
          </header>
          <div className="mixer-output-row">
            <OutputViewport index={0} />
            <OutputViewport index={1} />
          </div>
        </section>

      </div>

      {/* ── Sidebar ── */}
      <MixerControls />
    </div>
  );
}
