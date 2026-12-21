# MotionTrace

[Open MotionTrace on GitHub Pages](https://vruzix.github.io/MotionTrace/)

The [Pages workflow](.github/workflows/pages.yml) tests and builds each push to `main`, then publishes only `pwa/`. Keep **Settings → Pages → Source** set to **GitHub Actions**. The repository root contains uncompiled templates.

MotionTrace is a browser-based exercise diary and movement analysis prototype. It uses MediaPipe Pose Landmarker Lite to estimate joint positions on the device. JavaScript rules compare each repetition with a starting pose, detect tracking gaps and trigger spoken cues.

## Run locally

Use Node.js 22 or newer and a browser with WebAssembly SIMD support. The model and runtime are bundled in this repository. No package installation is needed.

```sh
npm test
npm start
```

Open [localhost on port 9003](http://127.0.0.1:9003/). The preview server exits after three minutes. To build without serving, run `npm run build`. This creates `MotionTrace_Rehab.html` and a deployable `pwa/` directory. Serve the latter over HTTPS for mobile installation. The root HTML files are build templates.

## Try it without a camera

Select **Hərəkəti ölç**, choose **Squat** and tap **Demo**. The first synthetic repetition is steady. In the second, the knees move inward and the hips drop unevenly. Select **Səsi aç** for spoken cues. The app uses installed Azerbaijani, Turkish or English voices.

## Features and limitations

- [Exercise feedback](FORM.md) for seated knee extension and elbow flexion.
- [Bilateral comparisons](BALANCE.md) for squats, stationary lunges, lateral raises and forward raises.
- [Voice coach](VOICE.md) for counting, technique prompts and camera positioning.
- [Diary and installation](GUIDE.md) with daily goals, a 28-day adherence calendar, pain logs and JSON backup.
- [Synthetic tracking experiments](RESULTS.md) covering projection errors and missing landmarks.

Video stays in the browser. Diary entries use unencrypted local storage. Keep exported JSON and CSV files private. The prototype has no clinical validation. Its scores describe selected movement checks and cannot establish recovery, strength or injury.

## Tracking details

## Workflow
1. The free measurement demo shows generated points for one selected angle. The last point disappears briefly at 5 s. Changing focus restarts the demo.
2. Use Video seç or Kameranı aç for a single person. Keep the region in view with motion parallel to the image plane. Choose anatomical left or right. Switch joints during playback or after the clip to review the same measurements.
3. Stop releases camera access. Pause suspends analysis but leaves the camera active. Save All joints CSV before changing sources. Export includes sample time, angle, cycles and gap reason, grouped by joint and side. Demo exports only its simulated channel. Processing is local. Do not share identifiable recordings without permission.
4. Import a UTF-8 CSV summary of already processed, normalized EMG data. Template CSV downloads the header. Each row is one uniquely labelled muscle channel. Use decimal points, no commas inside labels. Leave both range fields empty if none is available. The table is independent of the video and stays until cleared. Try sample uses fictitious values only.
5. Explore camera geometry using the rotation slider. The simulated angle is fixed. This is an illustration, not an automatic correction.

## How it works
A pretrained MediaPipe Pose Landmarker Lite model provides landmarks. core.js uses pixel coordinates, unsigned atan2 angles and separate state for each side. Paths are shoulder–hip–knee, hip–knee–ankle, knee–ankle–forefoot, hip–shoulder–elbow, shoulder–elbow–wrist and elbow–wrist–index finger. These are image-plane proxies. The wrist depends on finger position. The ankle depends on foot orientation. They are not anatomical measurements of flexion or extension. No model was trained. Software created with AI coding assistance.

The counter requires three successive samples at each high–low–high stage. Thresholds are demonstration settings, never exercise recommendations. Visibility below 0.65, points outside the frame, a projected segment below 4% of the shorter frame dimension or a jump over 55 degrees within 100 ms interrupt the cycle. Time gaps over 500 ms reset partial cycles. These conservative rules can miss valid quick movements. Sampling varies with device speed and video playback. Coverage is the usable share of processed samples, not a measure of model accuracy. The range is the observed minimum to maximum, not clinical range of motion.

## Validation and remaining questions
Run npm test for all six suites and node experiments.cjs for the geometry experiments. See RESULTS.md. No clinical validation. No treatment, exercise or return-to-sport advice.

## Sources
- Google MediaPipe Tasks Vision 0.10.22-rc.20250304, Apache 2.0, see LICENSE-Apache-2.0.txt. https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker/web_js
- https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task
- 2D occlusion and camera angle: https://pubmed.ncbi.nlm.nih.gov/37943887/
- Muscle redundancy: https://pubmed.ncbi.nlm.nih.gov/26300401/
- Normalization of EMG: https://pubmed.ncbi.nlm.nih.gov/32569878/

