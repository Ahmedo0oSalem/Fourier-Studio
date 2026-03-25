# FT Lab — Fourier Transform Mixer & Emphasizer

A full-stack web application for exploring 2D Fourier Transform concepts on images.

## Architecture

```
ft-mixer/
├── backend/                   Python / FastAPI
│   ├── requirements.txt
│   └── app/
│       ├── main.py            Entry point, CORS, router registration
│       ├── core/config.py     Settings (env-aware)
│       ├── models/schemas.py  Pydantic request/response models
│       ├── services/
│       │   ├── image_service.py      ImageProcessor · ImageRegistry · MixerService
│       │   └── emphasizer_service.py EmphasizerProcessor (extends ImageProcessor)
│       └── api/
│           ├── images.py      Upload · FT components · resize · delete
│           ├── mixer.py       Weighted FT mixing with thread cancellation
│           └── emphasizer.py  All 10 Part B FT property transforms
│
└── frontend-app/              React / Vite
    └── src/
        ├── styles/globals.css  Design system (CSS variables, utilities)
        ├── utils/api.js        Axios client (uses Vite proxy → no CORS)
        ├── store/useStore.js   Zustand global state
        ├── components/
        │   ├── common/         NavBar · ErrorBoundary
        │   ├── viewer/         ImageViewport (core input slot)
        │   └── mixer/          MixerControls · OutputViewport
        └── pages/
            ├── MixerPage.jsx       Part A — full layout
            └── EmphasizerPage.jsx  Part B — full layout
```

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Backend framework | FastAPI | Async-native, auto OpenAPI docs, type-safe |
| Math | NumPy + SciPy + Pillow | Industry standard FFT + image I/O |
| State | In-memory ImageRegistry | Simple for dev; swap Redis for prod |
| Frontend | React 19 + Vite 8 | Fast HMR, rich ecosystem |
| State management | Zustand | Minimal boilerplate, no context hell |
| Styling | Custom CSS design system | Deep navy + cyan + amber palette |

## Quick Start

### 1. Backend

```bash
cd ft-mixer/backend

# Create virtualenv (recommended)
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# Install deps
pip install -r requirements.txt

# Start server
uvicorn app.main:app --reload --port 8000
```

API docs auto-generated at: **http://localhost:8000/docs**  
Health check: **http://localhost:8000/health**

### 2. Frontend

```bash
cd ft-mixer/frontend-app

npm install
npm run dev
```

App at: **http://localhost:5173**

> The Vite dev server proxies `/api` → `http://localhost:8000`, so no CORS issues.

---

## Features — Part A: FT Mixer

### Image Viewports
- **4 input slots** — each with a spatial panel and FT panel side by side
- **Double-click** any slot to browse for an image file
- **Drag & drop** images directly onto slots
- **FT component selector** per slot: Magnitude · Phase · Real · Imaginary
- **Brightness/Contrast** — drag left/right on spatial image to adjust contrast, up/down for brightness

### Mixer Controls (sidebar)
- **Mix Mode** — Magnitude/Phase or Real/Imaginary
- **Per-image weight sliders** (0.0 → 1.0, independently controllable)
- **Resize Policy** — Smallest / Largest / Fixed 512×512, with optional aspect ratio preservation
- **Frequency Region** — pick Inner (low-freq) or Outer (high-freq) with a size slider
- **Output Port** — choose which of 2 output viewports receives the result
- **Simulate Bottleneck** — adds a 3-second delay to test thread cancellation behaviour
- **Cancel** — mid-computation cancellation; starting a new mix cancels the previous

### Output Viewports
- 2 output ports, click to set as active target
- Download result as PNG

---

## Features — Part B: FT Emphasizer

All transforms show a **2×2 grid**:
- Top-left: Original spatial image
- Top-right: FT of original
- Bottom-left: Transformed spatial
- Bottom-right: FT of transformed

### Supported Transforms
| Action | Parameters |
|---|---|
| Spatial Shift | dy, dx (pixels) |
| Complex Exponential Multiply | u₀, v₀ (normalized frequencies) |
| Stretch | Scale Y, Scale X |
| Mirror / Flip | Horizontal / Vertical / Both |
| Make Even | (no params — symmetrizes image around center) |
| Make Odd | (no params — antisymmetrizes image) |
| Rotate | 0–360° with canvas expansion |
| Differentiate | X-axis or Y-axis finite differences |
| Integrate | X-axis or Y-axis cumulative sum |
| Window Function | Rectangular / Gaussian (σ) / Hamming / Hanning |
| Repeated Fourier | 1–8× repeated FFT applications |

All FT displays support: Magnitude · Phase · Real · Imaginary component selection.

---

## API Reference

### Images
```
POST /api/v1/images/upload              Upload image → { image_id, spatial_b64, width, height }
POST /api/v1/images/ft-component        Get FT component as base64 PNG
POST /api/v1/images/spatial-adjusted    Get spatial with brightness/contrast
POST /api/v1/images/resize              Unify sizes of multiple images
DELETE /api/v1/images/{id}              Remove from registry
```

### Mixer
```
POST /api/v1/mixer/mix                  Weighted FT mix → IFFT → base64 PNG
```

### Emphasizer
```
POST /api/v1/emphasizer/apply           Apply transform → 4× base64 PNG
```

---

## OOP Design

All image mathematics is encapsulated in service classes — no math in API handlers.

```
ImageProcessor
  ├── from_bytes()          Factory from raw upload bytes
  ├── resize_to()           Returns new resized processor
  ├── get_ft_component()    Lazy FFT + component extraction
  ├── spatial_to_b64()      Normalized PNG with brightness/contrast
  └── ft_component_to_b64()

EmphasizerProcessor (extends ImageProcessor)
  ├── apply_shift()
  ├── apply_multiply_complex_exp()
  ├── apply_stretch()
  ├── apply_mirror()
  ├── make_even() / make_odd()
  ├── apply_rotation()
  ├── differentiate() / integrate()
  ├── apply_window()
  └── apply_fourier_repeat()

ImageRegistry          In-memory repository: image_id → ImageProcessor
MixerService           Weighted FT mix with optional region mask
```

---

## Development Notes

- **Thread Safety**: `mixer.py` uses `ThreadPoolExecutor` + `threading.Event` for cancellable mixing
- **Lazy FFT**: computed once per `ImageProcessor`, cached in `_ft` / `_ft_shifted`
- **Log Magnitude**: FT magnitude shown in log-scale (`log1p(|F|)`) for perceptual clarity
- **Region Mask**: built as a centered binary rectangle in frequency space; inner = low-freq, outer = high-freq

## Next Iterations

- [ ] Persist images to disk (replace in-memory registry)
- [ ] WebSocket progress updates for long mix operations
- [ ] Region rectangle drawn interactively on FT image
- [ ] Multiple image formats in output (JPEG, TIFF)
- [ ] Session management (multiple browser sessions)
