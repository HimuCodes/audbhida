# Three project instruments

Detailed isometric SVG illustrations for **CableScope**, **Privacy Pi**, and **Slipper Zero**. Silent signal animations, responsive controls, light/dark themes, and static SVG fallbacks. No framework, package installation, remote requests, fonts, WebGL, or site-specific code needed to use them.

## Use on any website

Copy the contents of `dist/` to your site's public `figures/` directory. Each project HTML is self-contained: you can copy just that HTML file if you prefer.

```html
<iframe
  data-anatomy-embed
  src="/figures/cablescope.html?embed=1"
  title="CableScope interactive reflection bench"
  loading="lazy"
  style="width:100%;height:800px;border:0"
></iframe>
<script defer src="/figures/embed.js"></script>
```

`embed.js` adjusts the iframe height and accepts messages only from its matching origin and window. Include it once for any number of figures. You can also choose your own fixed iframe height and omit it. Change the filename to `privacy-pi.html` or `slipper-zero.html` for the others. All visible buttons/selects use native HTML and keyboard interaction.

- `?embed=1` uses a tighter outer margin.
- `?theme=dark` selects dark. Combine options with `&`.
- `?autoplay=1` explicitly starts one silent sequence. Default is a completed, paused still. The optional loop checkbox is off initially.
- Reduced motion presents the completed result immediately. Changing the preference during playback settles it. Hidden/offscreen frames pause their clocks.
- With JavaScript disabled, a coherent completed illustration and explanation remain; controls stay disabled.

For a plain vector image:

```html
<img src="/figures/slipper-zero.svg"
     alt="ESP32 observer feeding a capture recorder and matched message-pair output"
     width="800" height="500" style="max-width:100%;height:auto">
```

The `*-dark.svg` versions use dark materials. These SVGs are static; the corresponding HTML files contain the interactive animations. SVG geometry stays crisp at any scale. Do not paste SVG through a sanitizer that strips its embedded styles without providing the corresponding CSS.

## Preview / edit

Open `dist/index.html` directly to preview the files, or run `node serve.mjs` and visit http://127.0.0.1:4330/. Node is required only for the optional preview server and authoring. These commands run from this package directory:

```sh
node build.mjs --audit
node --test model.test.mjs
node serve.mjs
```

Edit the scene modules in `src/`: `cable-scene.mjs`, `privacy-scene.mjs` and `slipper-scene.mjs`. Behavior lives in `model.mjs` and the corresponding `*-controls.js` files. CSS lives alongside them. Build flags `--cable`, `--privacy` and `--slipper` regenerate only that figure plus the gallery/manifest. Build output has no imports. `kit/` contains MIT-licensed Anatomy drawing/audit tools used only at authoring time. Browser verification uses the parent repository's Playwright installation; consumers do not need it.

## What the illustrations claim

These are explanatory instruments, not exact device CAD or measured experiment outputs.

- **CableScope:** Γ = (ZL − Z₀)/(ZL + Z₀). Open, short, 3× Z₀, and matched loads yield +1, −1, +0.5, and 0. The scope displays incident step plus reflection, with illustrative round-trip timing proportional to relative distance. The rail carriage marks the selected relative fault location.
- **Privacy Pi:** a physical switchboard metaphor for independent DNS and application routes. Pi-hole → Unbound handles DNS; proxy-aware applications can use Privoxy directly or via Tor. It does not invent universal VPN forwarding or imply all applications automatically use the proxy. Routes follow the project's configuration, including its incomplete VPN-routing implementation.
- **Slipper Zero:** a synthetic capture sequence with assumed known network metadata. A matched M1/M2 example permits the illustrated historical HCCAPX output. Omitting M2 prevents output. This is not a claim that any EAPOL frame is a complete handshake, nor a universal extractor implementation. No live wireless functionality is included.

Source references checked against the project implementations during preparation: Privacy Pi `45f1a984a1a9d714cce17d5be22d444dbe647a9c`; Slipper Zero `de490c75` (`attack_handshake.c`). The source-repository verification notes are retained in the website's `docs/verification/project-svgs.md`.

## Component labels and packet inspectors

Every instrument has attached SVG component labels and a matching HTML guide that stays readable on narrow screens. The labels are included in the static SVG exports too. Moving signal heads have short cobalt trails and type labels. Slipper Zero's beacon ring and four packet journeys share the exact arrival times used by the capture log and recorder paper.

Slipper Zero's native expandable rows show a beacon, probe request, EAPOL M1 and EAPOL M2. They include source/destination addresses, SSID/channel, beacon interval, key-information flags, replay counters, and nonce/MIC field descriptions. These are **synthetic decoded records**, not fabricated raw packet dumps; cryptographic bytes are omitted and no valid MIC is calculated. Discovery frames never satisfy the matched-pair output gate. Omitting M2 marks it as not received and prevents output.

Field naming/layout was checked against Wireshark's primary references: [IEEE 802.11 fields](https://www.wireshark.org/docs/dfref/w/wlan.html), [802.1X/EAPOL](https://www.wireshark.org/docs/dfref/e/eapol.html), and [RSNA EAPOL-Key](https://www.wireshark.org/docs/dfref/w/wlan_rsna_eapol.html). Key-information examples also follow the [Wireshark SharkFest WPA2 dissection](https://sharkfest.wireshark.org/retrospective/sfeu/presentations16eu/08.pdf). Privacy Pi uses reserved documentation addresses and `garden.example`; its route inspector changes with the selected application mode. CableScope's inspector derives Γ, final source voltage and relative round-trip timing from the same selected state as the drawing.

## Slipper Zero review checkpoint

The Slipper figure now distinguishes an AP/client radio exchange from the ESP32's observed copy and the recorder's saved data. Dotted paths show radio delivery, dashed paths show observed copies, and solid paths show recording/output. The observer never relays the handshake. A schematic laptop makes the client visible; the ESP32 has shield, antenna, USB, switch, mounting and receive-indicator details. The drawing contains 76 recorded physical solids.

Opening a capture row pauses playback and highlights that packet's sender, destination, copy path and paper entry. A pending or missing record remains pending/missing; its paper preview is explicitly labeled. Only one row is selected at a time. **Replay this packet** runs from 0.9 seconds before that record's arrival to 0.2 seconds after it, then pauses. Omitted M2 cannot be replayed. Main **Replay** clears the selection and restarts the full sequence; the loop checkbox applies only to full-sequence playback.

**Inspect drawing** pauses playback and moves the same SVG into a native dialog. Zoom buttons operate from 100% to 400%; drag or arrow keys pan, and Reset returns to the fitted view. Zoom changes the SVG viewBox to retain vector sharpness. Escape/Close restores the drawing and returns focus. Reduced motion completes the selected playback interval immediately; selection highlights remain available. With JavaScript disabled, the completed still and native packet disclosures remain usable; enhancement buttons stay disabled.

Authoring API: packet records have stable `id`, `sender` (`ap`/`client`), and `receiver` (`ap`/`client`/`broadcast`) fields. `packetWindow(index, omit)` returns the individual replay interval or null. The existing `window.anatomyFigure` replay/pause/state/destroy interface remains; its Slipper state includes a nullable selected packet index. Destruction closes inspection, restores the SVG and disposes listeners, observers, pointer capture and animation frames.

Run `node --test model.test.mjs`, then the authoring-only `verify-slipper.mjs` and `verify-browser.mjs` with the preview server running. This checkpoint changes only Slipper's exported figure files; CableScope and Privacy Pi exports remain byte-identical to the prior version.

## CableScope combined-view checkpoint

CableScope now connects the reflection experiment to the project's documented STM32F303RE → UART → Pi 5 architecture. The Pi hosts Go/SQLite, FastAPI/PyTorch and Next.js. Its schematic boards and dashboard are labeled; the HTML sequence distinguishes those software stages without pretending each service is a separate physical machine.

The selected load moves on a supported carriage, and the connected coax changes length to meet its connector. Near/middle/far use relative lengths 0.30/0.65/0.90. Matched mode uses the full reference cable, disables the fault-position selector and displays “full / matched”; restoring a reflecting load restores the previous distance. Open, short, 3× Z₀ and matched loads give Γ = +1, −1, +0.5 and 0. Incident, reflected and combined source-voltage plots share the same timeline and scale, including the negative reflection for a short. The reflection model assumes a uniform ideal line and no further source re-reflections.

The acquisition/processing sequence, signal markers, LEDs and plots consume the same model. Relative distance and normalised voltage are illustrative; serial and service timings are not measurements. The final classification is a rule-based demonstration of the chosen load, not a trained inference result. No confidence scores, measured metres/nanoseconds or fabricated transport payloads are presented. Physics reference: [Tektronix TDR primer](https://download.tek.com/document/Understanding-Applying-TDR-Primer_48W-74128-0.pdf).

Use `node build.mjs --cable` to regenerate only CableScope and the gallery/manifest. The three cable lengths and the full matched length are precomputed, including their actual cylinder geometry; the controller changes visibility and assembly transforms instead of rebuilding solids per frame. Each pose passes the physical audit with 69 solids. `verify-cable.mjs` exercises every load/distance combination, trace decomposition, protocol-stage order, replay, reduced motion and the shared vector inspection dialog. The main model suite now has 13 tests.

This delivery changes only CableScope's figure exports. Slipper Zero and Privacy Pi exports remain byte-identical to the previous checkpoint. The portable ZIP and preview include all three figures.

## Privacy Pi cutaway checkpoint

Privacy Pi now shows one schematic Pi with case cutaway, CPU/heatsink, GPIO, storage, power, Ethernet and USB fittings. Pi-hole, Unbound, Privoxy and Tor appear as software overlays on the same host. This is an explanation of service ownership, not an exact circuit-board layout. Six attached labels have matching HTML component descriptions. The scene contains 60 audited solids.

Two selectors exercise six combinations: permitted `garden.example` versus a synthetic blocked `ads.garden.example` lookup, and direct/Privoxy/Privoxy→Tor application routing. Allowed DNS proceeds through Unbound and receives the illustrative A answer `203.0.113.42`. Blocked DNS stops at Pi-hole, never reaches Unbound, and returns the explicitly chosen NULL-mode example `0.0.0.0` with NOERROR. The exact blocking mode configured by the original project is not asserted. See [Pi-hole blocking-mode documentation](https://docs.pi-hole.net/ftldns/blockingmode/).

The later application request is **independent** and always goes to the permitted destination; the blocked DNS example is not a universal web-traffic kill switch. Direct mode bypasses the two proxy services. Privoxy/Tor routes apply only to requests configured to use the proxy, following the capabilities in the previously verified project configuration. See [Privoxy forwarding configuration](https://www.privoxy.org/user-manual/config.html). No WireGuard/default-VPN path is invented, and resolver upstream policy is not specified. Records are synthetic decoded fields, with reserved addresses/names; encrypted payloads and transport details are not fabricated.

DNS policy, request/answer markers, the block badge, software indicators, records and the separate application request share a seven-second illustrative model. Canonical world-space route points are shared by geometry and behavior. Indicator timing uses the actual projected waypoint fractions of those paths. `window.anatomyFigure.state.query` is 0 (allowed) or 1 (blocked); the authoring model exports `PRIVACY_ROUTES`, `PRIVACY_MARKS` and `privacyFrame`. Input changes replace the current sequence. The shared inspection dialog provides zoom and keyboard/touch panning without a second renderer.

Use `node build.mjs --privacy` to regenerate Privacy Pi plus the gallery/manifest. `verify-privacy.mjs` covers all six cases, policy gating, the independent application request, active labels at narrow widths, replay, rapid changes, reduced motion and inspection cleanup. The complete model suite has 17 passing tests. This checkpoint leaves CableScope and Slipper Zero exports byte-identical to the previous delivery.

## Files and license

`dist/`: three animated HTML figures, six SVG stills, gallery, autoheight helper, and manifest. `src/`: editable scene, model, runtime, CSS. `build.mjs`, `serve.mjs`, and `model.test.mjs`: dependency-free authoring/preview tools. `kit/`: original drawing helpers with their upstream MIT notice. See `LICENSE` and `kit/LICENSE`; preserve both when redistributing source.
# Shared native integration

The site and portable HTML now share `src/render.mjs`, `styles.mjs` and `src/mount.mjs`. `mountProjectFigure(root, {onActivate})` owns its root and returns replay, pause, state and destroy methods. Only standalone documents expose `window.anatomyFigure`; native consumers retain their own controller. Native figures ignore the standalone autoplay query and start completed/paused. Astro initializes optional flat studies on first opening and coordinates playback through figure ownership events.

From the repository root, `node scripts/prepare-project-figures.mjs` rebuilds internal exports in `packages/project-anatomy/dist/` and writes the internal `packages/project-anatomy/project-anatomy.zip`. The ZIP includes clean package source, licenses, offline standalone figures and its local review gallery; the exports, ZIP and HTML gallery are internal tools, not public site downloads or routes. Regeneration requires Node 24 and no new dependencies. Native production browser checks are in `scripts/verify-unified-projects.mjs`.
