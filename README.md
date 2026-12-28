# Red Rocks Park & Amphitheatre

Explore a continuous 3D model of Red Rocks in Morrison, Colorado. Begin above the stage, choose a parking lot on the map, or select a row and look toward the stage. The model combines public lidar, elevation grids, aerial imagery, architectural documents and hand-built geometry. It is an independent interpretation. Seat numbers, interior layouts and routes are unsuitable for ticket selection, real-world navigation or assessing accessibility.

![Aerial view of the bowl, stage, Ship Rock and Creation Rock](previews/Amphitheatre.jpg)

## Start exploring

The site runs from static files. In GitHub Pages, select **Deploy from a branch**, **main** and **/ (root)**. No build step or service key is required. For a development server, run `python3 -m http.server 8080` at the repository root and open [localhost](http://localhost:8080/). To create a portable copy that opens directly from the Chrome Files app, run `python3 tools/portable.py`. The resulting **Red-Rocks-Offline.html** embeds the engine, worker, textures, lighting and terrain. The modular index requires an HTTP server.

| Control | Action |
| --- | --- |
| Drag or swipe | Look around |
| W A S D, touch pad | Walk or fly |
| Shift | Move faster |
| Q / E | Descend or climb in Drone or Photo |
| E | Sit or stand near seating in Walk |
| L / M | Choose a destination or open the map |
| Scroll | Adjust the field of view |
| Space | Pause a tour |
| F / H / Esc | Fullscreen, hide the interface or restore controls |
| Red Rocks mark | Return to the opening view |

### Find the tunnels, parking and skyline

- Press **L** and choose **Tunnel entrance** for the modeled north stage wing. Enter the door marked **Backstage**, descend and turn left. Take the next left to follow the curved corridor toward the sound booth. **Tour → The signature tunnel** walks this route automatically. **Green room** opens inside Dressing Room 1. **Rock Ridge Tunnel** is the road tunnel on West Alameda Parkway.
- The backstage dining space and the restaurant are distinct. The upper **Ship Rock Grille** is reached through the Visitor Center. No source used for this reconstruction confirms a tunnel reaching the Grille. See [the layout evidence and limits](plaza.md).
- Choose **Upper plaza view** for the roof plaza or **South elevator** to ride down into the south gallery. The **Restrooms** group includes both galleries, individual family rooms and the lower rooms on either side of the stage.
- Press **M** and choose **South lots**. Select a label or fly over the three parking areas. Follow the gold line from either lower lot to the Trading Post, enter below the bell and continue through the shop to the rear porch. Upper South connects to the South Ramp.
- Press **L** and choose **Denver skyline** for a 5° telephoto view from Top Plaza. The city stays at its modeled distance when you change the lens. Scroll out for the wide view or choose a different stop to restore the previous lens. Clear skies give the best visibility.

![South lots, Trading Post and South Ramp on the north-up map](previews/South-map.png)

For a first visit, open **Map**, choose **Upper South Lot**, and follow the South Ramp and stairway to the stage. Continue up the south steps to Top Plaza. The round entrance tower is on the north side. Go down to the galleries and the grille. The outside terrace stairs also lead back to Top Plaza. **Tour** offers both approaches, a flyover and a separate tour of the interpreted backstage tunnel. **Seats** changes the row and lateral position. Tap a selected mode again to close its controls.

Choose a production and visitor level in **Settings**. Use the clock to change weather, local date and time. Sound starts only after you enable it. Music is read locally. Photo mode can save a PNG up to 3840 × 2160, depending on aspect ratio and browser limits.

## What the model shows

| Area | What the evidence supports | Where estimates enter |
| --- | --- | --- |
| [Park, roads and parking](campus.md) | Denver park-map outlines, elevation samples, approach topology, seven named lots | Grading, widths, stall counts, road furniture, secondary formations, landscape and traffic |
| [Bowl and stage](bowl.md) | 70 rows, 100 ft rise, 193 steps, curved terraces, asymmetry, stage and roof references | Seat positions and numbers, planter dimensions, equipment, lights, audience and individual riser geometry |
| [Visitor spaces](plaza.md) | Top Plaza above the Visitor Center, museum, restaurant and patio, trading post, concessions and restroom locations | Interior floor plans, stairs and lift, fixtures, merchandise, displays, seating and mosaic |
| [Production and backstage](plaza.md) | Documented backstage passage toward the mixing position | Service corridor, stair alignment, clearance, marks and equipment. No passage to the restaurant is established by the sources reviewed. |
| Main geological formations | LiDAR-derived profiles of Creation Rock, Ship Rock and Stage Rock | Obscured surfaces, cropped edges, small cracks, colour, erosion and undercuts |

The linked inventories include area-specific sources and reconstruction decisions. There are 52 selectable viewpoints including six aerial views. The seven lot footprints are individual polygons. The parking areas, stage, galleries and restaurant share one coordinate frame. The map is oriented north up. Viewpoint selection is optional.

### From point returns to sandstone

The east-facing stage lip is approximately 39.66554° N, 105.20523° W. The local origin is at audience floor level. Positive X points south-southeast, positive Z runs uphill toward the plaza and Y is elevation in metres. The approximate viewing bearing is 75° true. The centre-line fit to the measured site places the upper edge about 88 m from the stage front.

The source is the [USGS 3DEP EPT collection](https://registry.opendata.aws/usgs-lidar/) for [CO_DRCOG_2_2020](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/CO_DRCOG_2_2020/ept.json). The local crop includes 340,782 returns before classification and surface selection. The rebuild script offsets the horizontal coordinates in Web Mercator, applies a local ground scale, rotates to the auditorium and subtracts the vertical datum. Three oblique height grids use a weighted fit over nearby returns. The worker unprojects them, adds relief along the beds and joints, trims buried edges and calculates texture coordinates. The grids share some nearby returns with the terrain. They cannot resolve every vertical surface or hidden cavity.

The [venue's architecture account](https://www.redrocksonline.com/our-story/architecture/), [geological history](https://www.redrocksonline.com/our-story/geology/), [Denver Arts & Venues aerial photographs](https://www.artsandvenuesdenver.com/assets/doc/Red-Rocks-Map-and-Photos-of-Proposed-Locations-64c8e826e6.pdf), [recent aerial view](https://shop.inthebarrelphoto.com/red-rocks-morrison-co-6-12-2025), [Colorado Josh's photographs](https://www.coloradojosh.com/redrocks) and [roof installation photographs](https://scmetals.com/pages/project-red-rocks) informed shape, rock colour and relationships. The point cloud predates the new roof. The stage therefore uses later plans and images. Historical features and the current operating venue can differ.

## Views from the application

| Row 53 | Concert configuration |
| --- | --- |
| ![Seat view](previews/Seats.jpg) | ![Show](previews/Show.jpg) |
| **Ship Rock Grille** | **Signature tunnel** |
| ![Grille](previews/Grille.jpg) | ![Tunnel](previews/Tunnel.jpg) |

| **South lots and Trading Post** | **Trading Post entrance** |
| --- | --- |
| ![South parking from above](previews/South.jpg) | ![Trading Post and shop door](previews/Post.jpg) |
| **Side-stage doorway** | **Downtown from Top Plaza, telephoto** |
| ![Stage-side entrance](previews/Entrance.jpg) | ![Denver skyline](previews/Denver.jpg) |

## Backstage and visitor spaces

| **Dressing Room 1** | **Backstage corridor** |
| --- | --- |
| ![Exposed sandstone in the modeled green room](previews/Green-room.jpg) | ![Backstage corridor](previews/Backstage.jpg) |
| **Trading Post shop** | **Trading Post lawn** |
| ![Store and log ceiling](previews/Shop.jpg) | ![Rear porch and lawn](previews/Lawn.jpg) |
| **Visitor Center tower** | **Upper plaza** |
| ![Tower entrance](previews/Tower.jpg) | ![Kiosks and Ship Rock](previews/Plaza.jpg) |
| **Visitor Center restroom** | **Family room** |
| ![Restroom cubicles](previews/Washroom.jpg) | ![Family room](previews/Family.jpg) |

## Source and assets

- `main.js`, `world.js`, `controls.js`, `interface.js` and `map.js` build the application, share collision and movement data, and draw its controls.
- `campus.js`, `bowl.js`, and `plaza.js` export reusable scene builders. They take the shared context from `world.js`. `assets.js` and `relief-worker.js` reconstruct the three rock meshes from the compact binary range maps.
- [BOB](https://github.com/Bndrwe/bob) v1.3.2 generated the [ribbed lantern](assets/sconce.glb) from its [source](assets/sconce.pipe). Rebuild with `bob eval assets/sconce.pipe --scene --out assets/sconce.glb`. The lantern is an illustrative fixture. The larger architecture uses parameterized geometry and GPU instances.
- `tools/lidar.py` and `tools/relief.py` rebuild the geological data in order. Use Python with requests, laspy, lazrs, NumPy and SciPy. See [park data](campus.md) for the DEM and map process. `bash tools/aerial.sh` assembles the USGS orthoimagery using curl and ImageMagick. Run these optional authoring tools from the repository root. Data available from U.S. Geological Survey, The National Map. Park map credit goes to Denver Parks & Recreation.
- Three.js r180 and selected loaders are distributed under their [MIT license](lib/LICENSE.txt). The hard-surface materials use resized, recoloured and channel-separated copies of [Rock Face 03](https://polyhaven.com/a/rock_face_03), [Rustic Stone Wall 02](https://polyhaven.com/a/rustic_stone_wall_02), [Wood Table Worn](https://polyhaven.com/a/wood_table_worn), [Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02), [Rocky Terrain 02](https://polyhaven.com/a/rocky_terrain_02) and [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky). Thanks to Dario Barresi, Rico Cilliers, Amal Kumar, Dimitrios Savva, Rob Tuytel, Greg Zaal and Jarod Guest. These Poly Haven sources use [CC0](https://polyhaven.com/license). The sky provides lighting and atmosphere, not a photograph taken at Red Rocks.
- Visitors, traffic, exhibits, signatures and stage graphics illustrate types of activity. Ambient audio uses Web Audio synthesis, room responses and spatial playback. It contains no concert recording.

## Performance and limitations

Start with **Balanced** on an 8 GB Chromebook. **Low** drops sun shadows and reduces sample density. **High**, **Ultra** and **Photography** increase resolution and shadow quality. A native WebGPU adapter is preferred. WebGL 2 is the fallback. Use `?gl=1` to force WebGL 2 or `?gl=1&low` to start with the lowest preset. The sky, surfaces and models are vendored locally. No model download, third-party API or geolocation permission is required.

The base terrain and buildings stay resident. The renderer uses nested terrain resolutions, dynamic pixel scaling, view culling, distance-based prop batches, a worker, cached shadow maps and instanced visitors. The browser may cache raw range data in OPFS and reconstructed meshes in IndexedDB. Storage is optional. If the relief source or worker changes, update the cache revision in `storage.js`.

The reconstruction is incomplete at survey and photorealistic detail. Generalized road intersections, transitions at rock cutouts, clipped sightlines, floating or intersecting small props, simplified vegetation, approximate interiors and reduced crowd animation can be visible. The broad lighting uses an HDR environment, sun, hemisphere and local fills. Weather transitions use material changes and particles. The sun follows a solar approximation for Morrison. The HDR sky and stars are artistic. Rain does not simulate water flow. Reflections come from environment lighting. The WebGL high-end post pass includes approximate screen-space occlusion, bloom, depth of field and camera-motion blur. WebGPU uses direct rendering with fewer post effects. This version has no full scene streaming, cascaded shadow maps, temporal AA, KTX2, physical volumetrics, dynamic reflection probes or screen-space reflections. Real-device frame rates and memory use on ChromeOS are unmeasured.

## Checks

Use `npm install`, `npx playwright install chromium` and `npm test` to exercise the local site. Optionally set the CHROME environment variable to a Chromium executable. The browser tests sample walking surfaces, collisions, all rows, lot approaches, entrance-to-tower connections, stairs, gallery routes, restroom access and the tunnel. They also switch visitor levels and stage setups, exercise the controls, and render through the WebGL post pass. The tests check model consistency. They do not certify geographic accuracy or physical accessibility.
