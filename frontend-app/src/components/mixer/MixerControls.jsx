import { useRef } from 'react';
import { Play, Settings2, Square, Cpu } from 'lucide-react';
import useStore from '@/store/useStore';
import { mixImages } from '@/utils/api';
import './MixerControls.css';

const VIEWPORT_COLORS = ['var(--cyan)', 'var(--amber)', 'var(--violet)', 'var(--green)'];
const VIEWPORT_LABELS = ['IMG 01', 'IMG 02', 'IMG 03', 'IMG 04'];

const ROLE_OPTIONS = {
  magnitude_phase: [
    { value: 'magnitude', label: 'Magnitude', short: 'MAG' },
    { value: 'phase',     label: 'Phase',     short: 'PHS' },
  ],
  real_imaginary: [
    { value: 'real',      label: 'Real',      short: 'RE' },
    { value: 'imaginary', label: 'Imaginary', short: 'IM' },
  ],
};

export default function MixerControls() {
  const {
    viewports,
    mixWeights, setMixWeight,
    mixMode, setMixMode,
    ftMixRoles, setFTMixRole,
    resizePolicy, setResizePolicy,
    keepAspect, setKeepAspect,
    regionFraction, setRegionFraction,
    regionType, setRegionType,
    regionEnabled, setRegionEnabled,
    activeOutput, setActiveOutput,
    setOutputImage,
    simulateDelay, setSimulateDelay,
    isMixing, setIsMixing,
    mixProgress, setMixProgress,
  } = useStore();

  const abortRef = useRef(null);
  const roleOptions = ROLE_OPTIONS[mixMode];

  const handleMix = async () => {
    const active = viewports
      .map((v, i) => ({ v, i }))
      .filter(({ v }) => v?.imageId);

    if (active.length === 0) return;

    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsMixing(true);
    setMixProgress(10);
    const progressInterval = setInterval(() => {
      setMixProgress((p) => Math.min(p + 5, 85));
    }, 200);

    try {
      const res = await mixImages(
        {
          image_ids:   active.map(({ v }) => v.imageId),
          weights:     active.map(({ i }) => mixWeights[i]),
          image_roles: active.map(({ i }) => ftMixRoles[i]),
          mix_mode:    mixMode,
          resize_policy: resizePolicy,
          fixed_height: 512,
          fixed_width:  512,
          keep_aspect:  keepAspect,
          region_fraction: regionEnabled ? regionFraction : null,
          region_type:     regionType,
          simulate_delay:  simulateDelay,
        },
        controller.signal
      );
      clearInterval(progressInterval);
      setMixProgress(100);
      setOutputImage(activeOutput, res.data.result_b64);
      setTimeout(() => { setMixProgress(0); setIsMixing(false); }, 400);
    } catch (e) {
      clearInterval(progressInterval);
      if (e.name !== 'CanceledError') console.error('Mix failed:', e);
      setMixProgress(0);
      setIsMixing(false);
    }
  };

  const handleStop = () => {
    if (abortRef.current) abortRef.current.abort();
    setIsMixing(false);
    setMixProgress(0);
  };

  const activeCount = viewports.filter(v => v?.imageId).length;

  return (
    <aside className="mixer-controls">

      {/* Mix Mode */}
      <div className="mc-section">
        <div className="mc-section-title"><Settings2 size={11} /> Mix Mode</div>
        <div className="mc-toggle-group">
          <button className={`mc-toggle ${mixMode === 'magnitude_phase' ? 'mc-toggle-active' : ''}`}
            onClick={() => setMixMode('magnitude_phase')}>Mag / Phase</button>
          <button className={`mc-toggle ${mixMode === 'real_imaginary' ? 'mc-toggle-active' : ''}`}
            onClick={() => setMixMode('real_imaginary')}>Real / Imag</button>
        </div>
        <p className="mc-hint">
          Set each image's <strong>role</strong> and <strong>weight</strong> below.
        </p>
      </div>

      <div className="sep" />

      {/* Per-image role + weight */}
      <div className="mc-section">
        <div className="mc-section-title">Image Contributions</div>
        {VIEWPORT_LABELS.map((label, i) => {
          const color = VIEWPORT_COLORS[i];
          const disabled = !viewports[i]?.imageId;
          return (
            <div key={i} className={`mc-image-block ${disabled ? 'disabled' : ''}`}>
              <div className="mc-image-header">
                <span className="mc-weight-label" style={{ color: disabled ? 'var(--text-muted)' : color }}>
                  {label}
                </span>
                <div className="mc-role-toggle">
                  {roleOptions.map(opt => (
                    <button
                      key={opt.value}
                      className={`mc-role-btn ${ftMixRoles[i] === opt.value ? 'mc-role-active' : ''}`}
                      style={ftMixRoles[i] === opt.value ? { '--role-color': color } : {}}
                      onClick={() => !disabled && setFTMixRole(i, opt.value)}
                    >
                      {opt.short}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mc-weight-row">
                <span className="label" style={{ opacity: 0.6 }}>weight</span>
                <input type="range" className="mc-slider"
                  min={0} max={1} step={0.01}
                  value={mixWeights[i]} disabled={disabled}
                  onChange={e => setMixWeight(i, parseFloat(e.target.value))}
                  style={{ '--slider-color': color }}
                />
                <span className="mc-weight-val">{mixWeights[i].toFixed(2)}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="sep" />

      {/* Resize policy */}
      <div className="mc-section">
        <div className="mc-section-title">Resize Policy</div>
        <select className="input" value={resizePolicy} onChange={e => setResizePolicy(e.target.value)}>
          <option value="smallest">Smallest</option>
          <option value="largest">Largest</option>
          <option value="fixed">Fixed (512×512)</option>
        </select>
        <label className="mc-checkbox-row">
          <input type="checkbox" checked={keepAspect} onChange={e => setKeepAspect(e.target.checked)} />
          <span>Keep Aspect Ratio</span>
        </label>
      </div>

      <div className="sep" />

      {/* Frequency region */}
      <div className="mc-section">
        <div className="mc-section-title">Frequency Region</div>

        {/* Enable/disable toggle */}
        <label className="mc-checkbox-row">
          <input type="checkbox" checked={regionEnabled}
            onChange={e => setRegionEnabled(e.target.checked)} />
          <span>Enable Region Selection</span>
        </label>

        {/* Only show controls when enabled */}
        {regionEnabled && (
          <>
            <div className="mc-toggle-group">
              <button className={`mc-toggle ${regionType === 'inner' ? 'mc-toggle-active' : ''}`}
                onClick={() => setRegionType('inner')}>Inner (Low)</button>
              <button className={`mc-toggle ${regionType === 'outer' ? 'mc-toggle-active' : ''}`}
                onClick={() => setRegionType('outer')}>Outer (High)</button>
            </div>
            <div className="mc-weight-row">
              <span className="label">Size</span>
              <input type="range" min={0.05} max={1} step={0.01}
                value={regionFraction}
                onChange={e => setRegionFraction(parseFloat(e.target.value))}
              />
              <span className="mc-weight-val">{Math.round(regionFraction * 100)}%</span>
            </div>
            <p className="mc-hint" style={{ marginTop: 2 }}>
              Rectangle shown on each FT panel above. Unified across all 4 images.
            </p>
          </>
        )}
      </div>

      <div className="sep" />

      {/* Output target */}
      <div className="mc-section">
        <div className="mc-section-title">Output Viewport</div>
        <div className="mc-toggle-group">
          <button className={`mc-toggle ${activeOutput === 0 ? 'mc-toggle-active' : ''}`}
            onClick={() => setActiveOutput(0)}>Output 1</button>
          <button className={`mc-toggle ${activeOutput === 1 ? 'mc-toggle-active' : ''}`}
            onClick={() => setActiveOutput(1)}>Output 2</button>
        </div>
      </div>

      <div className="sep" />

      {/* Debug */}
      <div className="mc-section">
        <label className="mc-checkbox-row">
          <input type="checkbox" checked={simulateDelay} onChange={e => setSimulateDelay(e.target.checked)} />
          <Cpu size={10} />
          <span>Simulate Bottleneck (3s)</span>
        </label>
      </div>

      <div className="mc-spacer" />

      {isMixing && (
        <div className="mc-section">
          <div className="progress-bar" style={{ marginBottom: 8 }}>
            <div className="progress-bar-fill" style={{ width: `${mixProgress}%` }} />
          </div>
          <div className="text-xs" style={{ color: 'var(--text-muted)', textAlign: 'center' }}>
            Computing IFFT…
          </div>
        </div>
      )}

      <div className="mc-actions">
        {isMixing ? (
          <button className="btn btn-amber w-full" onClick={handleStop}>
            <Square size={12} /> Cancel
          </button>
        ) : (
          <button className="btn btn-primary w-full" onClick={handleMix} disabled={activeCount === 0}>
            <Play size={12} /> Mix ({activeCount} image{activeCount !== 1 ? 's' : ''})
          </button>
        )}
      </div>
    </aside>
  );
}
