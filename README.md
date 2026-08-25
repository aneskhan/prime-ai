# Prime AI

AI body-proportion analysis on Android and iOS. One frontal photo → Prime Score,
girth estimates, body type and training priorities. React Native + Expo SDK 57.

**Everything runs on device.** The photo never leaves the phone: no backend, no
uploads, no account.

## Quick start

```bash
npm install
npx expo run:android   # or run:ios (macOS only)
```

Native modules (camera, SQLite, ONNX Runtime) mean Expo Go will not work — the
commands above build a dev client. Requires **JDK 17 or 21** (JDK 24+ breaks the
AGP CMake step). Verify without a device:

```bash
npm run typecheck && npm test
```

### Build a standalone APK

```bash
cd android && ./gradlew app:assembleRelease -x lint -x test -PreactNativeArchitectures=arm64-v8a
```

Output: `android/app/build/outputs/apk/release/app-release.apk`. Release builds
are signed with the debug keystore — replace before shipping to a store.

### Troubleshooting (Windows)

- `Unable to establish loopback connection` from Gradle: an antivirus (seen with
  Kaspersky) blocking AF_UNIX sockets in `%TEMP%`. Fix: set
  `JAVA_TOOL_OPTIONS=-Djdk.net.unixdomain.tmpdir=<any other dir>` before building.
- `expo prebuild --clean` regenerates `android/` and erases `org.gradle.java.home`
  from `android/gradle.properties` — re-pin your JDK afterwards.

## How it works

```
photo → resize 512px → RGBA
  ├─ YOLOv8n-pose (ONNX, 3.8 MB) → 17 COCO keypoints
  └─ MODNet fp16 (ONNX, 13 MB)   → alpha matte
  → silhouette.ts  row-by-row torso width profile, arms separated
  → measure.ts     pixels → cm (scaled by user height) + girths
  → score.ts       Prime Score, body type, recommendations
  → expo-sqlite    scan history
```

Key idea: keypoints alone are not enough — the waist has no anatomical landmark.
All girths are measured from the matte; the pose only decides *which* rows to
measure and *where an arm ends and the torso begins*. When arms touch the torso,
rows are cut along the reconstructed medial arm edge and flagged, feeding the
capture-quality warning.

Honest vs estimated: ratios (shoulders/waist etc.) are measured and drive the
score; centimetre girths, body-fat % and muscle index are estimates (depth is
not visible in a frontal photo). `DEPTH_RATIO` (measure.ts) and `SYMMETRY_BAND`
(score.ts) are marked `TODO(calibration)` — calibrate against tape measurements
before presenting centimetres as more than an estimate.

## Structure

```
src/
  features/analysis/   pipeline; pure TS, no react-native imports
                       (runtime.ts is the only platform module — the same code
                        runs in Node for validation)
  features/scans/      SQLite history
  features/profile/    user profile (AsyncStorage)
  features/premium/    freemium gates (store purchases NOT wired up yet —
                       purchase()/restore() toggle a local flag)
  components/ screens/ navigation/ theme/ i18n/
assets/models/         pose.onnx, matting.onnx
tools/                 Node test & validation harness
```

i18n: Russian (source), Kazakh, English. In-app switcher on the onboarding
screen and in Profile; the choice persists and overrides the device locale.

## Validation

```bash
npm test                                        # 30 unit tests, synthetic silhouettes
npm run validate  -- tools/test-body.jpg 183 male   # full pipeline via ONNX WASM
npm run invariance -- tools/test-body.jpg 183 male  # mirror/scale/crop must not change ratios
```

## Known issues before release

1. **YOLOv8 is AGPL-3.0** — a blocker for a proprietary store app. Either buy an
   Ultralytics commercial licence or swap the pose model (MoveNet Thunder,
   Apache-2.0, same 17-keypoint format, is the cheapest swap — MODNet's bounding
   box replaces the detector).
2. **16 KB page alignment**: `libonnxruntimejsi.so` from
   `onnxruntime-react-native` is not 16 KB-aligned (Google Play requirement for
   new apps targeting Android 15+). Needs an upstream package update.
3. `patches/onnxruntime-react-native+1.24.3.patch` (applied via postinstall) is
   required: fixes Gradle 9 incompatibility and removes a relic `unimodule.json`
   that broke autolinking. File an upstream issue and drop the patch when fixed.

## Privacy

Camera (and optional photo picker) are the only permissions; `RECORD_AUDIO` and
external storage are explicitly blocked in `app.json`. Photos are stored in the
app's private folder; export and delete-all live in the profile.
