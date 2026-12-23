# Tandem — Couple Workout Tracker

Zero-build, offline-first PWA structured into modular CSS and native ES6 JavaScript components. Deploys directly to Netlify with no bundler required.

## Project Structure

```text
index.html                         # Slim app shell, header, bottom dock, overlays
manifest.webmanifest               # PWA manifest
sw.js                              # Service worker (v2) precaching all modular assets
icons/                             # App icons

css/
  tokens.css                       # CSS variables, profile themes, reset, film grain
  layout.css                       # Studio stage, app shell, top bar, dock, utilities
  components.css                   # Cards, buttons, chips, pills, search, set rows
  overlays.css                     # Rest timer, modal sheet, arc scrubber, toast, countdown, share card

js/
  main.js                          # Entrypoint, window action bridge, boot & SW registration
  config/
    constants.js                   # Storage keys, idle timeout, batch size
    firebase-config.js             # Optional self-host Firebase config & Firestore rules
  data/
    exercises.js                   # 14 biomechanically modeled exercises & workout splits
    seed.js                        # Demo history & default initial state
  utils/
    math.js                        # Interpolation, easing, 2D IK solver, hashing
    format.js                      # Weight, date, duration, HTML escape, color helpers
    clipboard.js                   # Clipboard helper with toast feedback
  core/
    state.js                       # Offline-first state store, room helpers & selectors
    firebase-sync.js               # Firestore sync, offline write queue & invite URL handling
    navigation.js                  # Profile/theme switcher, desktop frame toggle & tab router
  engine/
    rig-renderer.js                # 2D kinematic SVG biomechanical rig renderer
    rig-scheduler.js               # 60fps scheduler, visibility observer & arc scrubber controls
  components/
    toast.js                       # Toast notification banner
    sheet.js                       # Slide-up modal sheet container
    rest-timer.js                  # Floating rest timer pill with SVG ring & chime
    countdown.js                   # Full-bleed workout start countdown sequence
    share-card.js                  # 1080x1920 story-style Canvas export & share
    partner-banner.js              # Live partner activity banner & peek sheet
    idle-watchdog.js               # Forgotten active workout reminder watchdog
    strength-chart.js              # SVG strength progression chart component
    edit-time-sheet.js             # Workout duration/timestamp editor sheet
    exercise-detail-sheet.js       # Exercise form detail modal & single-exercise starter
    add-exercise-sheet.js          # Mid-workout exercise picker sheet
  views/
    train-view.js                  # Train tab (idle dashboard + active workout CRUD)
    form-lab-view.js               # Form Lab tab (filter/search + lazy batched cards)
    progress-view.js               # Progress tab (strength chart + workout history)
    duo-view.js                    # Duo tab (room sync, invite links, Firebase config, settings)
```

## Notes

- **Zero build step**: Uses native ES modules (`<script type="module" src="/js/main.js">`).
- **Offline ready**: `sw.js` (`tandem-vj-v2`) precaches all CSS, JS, and icon assets.
- **Validation**: All 28 JavaScript modules pass `node --check` with 0 syntax errors and clean ES module import/export resolution.
