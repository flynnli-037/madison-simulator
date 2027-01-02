# University Avenue west and Hilldale

The district west of the campus grid. It continues University Avenue from x = −3584 past Shorewood Boulevard, Blackhawk Avenue and Midvale Boulevard to North Segoe Road. South of the avenue it takes in Hilldale: Price Place, The Plaza, both parking ramps, Target and the streets around them as far as Heather Crest. The campus, height, shoreline and lighting files are unchanged.

## Extent

| | West | North | East | South |
| --- | --- | --- | --- | --- |
| Data | −4608 | −128 | −3584 | 768 |
| Limit of travel | −4498 | 88 | campus limit, −3474 | 656 |

Coordinates are metres from 43.077° N, 89.4° W, with x east and z south. The strip between the two limits keeps the end of the data out of reach. Beyond it, the distant hills continue as before. Inside it they sink below the streamed ground near the camera, in WebGL 2 and in native WebGPU.

Shared rooms still end at the campus limit, because the positions that clients and the server exchange stop there. The district is closed while a visitor is in a room. Motorcycles also stop at the old limit: `src/road-rules.js` has no streets here yet.

## Sources

- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0: streets, paths, footprints, land use, trees and street furniture. The base timestamp of the extract is 2026-12-31T09:05:50Z.
- [U.S. Geological Survey 3DEP](https://www.usgs.gov/3d-elevation-program), public domain: [the 2017 Dane County lidar survey](https://usgs-lidar-public.s3.amazonaws.com/WI_DaneCo_2017/ept.json) for the ground, roofs and tree crowns.

- Booking sites for the SpringHill Suites at 4601 Frey Street, which opened after the lidar flight: [Northstar Meetings Group](https://www.northstarmeetingsgroup.com/Meeting-Event-Venues/Madison/Convention-Hotel/SpringHill-Suites-Madison-p59430401) and [HotelPlanner](https://www.hotelplanner.com/Hotels/292408/Reservations-Springhill-Stes-Madis-Marriott-Madison-4601-Frey-St-53705). Both list 11 floors.

The mall is one footprint in OpenStreetMap with a building part for each tenant. Where the roofs of the tenants differ by more than 2 m in the lidar, the generator cuts the footprint and gives each piece its own height. The pieces are 5.1 to 10.3 m high.

These heights are assumptions:

- The hotel tower is 34.7 m high for its 11 floors and stands on the west end of the footprint. The low wing is 7.6 m high.
- Twelve garage-sized buildings had no roof in the 2017 survey and are 3.5 or 4.2 m high.
- Anything else built or altered after 2017 has the wrong height.

## Rebuild

Run from the project root with Python 3, NumPy, SciPy, Shapely 2, rasterio, laspy, lazrs and pyproj.

```sh
work=$(mktemp -d)
curl -fsS https://overpass-api.de/api/interpreter -o "$work/osm.json" --data-urlencode 'data=[out:json][timeout:60][bbox:43.068935,-89.458153,43.079304,-89.442436];
(
  way[building];relation[building];way["building:part"];
  way[highway];way[railway];way[barrier];way[amenity=parking];
  way[leisure];way[landuse];relation[landuse];way[natural];
  node[natural=tree];node[highway];node[amenity];node[shop];way[shop];
);out geom;'
python3 scripts/hilldale-lidar.py "$work/lidar"
python3 scripts/hilldale.py "$work/osm.json" "$work/lidar"
```

The lidar step downloads 223 tiles, 55 MB. The map query returns current data, so compare the counts below after a rebuild. Both scripts accept another rectangle as `west north south`, in multiples of 128 m.

This revision has 462 buildings, 674 road and path segments, 59 surface areas, 1367 trees, 121 fixtures and 122 shop fronts. The two surveys overlap for 12 m at x = −3584. Their median difference there is 0 m, 95% of the samples are within 0.09 m and the largest difference is 0.58 m. The game blends it out over 32 m.

## Format

`public/world/hilldale.gz` is gzip-compressed JSON.

- `bounds` is west, north, east and south. `grade` has one row per `step` metres from north to south. Each row begins with its first elevation in centimetres above the lake, followed by the differences.
- `buildings`, `roads`, `areas`, `trees`, `props`, `walls` and `gardens` have the fields of `campus.gz`. A building replaces the campus building with the same number. The campus extract already had those within 260 m of the grid, with guessed heights.
- `crossings` lists the index of a road and its paint. `oneway` lists the index, the direction along its points and whether it has a single lane.
- `shops` lists the tenants of the mall, one entry for each stretch of wall that faces a street or walk: the number of the building, the name, the kind of business and the two ends of the stretch. The name is empty where the map has none. Interior walls and walls without a walk or street within 13 m have no entry.
