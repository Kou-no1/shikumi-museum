# S58 rc.8 | Pages 3D runtime recovery

## Incident evidence (2026-12-27)
Production rc.7 (portal commit 9b21c1b3fc1ebf1ca300142f07cd80a323bd031a; source 5335934e3998f16138e9217f4d46784119b346f6) returns HTTP 200 + JavaScript MIME for lab3d/knock.mjs, knock-geometry.mjs, engine.mjs, and both service workers. Their downloaded SHA256 values match the rc.7 distribution. HTTP GET for lab3d/vendor/three.module.min.js, three.core.min.js and RoomEnvironment.js returns 404 with text/html; all five vendor files exist in the portal Git tree. The portal root has neither .nojekyll nor _config.yml. GitHub documents the default exclusion of vendor directories: https://docs.github.com/en/pages/setting-up-a-github-pages-site-with-jekyll/about-github-pages-and-jekyll . The failed dynamic import is caught by the existing 2D fallback. This is a deployment-path issue, not a change in model material or WebGL performance.

## Change
- Generate the same pinned Three.js 0.180.0 + RoomEnvironment + MIT notice and checksums under lab3d/runtime3d/ (not vendor/).
- Change engine imports, child worker optional URLs, migration checks, build allowlist and tests together. v20 recognizes old vendor runtime cache entries; a failed v19 prepare (empty optional cache) remains 2D offline until explicit preparation.
- Parent SW/visible release rc.8; existing route, learning record, 9-model trial, materials, geometry and free features are unchanged.
- Build rejects Pages-excluded paths. Public-subpath smoke applies Pages exclusion and checks HTTP status, JavaScript MIME and SHA256; cold online before preparation, stopped-server offline after preparation. Old worker fixture is exact v19, with earlier-version simulations retained.
- No portal-wide .nojekyll or Pages/DNS config changes.

## After owner approval only
1. Merge the reviewed source PR. Check merged tree equals tested head.
2. Run npm ci --prefix lab3d/deps --ignore-scripts; node scripts/prepare-s58-3d.cjs; node scripts/build-s58-trial.cjs <empty external output>.
3. Deploy only the generated 143 allowlisted files and deployment-info.json under shikumi-museum/ in Kou-no1/kou-no1.github.io. Remove the five obsolete lab3d/vendor files from that folder; do not alter other apps or site settings.
4. Wait until Pages serves rc.8; run node scripts/verify-s58-trial-http.cjs https://manabitane.jp/shikumi-museum/ against the same prepared source. All 8 paths must return 200 and exact hashes; JavaScript must have correct MIME. Stop on any failure.
5. Verify fresh browser online 3D and existing v19 browser update (all old research tabs closed if activation is waiting); explicit offline preparation, stopped network, notebook isolation. Chromebook/iPad and Safari/Firefox remain separate real-device checks.
6. No full V1.2 publication or added exhibitions.

## Browser regression follow-up
Initial CI browser run 52098250444 failed only at the existing nib appearance screenshot comparison (17,089 pixels differing); the same SHA reproduced locally with 16,880 pixels differing, despite other runs passing. Diagnostic compositor screenshots of the same draw state showed the model vs a cleared WebGL drawing buffer with exactly 16,880 pixels differing. No rendering or material changes were needed. Capture the rendered RGBA buffer synchronously with the reduced-motion UI update, before WebGL discards it; the fallback comparison now checks exact RGBA, retains the existing 2-unit teaching colour threshold, and requires at least 21 opaque slate-rule/tick pixels in the paper strip outside the contact shadow. Do not mask blank frames or retry until passing. The browser interaction, context-loss and offline smoke steps remain intact.
