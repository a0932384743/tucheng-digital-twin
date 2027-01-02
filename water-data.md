# Citytrace water data

The water layer includes sea surfaces derived from the OpenStreetMap coastline and inland water surfaces from OpenStreetMap. Narrow mapped waterways that have only a centerline use the tagged width where available, or an estimated width by feature type. The layer describes map geometry and does not model changing water levels or water flow.

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived water data in the `water-*.json.gz` packs is available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).

## Rebuild the layer

Use GDAL and Python with Shapely 2 and pyosmium. Download the Taiwan OSM PBF from [Geofabrik](https://download.geofabrik.de/asia/taiwan.html), and the simplified Mercator land polygons from [OSMData](https://osmdata.openstreetmap.de/data/land-polygons.html). The existing Taiwan extract supplies detailed coastline wherever it contains a complete outline. The OSMData polygons fill gaps outside those outlines.

```sh
ogr2ogr -t_srs EPSG:4326 -spat 118 21.72 122.16 26.52 -spat_srs EPSG:4326 \
  -clipsrc spat_extent land.geojson simplified_land_polygons.shp

# Preserve inland water tags and export legacy riverbanks as areas.
sed -e '/^closed_ways_are_polygons=/s/$/,waterway=riverbank/' \
  -e '/^attributes=name,type,aeroway,/s/$/,water,waterway,intermittent/' \
  /usr/share/gdal/osmconf.ini > water-osm.ini
ogr2ogr -oo CONFIG_FILE=water-osm.ini \
  -where "natural = 'water' OR waterway = 'riverbank' OR landuse IN ('reservoir','basin')" \
  inland.geojson taiwan-latest.osm.pbf multipolygons

python build-water.py land.geojson taiwan-latest.osm.pbf inland.geojson .
```
