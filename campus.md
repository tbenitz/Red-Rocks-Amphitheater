# Red Rocks Park • field notes and source inventory

This is a virtual reconstruction. It is unsuitable for travel directions, determining accessibility or planning access to restricted areas. Concert ingress, trail closures, transportation and parking rules change. See [the venue's current arrival instructions](https://www.redrocksonline.com/plan-your-visit/getting-here/).

## Reference frame and terrain

The origin at the stage lip is approximately 39.66554° N, 105.20523° W. The stage-facing direction from the seating is about 75° true. The positive X axis runs south-southeast, Z runs west-southwest toward the upper plaza and Y measures metres up relative to the model datum around 1,933 m. The [City and County of Denver Parks and Recreation park map](https://www.denvergov.org/files/assets/public/v/2/parks-and-recreation/documents/trails/redrocks_parkmap.pdf) supplies georeferenced control points for parking, roads and trails. Denver's map is generalized. The stage alignment was adjusted to the 2020 lidar and checked against [USGS aerial imagery](https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer). The flanks use a 5 × 5 mosaic of zoom 16 tiles from the USGS National Map imagery service. The mosaic was re-encoded as WebP. Imagery along the outer margins can repeat. See [USGS terms and attribution](https://www.usgs.gov/faqs/what-are-terms-uselicensing-map-services-and-data-national-map). Data available from U.S. Geological Survey, The National Map.

Elevation data are from **USGS National Elevation Dataset via [Mapzen Terrain Tiles](https://www.mapzen.com/blog/terrain-tile-service/) on [AWS Open Data](https://registry.opendata.aws/terrain-tiles/)**. The tiled sources include USGS NED 1/3 arc-second and 1/9 arc-second data in parts of the Denver region. Source resolution varies across the terrain. The model resamples the elevations at intervals of 6, 16 and 96 m and interpolates the near-field surface on a 3 m mesh. Smaller sampling intervals do not establish finer survey accuracy. Local grading clears floors, roads, walls, tunnel space and the separately modeled main formations. Beyond the central park, the foothills and eastern hogback use reduced detail. The eastern view extends through the metro area using a second, coarser elevation grid.

The main terrain mesh extends roughly 5 km in each local direction. The high detail area centers on the amphitheatre. Public road alignments run to the mapped edges of the park. Off-site streets, full regional trails and private or service facilities are outside the scope of this reconstruction.

## Parking inventory

Each nonrectangular boundary was simplified separately from the Denver map. For the three south lots the outer corners and shoulders were then adjusted against aerial imagery and lidar intensity, with the grade fitted by least squares to ground returns within each lot. Their approximate extents along the **local X and Z axes** are 286 × 163 m for Upper South, 152 × 106 m for Lower South 1 and 216 × 121 m for Lower South 2. These bounding rectangles include land outside the irregular outlines. Area refers to horizontal polygon area in this model, before any surface subdivision. Height refers to the selected arrival point relative to stage level. Every lot has a fitted grade. Accessible paint, parked cars, lighting, individual trees, signs and barriers are illustrative.

| Lot | Model area | Arrival height | Evidence and limits |
| --- | ---: | ---: | --- |
| Upper North | 19,457 m² | +24.2 m | Curving paved lot south of Alameda, screened by Creation Rock. The landmark record gives roughly 4.9 acres. |
| Lower North | 12,768 m² | −13.7 m | Triangular red gravel lot with two access points on Trading Post Road. The landmark record gives about 3.2 acres. |
| Upper South | 16,664 m² | −32.9 m | Gravel strip below Ship Rock with paved northern apron. Historical acreage exceeds the current map polygon. The dark pavement and gravel are separate surfaces. |
| Lower South 1 | 10,647 m² | −64.4 m | Western member of the pair near Trading Post Road. The entrance positions are estimated. |
| Lower South 2 | 20,482 m² | −77.6 m | Larger eastern lot at the bend of Red Rocks Park Road. Striping and apron details are interpreted. |
| Top Circle | 1,602 m² | +38.8 m | Drop-off loop above Upper North. Historical records describe a concrete turnaround and paved island. The model simplifies the stall pattern. |
| Jurassic | 29,797 m² | −104.4 m | Eastern lot near Entrance 2, confirmed by the current arrival guide. The surface treatment and internal circulation are estimated. |

## Roads, approaches and attractions

| Area | Documented reference | Model interpretation |
| --- | --- | --- |
| W. Alameda Parkway, Trading Post Road, Ship Rock Road, Red Rocks Park Road, Red Rocks Trail Road, Plains View Road | Denver park map, USGS aerial view, landmark record RR-9 | Simplified centerlines with grade smoothing. Road widths, turning radii, shoulders, junction profiles and traffic are estimates. |
| Rock Ridge or Lizard Head Tunnel | Landmark record RR-12 | Approximate 18 m bore with a roughly 8 m by 6 m opening. Rock at the portals is sculpted. This is separate from the backstage passage. |
| North Walk, north stairs, Upper North connection | RR-14, RR-15, RR-25 | Roughly 216 m along the concrete north walkway, with rails, lower stairs and a separate four-flight connector between parking areas. Approach stair dimensions and the link toward Lower North are approximate. |
| South Ramp and South Slope Stairway | RR-3, RR-18 and renovation photos | Curving elevated approach with a roughly 4 m concrete deck, tapering supports, metal railings and five flights of eight steps. The modeled route includes its parking approach. The exact current bridge profiles and pier positions are unknown. |
| Upper concourse | RR-21, Denver map | Sloped route from Top Circle to the north end of the plaza. Contemporary grades, edges and the handrail layout are estimates. |
| Trading Post, nearby trails and box office | RR-4, RR-5, RR-30 and RR-34–36, current map | The shop and garden have a local graded pad aligned with the access paths. The building sits about 25 m from the initial mapped anchor. The ticket windows are exterior studies. The final slopes connecting the complex to the stage are interpretive. |
| Trading Post Trail, Red Rocks Trail, Geologic Overlook, Will Call Trail and Dakota Ridge connection | RR-28–30, official visitor instructions, park map | Mapped portions with simplified connections. The Trading Post route spans about 2.4 km. Walk surfaces are widened in places. Trail steps, culverts and footbridges are incomplete. |
| Seven Ladders, Nine Parks, Picnic, Frog, Lizard Head and satellite outcrops | Denver map rock groups, USGS aerial imagery, [venue architecture notes](https://www.redrocksonline.com/our-story/architecture/) | Sculpted profiles above the actual terrain. Individual forms, textures and erosion patterns are estimated. Only the three principal rocks use the separate lidar reconstruction. |

## Additional visual and documentary sources

- The [National Park Service landmark nomination](https://irma.nps.gov/DataStore/FileSource/Get/2308097?filename=Red_Rocks_Park_Mt_Morrison_CCC_Camp_NHL_SecFinal_2015-07-21.pdf) provides the RR resource numbers above. Pages 14–23 describe the park features and construction history. Historical measurements were used as checks against current mapping.
- The [Library of Congress historic landscape survey](https://tile.loc.gov/storage-services/master/pnp/habshaer/co/co0900/co0994/data/co0994data.pdf) includes photographs of the South Ramp and visitor center in figures 93 and 94.
- The [South Ramp replacement report](https://www.enr.com/articles/59803-best-project-highway-bridge-red-rocks-south-ramp-structures), [visitor photos and walking account](https://www.uponarriving.com/red-rocks/), and [Denver parking diagram](https://denverconvention.com/media/general/Redrocks_parkingmap.pdf) informed rail materials, entrances and circulation. The schematic parking diagram was used only for relationships between places.
- Denver map credit goes to Denver Parks and Recreation. [City of Denver Open Data Catalog](https://data.denvergov.org) datasets carry [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) terms. Project control points are transformed, simplified and adjusted. The original map artwork is not bundled.

## Rebuilding

Run `python tools/park.py` from the project root with NumPy, SciPy, Pillow, PyMuPDF and curl installed. A writable cache directory can be passed as the first argument. The utility reads Terrarium zoom 12 and 15 tiles, samples elevation relative to the local datum, and extracts simplified metric control points from the georeferenced Denver map. It writes `terrain.js`. A changed map edition may require reviewing the vector feature indices. No map service or elevation API is needed at runtime.

The geometry module `campus.js` builds connected decks and interpolates the walking grade independently from individual stair treads. It exposes named map polylines and three approach paths. Long-range vegetation, road traffic and parking props use instances, distance checks and on-demand groups. Terrain detail varies with camera position and graphics setting. Small seams can remain at path edges and between sculpted rocks and the elevation surface.

## Downtown Denver

The [USGS 3DEP DRCOG 2020 point cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/CO_DRCOG_2_2020/ept.json) supplies the downtown roof elevations. The sample covers approximately 1.92 × 1.82 km centered on 39.748° N, 104.992° W. WGS84 geodesic distances and azimuths put the center about 20.45 km from the stage at 63.34° true. From the upper plaza this is roughly 12° left of the stage-facing axis. The separate skyline viewpoint changes only the lens and camera orientation at plaza level.

The renderer uses 4 × 8 m cells, retaining the skyline profile and relative heights. It corrects the terrain and roofs for approximate Earth curvature. The tallest roof returns include equipment. For scale, compare [published Denver tower heights](https://www.skyscrapercenter.com/city/denver). The skyline reflects the scan date. Facades, weather visibility and night lighting are illustrative. The regional surface uses 200 m samples from zoom 10 Terrarium tiles and a zoom 11 USGS aerial mosaic. Atmospheric refraction, buildings outside the sample and later construction are omitted.

Run `python tools/denver.py` with requests, laspy, lazrs, NumPy, SciPy, pyproj and Pillow to regenerate `denver-data.js`. Run `bash tools/aerial.sh` with curl and ImageMagick to rebuild both aerial mosaics. Cached source tiles in `refs/` are unnecessary at runtime.
