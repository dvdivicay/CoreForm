# CoreForm Studio design system

## Surfaces and type

Use the official local spiral variants on their respective backgrounds. CoreForm Yellow (#FFD400) marks selection, primary actions and data. Pair yellow controls with black text. On white backgrounds use the darker chart token for thin strokes and small text. Green and red are reserved for state and paired with labels or signed amounts.

The base styles and print rules live in src/style.css. src/studio.css defines Tailwind color tokens and scoped screen styles. Use --glass over --canvas, --panel for an opaque fallback, --raised for controls, --line for dividers and --depth for highlights. --text and --muted follow the active theme. Use the bundled Manrope, Inter and JetBrains Mono faces. Keep exact amounts visible alongside visual comparisons.

Use the dashboard for orientation and linked detail views for operations. The date range changes financial totals and logged-hour utilization. The trend shows six calendar months ending on the selected end date. Stock and open work describe the current records. Capacity uses 24 hours per registered printer per day. Entered job hours may include planned work. No live telemetry is implied.

## Components

- Use Navigation, StateTag, Timeline, Meter, Spool and Modal from src/ui.tsx. Native dialogs contain keyboard focus and support Escape. A stage represents a recorded status. Use numerical progress only when there is a measured quantity.
- Gallery provides filtered cards and the existing detailed table. The first supported image attachment is requested on visibility. Retain the empty state for products without photos. Stock bars use opening weight as capacity. The numeric quantity remains authoritative. Named filament colors are approximations.
- The dashboard uses an original static WebP printer illustration and inline SVG spools. Only an explicit STL inspection loads Three.js. Draw on camera changes and resize. Dispose the viewer on close. Keep download available without WebGL.
- Use Pulse and Trend for executive views. Keep tooltips, exact values, date ranges and non-chart alternatives. CostChart presents the existing estimate. Rounded component totals can differ by a centavo from the rounded aggregate.
- Use the header to switch theme or reduce effects. Reduced effects remove blur, translucent panel fills, depth and transitions. Respect the operating system motion preference independently.

## Review

Run `npm run test:layout` with Chrome installed. The script starts Vite on loopback, injects synthetic records in an isolated browser, checks overflow and saves local captures in .localtools. Inspect the 1366 by 768 dashboard, workflow screens, 1920 by 1080 light view, 1240 by 710 empty state and 900 by 600 compact view. Check visible focus, scrolling, labels and data density. Keep screenshots and test outputs out of Git.

## Voice feedback

The assistant header keeps settings, deletion and close controls visible. The Core orb uses CSS with amplitude from the microphone or playback analyser. Text communicates the current phase independently of color and motion. The square control stops the active operation. Use the voice settings view to test devices. Inspect the full and compact layouts with synthetic audio, both themes and reduced effects.

## Reviewed proposals

Keep the reactive orb and text status visible while the transcript scrolls. Show the calculated breakdown and one review section per affected record. Use aligned numeric values, wrapped identifiers and adjacent Discard and Confirm controls. The confirm control belongs to the latest proposal only. Older previews stay readable until the session is cleared. Refresh replaces proposals with a verified receipt.
