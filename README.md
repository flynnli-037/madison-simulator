# Autumn in Madison

[Play in your browser](https://odysa.github.io/madison-simulator/)

Explore the University of Wisconsin–Madison on a sunny October day. Walk up Bascom Hill, ride along the lakeshore, or paddle past the Memorial Union Terrace. The map has 17 starting points, including Picnic Point and Camp Randall Stadium.

This is an independent game, unaffiliated with the university. The opening image is an illustration. The world you enter is rendered live in 3D.

![Sunburst chairs on the Memorial Union Terrace overlooking Lake Mendota in the morning](docs/screenshots/terrace.jpg)

## Screenshots

These frames come from the live WebGL game. The links open the corresponding starting points.

| [Bike along the Lakeshore Path](https://odysa.github.io/madison-simulator/?start=lakeshore&mode=bike&light=afternoon) | [Walk by the Red Gym](https://odysa.github.io/madison-simulator/?start=redgym&mode=walk&light=morning) |
| --- | --- |
| ![Bicycle handlebars under fall foliage beside the lake](docs/screenshots/lakeshore-ride.jpg) | ![Red brick towers of the Armory and Gymnasium framed by autumn trees](docs/screenshots/red-gym.jpg) |
| **[Descend the Lakeside Steps](https://odysa.github.io/madison-simulator/?start=steps&mode=walk&light=morning)** | **[Look back from Goodspeed Family Pier](https://odysa.github.io/madison-simulator/?start=mendota&mode=walk&light=afternoon)** |
| ![Granite steps at water level along the Terrace](docs/screenshots/lakeside-steps.jpg) | ![Sunlight on Lake Mendota and the campus shoreline from the pier](docs/screenshots/goodspeed-pier.jpg) |

[Ride a recumbent along the Lakeshore Path](https://odysa.github.io/madison-simulator/?start=lakeshore&mode=recumbent&light=afternoon)

![Shoes on the pedals of a recumbent bike as the afternoon sun shines through the trees by Lake Mendota](docs/screenshots/recumbent.jpg)

## Play offline

1. Open **Autumn-in-Madison.html** in a current desktop browser such as Chrome, Edge or Firefox. Save the HTML file to your device first if a download preview blocks scripts.
2. Pick a starting point, select **Walk**, **Bike**, **Recumbent** or **Kayak**, then press **Start exploring**. Allow a few seconds for the first scene to load.
3. Open **Map** to select a landmark. Choose **Travel** to go directly there or **Set route** for directions. **Follow** moves you along a planned route. Move or drag the view to take control again.

In a kayak, **Set route** draws a course over water to a landing near the selected landmark. **Follow** steers around piers, moored boats and the summer swim area. Switch to a land mode to step ashore. A water route ends at the shore even when the landmark is inland. [Try paddling on Lake Mendota](https://odysa.github.io/madison-simulator/?start=mendota&mode=kayak).

A landmark card on the map has a link button. It copies a public starting location, or selects the link for manual copying if the clipboard is unavailable. Shared links contain the chosen landmark, travel mode and sunlight setting. A shared game URL can preselect a starting point and travel mode. Use `?start=lakeshore&mode=bike` for the lakeside ride or `?start=capitol` for the eastward view along State Street. Try `?start=avenue&mode=walk` for the sidewalk beside the University Avenue bus lane. The game waits for **Start exploring** so the visitor can still change either choice. Valid starting point IDs are listed in `src/places.js`.

Choose **Settings → Sunlight** to switch between morning and late afternoon without leaving the current view. Use `?start=lakeshore&mode=bike&light=afternoon` to share the ride under the lower western sun. The two sets of light, tree and sky data load on demand. The sun directions represent two clear October looks and do not track a live clock.

The single file includes the scenery, map, sounds, fonts and game code. Gameplay works offline. The external reference links in **About** require a connection. **About** also has offline downloads for the credits and all six processed world data files.

A WebGL 2 browser with JavaScript and gzip DecompressionStream support is required. Use hardware acceleration where available. If movement is slow, lower the graphics quality in Settings. On mobile devices that only preview local HTML, use the hosted version. Browser storage keeps preferences and visited locations when available. Fullscreen, free look and photo downloads depend on browser permissions.

## Controls

| Action | Desktop |
| --- | --- |
| Move forward or back | W / S or ↑ / ↓ |
| Walk sideways or steer a bike | A / D |
| Turn or look around | Drag the view, Q / E or ← / → |
| Look up or down | Page Up / Page Down |
| Move to a nearby spot | Click the ground |
| Free look | Double-click, then Esc to release |
| Move faster | Hold Shift |
| Walk / bike / recumbent / kayak | 1 / 2 / 3 / 4 or B to cycle |
| Brake / ring bike bell | Space / R |
| Map / follow a route | M / G |
| Photo mode | P, then use the wheel or 1–8× zoom slider. Enter saves a PNG. |
| Selective focus | In photo mode, click a subject or use L to focus at the center. L again restores full depth of field. |
| Pause / controls / fullscreen | Esc / H / F |

On a touch screen, drag the left stick to move or steer. Drag past the stick to go faster. Swipe the scene to look around or tap the ground to move. The minimap opens the larger map. Tap any travel icon to switch modes.

## Run the source

Open a terminal at the root of the cloned repository or the extracted **Autumn-in-Madison-source.zip** folder. Use Node.js 22.12 or later and npm. Installing the locked dependencies requires network access the first time. All game assets and the processed database are included.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For a hosted release, run `npm run build` and serve the contents of `dist/` from a static web server. `npm run preview` serves that build locally. Preserve the folder hierarchy. The game can read either raw gzip bytes or already decompressed responses for the three world files.

## Package and test

```sh
npm run build
npm run package
```

The second command uses the existing production build. It writes **Autumn-in-Madison.html** and **Autumn-in-Madison-source.zip** one folder above the project. Rebuild after changes. A destination can be given explicitly with `npm run package -- ../release`. To create only the playable page, use `node scripts/standalone.mjs ../release/Autumn-in-Madison.html`.

```sh
node tests/landmarks.mjs
node tests/library.mjs
node tests/waterfront.mjs
node tests/guide.mjs --all
node tests/irradiance.mjs
npx playwright install chromium
npm run test:portable
```

The first check validates building geometry at all three detail levels. The portable check opens the packaged game with network access disabled, verifies the bundled assets, starts a session and exercises the controls. Use `npm run test:portable -- ../release` for a custom output folder. Set `CHROME` to a local Chromium executable if needed. The remaining tests in `tests/` include development and screenshot tools. Some use a Vite server on port 5174 and the developer-only `survey.html` page.

## Recording the example tour

Run the Vite dev server, then set `URL` to its address and `CHROME` to the Chromium executable. The optional recording tools need FFmpeg and FFprobe. They read the live canvas from the development build. Rendering can take much longer than playback on a software graphics device.

```sh
node tests/reel-walk.mjs
node tests/reel-passing.mjs
PILOT=1 OUT=../pilot node tests/reel.mjs
OUT=../reel node tests/reel.mjs
OUT=../reel node tests/reel-finish.mjs
```

The pilot records samples for framing. The full capture advances the same player, time of day and camera as the game at a fixed timestep. The final command mixes the game's original sounds against the exported movement record and writes the MP4. Frame rate in the recording is independent of game performance.

## World data and limitations

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The complete processed database for this edition is supplied at no charge under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The processed files are included in the source archive and are downloadable from **About** in both the hosted and portable games.

- `public/world/campus.gz` contains gzip-compressed UTF-8 JSON. It includes bounds, street and path lines, building footprints, water, trees and other mapped features. Coordinates are meters east and south of 43.077° N, 89.4° W.
- `public/world/height.gz` contains a gzip-compressed grid sampled at 2 m intervals. Read the uncompressed data as little-endian signed 16-bit integers. Each row begins with its first elevation. Add each subsequent delta to the preceding value within that row. Values are centimeters relative to the modeled lake surface. The row width is `(maxX - minX) / 2 + 1` using the JSON bounds.
- `public/world/backdrop.gz` contains an unsigned byte for each of 213 × 225 distant height samples. The first point is at (−8960, −10112) and samples are 64 m apart. The value 255 marks water. These are followed by a near-shore distance field aligned to the campus grid. Subtract six and divide by six to get approximate meters from land. The field controls water shading only.
- `public/world/groves.gz` is a gzip-compressed copy of `src/groves.json`. It contains candidate canopy and brush positions along the Lakeshore Path in the same coordinate system. Each triple gives x, z and height above ground in metres. Run `python3 scripts/shore-returns.py --fetch` after preparing the 2017 lidar and terrain inputs, then `python3 scripts/groves.py`. The loader removes candidates intersecting streets, buildings, piers and the water.
- `public/world/light.gz` and `public/world/afternoon.gz` each contain two layers of computed indirect lighting and sun visibility, derived from the campus grid. Regenerate them with `node scripts/irradiance.mjs` and `node scripts/irradiance.mjs --afternoon` after changes to the buildings, topography or tree list. The solver casts 64 cosine-weighted rays per sampled height and estimates diffuse light reflected by the surrounding surfaces. Filtering, sky colors, local exposure and atmospheric haze are artistic approximations. See `src/irradiance.js` for the row deltas, channel packing and metre-to-texel conversion.
- `src/geo.js` reads the database. The Python scripts document extraction, reprojection, interpolation, filtering and simplification. The processed files are sufficient for normal builds. The original regional OSM extract, survey point clouds, elevation raster and raw sound recordings are separate inputs for those optional processing tools.

The terrain and some roof and canopy heights use public-domain U.S. Geological Survey 3DEP elevation data, including a subset of the 2017 Dane County lidar survey. Survey gaps, interpolation and later construction affect accuracy. Landmark details are hand-modeled, many facades are generated, and activity, weather and reflections are simulated. Exploration focuses on outdoor spaces. Entrances, surfaces and routes may differ from current campus conditions. Use official resources for real-world navigation and accessibility planning.

## Visiting the lake

Use **Lakeside Steps** to enter on the lower walk at Memorial Union, then move toward the water to step down through the three broad tiers. **Lake Mendota** starts on Goodspeed Family Pier. In the default October scene the seasonal swimming dock is stowed. **Settings → Summer piers** adds the angled L-shaped swimming dock and the marina slips. Switching back to October while standing on a seasonal dock returns you to the lower walk.

The modeled shore is an interpretation of UW photographs and plans. References include the [2023 October aerial](https://news.wisc.edu/content/uploads/2024/04/Aerial-Memorial-Union-2023-10-22JM-4182.jpg), [UW lakefront plan](https://news.wisc.edu/content/uploads/2020/05/UW-Lakefront.pdf), [daytime view of the steps](https://news.wisc.edu/content/uploads/2026/09/Convocation-Ice-Cream-2026-09-01TW-0248.jpg) and [June view from the lake](https://news.wisc.edu/content/uploads/2026/08/Memorial-Union-Lake-Life-2026-06-12TW-0076.jpg). Exact dimensions and seasonal layouts are estimates. Those reference images are separate from the game.

The [wooded bicycle trail](https://news.wisc.edu/content/uploads/2021/11/09Campus_Fall21_4633.jpg), [autumn vine](https://news.wisc.edu/content/uploads/2026/11/Fall-Campus-2026-10-27TW-1043.jpg) and [Willow Creek bridge](https://news.wisc.edu/content/uploads/2026/11/Fall-Campus-2026-10-27TW-1663.jpg) photographs informed the treatment of the Temin Path. The positions and colors of individual branches, vines and leaves are procedural.

The first few metres of open water use an estimated submerged slope. Gravel, sand and silt are informed by the [Wisconsin DNR lake facts](https://apps.dnr.wi.gov/lakes/lakepages/LakeDetail.aspx?wbic=805400&page=facts) and UW photographs of [the fall shoreline](https://news.wisc.edu/content/uploads/2022/10/11Fall_campus_rainy_JM22_5133.jpg) and [Goodspeed Family Pier](https://news.wisc.edu/content/uploads/2021/07/Goodspeed_sunset21_4085.jpg). The shallows, moving light and drifting leaves are visual effects. They supply no depth or swimming safety information.

## Architectural references

The game combines surveyed building outlines and heights with original models. These plans and photographs informed the models. The reference photographs remain with their publishers. Some show earlier renovations, summer planting or temporary banners. The fall scene combines observations from different dates.

- **Memorial Library** uses [UW plans and street-level photographs](tests/library-references.md) for the State Street entrance, the covered walk toward Lake Street and the windows facing Library Mall.
- **Memorial Union** uses the [National Register nomination](https://npgallery.nps.gov/AssetDetail/NRIS/15000255), especially the floor plans and exterior photographs. The [Langdon Street entrance](https://commons.wikimedia.org/wiki/File:Memorial_Union%2C_University_of_Wisconsin%2C_Langdon_Street_and_Park_Street%2C_Madison%2C_WI_-_54303356848.jpg), [Commons wing](https://commons.wikimedia.org/wiki/File:Front_of_UW_Memorial_Union.jpg) and [lake-facing rotunda](https://commons.wikimedia.org/wiki/File:Memorial_Union_Terrace_2024.jpg) guided the placement of arches, galleries, staircases and windows.
- **Terrace** seating and concessions follow the [Wisconsin Union terrace plan](https://union.wisc.edu/sites/default/files/image/2025-05/terrace-map-digital-22-0389-01.jpg), [fall seating](https://union.wisc.edu/sites/default/files/image/2025-05/Fall2020Terrace.jpg), [Brat Stand](https://union.wisc.edu/sites/default/files/image/2025-04/BratStandNEW.jpg) and [BBQ Stand](https://union.wisc.edu/sites/default/files/image/2025-04/BBQStandNEW.jpg). The chairs, stage equipment, menus and planting arrangements are original interpretations. Menu text is illustrative.
- **Wisconsin Historical Society** uses the [National Register description and photographs](https://npgallery.nps.gov/AssetDetail/NRIS/72000049) and a [view from Library Mall](https://commons.wikimedia.org/wiki/File:State_Historical_Society_Library%2C_University_of_Wisconsin%2C_State_Street_and_Campus_Mall%2C_Madison%2C_WI_-_54303357393.jpg). These show the closed first-story windows, Ionic portico, entrance arcade and reading-room clerestory.
- **Red Gym** uses the [National Historic Landmark designation](https://npgallery.nps.gov/AssetDetail/NRIS/93001618), [south facade](https://commons.wikimedia.org/wiki/File:University_of_Wisconsin_Armory_and_Gymnasium_%28Red_Gym%29%2C_University_of_Wisconsin%2C_Langdon_Street%2C_Madison%2C_WI_-_54303338248.jpg), [entrance and hinges](https://commons.wikimedia.org/wiki/File:University_of_Wisconsin_Armory_and_Gymnasium_%28Red_Gym%29%2C_University_of_Wisconsin%2C_Langdon_Street%2C_Madison%2C_WI_-_54303329814.jpg) and [west elevation](https://commons.wikimedia.org/wiki/File:University_of_Wisconsin_Armory_and_Gymnasium.jpg).
- **Capitol View** uses a [fall view down State Street](https://news.wisc.edu/content/uploads/2026/11/Fall-Campus-2026-10-07TW-5990.jpg). The viewing point is on the lower part of Bascom Hill. The Capitol is a distant landmark outside the playable campus.
- **Bascom Hill** uses the [aerial view](https://commons.wikimedia.org/wiki/File:Bascom_Hall_Sunset.jpg), [portico and paired columns](https://commons.wikimedia.org/wiki/File:Bascom_Hall%2C_University_of_Wisconsin%2C_Bascom_Mall%2C_Madison%2C_WI_-_54303535545.jpg), [forecourt and bronze](https://commons.wikimedia.org/wiki/File:Lincoln_statue%2C_University_of_Wisconsin-Madison.jpg) and [Lincoln memorial details](https://commons.wikimedia.org/wiki/File:Abraham_Lincoln_statue_by_Adolf_A._Weinman_10-17-2011_002_%286791234230%29.jpg). The sculpture is an original 3D interpretation of Adolph A. Weinman's memorial.

- **Porter Boathouse** follows the lake-facing elevation, boat bays, windows and roof forms documented by [K E E Architecture](https://keearch.com/civiccultural/uw-madison-porter-boathouse), [VJAA](https://www.vjaa.com/porter-boathouse/) and [Wisconsin Athletics](https://uwbadgers.com/sports/2015/8/21/GEN_2014010131).
- **Union South** uses [Wisconsin Union’s visitor photographs](https://union.wisc.edu/visit/union-south) for its entrance, sign, stepped upper storeys and curved roof.
- **State Street, University Avenue and the downtown apartments** follow open [Panoramax](https://panoramax.xyz) street photographs by hobbesvsboyle (CC BY-SA 4.0). They guided the brick and panel colors, window rhythm, storefronts, porches, balconies and signs of 74 individual buildings. The photographs are not included. The [list of buildings and photographs](tests/street-references.md) also names the buildings that had no clear view and use a general Madison type instead.

## Graphics and testing

The game uses Three.js and custom WebGL 2 shaders. A link can add `&quality=high` after the starting point to try the highest setting without changing the browser’s saved preference. Links also accept `balanced`, `performance` and `auto`. **Auto** adapts the pixel budget. **Performance** is intended for lower-power devices. **Balanced** enables temporal antialiasing, water reflections and additional close-up lighting detail. **High** adds longer draw distances, more foliage, a higher shadow resolution and multisampling where supported. Software rendering is much slower than hardware acceleration. On constrained phones, the compact texture set is chosen at startup across all settings.

Balanced and High use a half-float scene buffer when the required WebGL 2 renderbuffer formats and multisampling are supported and the image fits the pixel budget. This keeps light values above white for the final colour curve. The output is an ordinary SDR canvas. The close shadow cascade carries a separate wind bit and blocker depth to estimate the width of nearby penumbras. Filtering and surface approximations still limit the visual accuracy of very fine shadows.

On the unpaved Howard Temin Lakeshore Path, a distance field follows the mapped centerline and spreads gravel, soil and fallen leaves unevenly across the verges. The width and walking surface stay fixed while their visual detail changes. The parked red bicycle by the Terrace is an original addition to the scene. Its position is chosen for the game.

Student movement is generated from paths and ground samples. Walkers alternate which foot is planted, transfer weight and shift their gaze. A sudden passing manoeuvre can still cause some foot sliding. The students are invented and their faces and clothing are stylised.

The near trees use bent, instanced leaves. Low, spreading maples follow the shore. New forks on the main scaffolds, broken limbs and fluted bark are computed from the same trunk centerline. The 1K material set includes eight surfaces, with cut limestone gravel on the Temin Path and drifts of dry leaves in sheltered pockets. Regenerate both sets using `node scripts/closeups.mjs` and `node scripts/mobile.mjs` after downloading the CC0 materials. Their source sprigs also supply the folded middle-distance projections, with multisample coverage on supported GPUs. The lawn layers short fescue between the individual blades and a scanned ground texture. Moving cars and campus buses follow selected lanes on University Avenue, West Johnson Street and North Park Street. They respond to crossings, walkers and other vehicles. The signals and vehicle schedules are illustrative. They are not live traffic data.

Photography is available with **P** or the camera icon. Entering the camera stops time, so a walker, a sailboat, the trees and their reflections keep the same pose. You can still move, aim and adjust focus. Leaving the camera resumes the world. Tap a subject to focus the lens, or tap **Focus** to start with the center of the scene. Drag to change the view. Choose **ƒ/1.8** again to turn the effect off. The processor uses the depth buffer to approximate an optical circle of confusion. Focus is most noticeable on a nearby subject at 3× or higher magnification. This effect is off by default. Saving freezes the world for the duration of capture. Hardware-accelerated Balanced and High renders combine four subpixel samples for the saved frame. The zoomed view adds detail to a narrow part of the map around the lens. The image excludes interface elements, the bike cockpit and the opening illustration.

Use `node tests/aperture.mjs` to compare unfiltered foreground and lens depth, or `node tests/canopy.mjs` for a geometry budget around the shore. Run `node tests/sunlight-ui.mjs` and `MOBILE=1 node tests/sunlight-ui.mjs` to exercise the lighting controls and preferences. Run `node tests/sunlight.mjs` for side-by-side lighting changes and to verify that the camera, meter, local and distant shadows agree with each preset. To inspect zoom-dependent streaming and shared links, run `node tests/lens.mjs capitol` and `node tests/share.mjs`. To check signal phases and the movement of the bus and cars, use `node tests/roadside-signals.mjs` and `node tests/life-traffic.mjs`.

The visual tests in `tests/` use a running Vite development server. Set `URL` to its loopback URL and `CHROME` to a Chromium executable. Run `node tests/streaming.mjs` and `MOBILE=1 node tests/streaming.mjs` to compare the initial view with a fully streamed scene. Run `node tests/temporal.mjs` for motion, teleport and history checks, or `node tests/still.mjs terrace lakeshore capitol` for four-sample photographs. `tests/journey.mjs`, `tests/seasons.mjs` and the portable test also work with a production build.

## Art, audio and licenses

`art-source/` contains original image sheets for branches, gardens, perennials, finishes, surfaces, woods, leaves and sky. The build uses the ready-to-run files in `public/art/` and `public/sound/`. To repack the natural atlas run `node scripts/texture-pack.mjs`. Rebuild individual leaf and twig projections with `node scripts/bake-shoots.mjs`. Use `node scripts/beds.mjs` for the fall flower beds and `node scripts/web-textures.mjs woods` for the horizon and reflections. To bake the nearby treeline, run `node scripts/treeline.mjs` after preparing the other assets. It starts its own loopback Vite process and renders the in-game species from four directions. The 4K daylight environment uses `node scripts/skylight.mjs` with a CC0 Poly Haven source. `python3 scripts/materials.py` retrieves the corresponding normal, displacement and material data for `node scripts/bake-maps.mjs`. Rebuild the base materials with `node scripts/bake-art.mjs`. Compile the stone and understory models with `python3 scripts/nature-assets.py` followed by `node scripts/woodland.mjs`. Set `MENDOTA_DATA` to a writable folder for the external inputs. These two Python asset downloaders require NumPy and Requests. These optional utilities accept `CHROME_PATH` and use a local Chromium installation. The material and audio scripts describe additional processing of external inputs.

The web client uses two sets of sky and treeline textures. Rebuild them with `node scripts/skylight.mjs` and `node scripts/treeline.mjs`, then run each command a second time with `--afternoon`.

After downloading the optional materials, `node scripts/closeups.mjs` packs the six close-up bark, grass, leaf and pavement layers and their surface maps. Run `node scripts/mobile.mjs` last to regenerate the compact atlas set. Phones with limited available memory load those smaller files directly. The desktop textures are unchanged.

See [public/credits.txt](public/credits.txt) for the map attribution, Poly Haven and ambientCG CC0 material lists, art and audio acknowledgments, and full license notices for Three.js, Lucide and the DM Sans and Fraunces fonts from Fontsource. Include these notices and the database offer when sharing the game.
