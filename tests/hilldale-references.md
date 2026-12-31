# University Avenue west, toward Hilldale

The first stretch west of the campus grid. It continues University Avenue from x = −3584 past Shorewood Boulevard and Blackhawk Avenue to Highbury Road, with the blocks on both sides. Hilldale itself starts near x = −4190 and is not included yet. The campus, height, shoreline and lighting files are unchanged.

## Extent

| | West | North | East | South |
| --- | --- | --- | --- | --- |
| Data | −4096 | −128 | −3584 | 512 |
| Limit of travel | −3986 | 88 | campus limit, −3474 | 400 |

Coordinates are metres from 43.077° N, 89.4° W, with x east and z south. The strip between the two limits keeps the end of the data out of reach. Beyond it, the distant hills continue as before.

Shared rooms still end at the campus limit, because the positions that clients and the server exchange stop there. The district is closed while a visitor is in a room. Motorcycles also stop at the old limit: `src/road-rules.js` has no streets here yet.

## Sources

- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0: streets, paths, footprints, land use, trees and street furniture. The base timestamp of the extract is 2026-12-31T09:05:50Z.
- [U.S. Geological Survey 3DEP](https://www.usgs.gov/3d-elevation-program), public domain: [the 2017 Dane County lidar survey](https://usgs-lidar-public.s3.amazonaws.com/WI_DaneCo_2017/ept.json) for the ground, roofs and tree crowns.

No photographs were used. Facades, colors and signs come from the shared building kit and do not reproduce the real shops yet. Eight garage-sized buildings had no roof in the 2017 survey and are 4.2 m high by assumption. Anything built after 2017 has the wrong height.

## Rebuild

Run from the project root with Python 3, NumPy, SciPy, Shapely 2, rasterio, laspy, lazrs and pyproj.

```sh
work=$(mktemp -d)
curl -fsS https://overpass-api.de/api/interpreter -o "$work/osm.json" --data-urlencode 'data=[out:json][timeout:60][bbox:43.068935,-89.458153,43.079304,-89.442436];
(
  way[building];relation[building];way["building:part"];
  way[highway];way[railway];way[barrier];way[amenity=parking];
  way[leisure];way[landuse];relation[landuse];way[natural];
  node[natural=tree];node[highway];node[amenity];
);out geom;'
python3 scripts/hilldale-lidar.py "$work/lidar"
python3 scripts/hilldale.py "$work/osm.json" "$work/lidar"
```

The lidar step downloads 92 tiles, 26 MB. The map query returns current data, so compare the counts below after a rebuild. Both scripts accept another rectangle as `west north south`, in multiples of 128 m.

This revision has 208 buildings, 207 road and path segments, 22 surface areas, 548 trees and 30 fixtures. The two surveys overlap for 12 m at x = −3584. Their median difference there is 0 m, 95% of the samples are within 0.07 m and the largest difference is 0.3 m. The game blends it out over 32 m.

## Format

`public/world/hilldale.gz` is gzip-compressed JSON.

- `bounds` is west, north, east and south. `grade` has one row per `step` metres from north to south. Each row begins with its first elevation in centimetres above the lake, followed by the differences.
- `buildings`, `roads`, `areas`, `trees`, `props`, `walls` and `gardens` have the fields of `campus.gz`. A building replaces the campus building with the same number. The campus extract already had those within 260 m of the grid, with guessed heights.
- `crossings` lists the index of a road and its paint. `oneway` lists the index, the direction along its points and whether it has a single lane.
