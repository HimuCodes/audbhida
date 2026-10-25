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

Edit `src/figures.mjs` for physical geometry, `src/model.mjs` for behavior, `src/runtime.js` for enhancement, and the two CSS files for presentation. Build output has no imports. `kit/` contains the MIT-licensed Anatomy drawing/audit tools used only at authoring time. Browser verification uses the parent repository's Playwright installation; consumers do not need it.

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

## Contents / license

`dist/`: three animated HTML figures, six SVG stills, gallery, autoheight helper, and manifest. `src/`: editable scene, model, runtime, CSS. `build.mjs`, `serve.mjs`, and `model.test.mjs`: dependency-free authoring/preview tools. `kit/`: original drawing helpers with their upstream MIT notice. See `LICENSE` and `kit/LICENSE`; preserve both when redistributing source.
