"""Bake clipped OSM water surfaces for Citytrace using Shapely 2.

Supply OSMData’s simplified land polygons (WGS84 GeoJSON), the Taiwan OSM
extract (PBF), and its inland water polygons (WGS84 GeoJSON).
"""
import gzip
import json
import math
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

import osmium
from shapely import STRtree, make_valid
from shapely.geometry import LineString, Polygon, box, shape
from shapely.ops import linemerge, unary_union

STEP = .06
MIN_X, MIN_Y, MAX_X, MAX_Y = 118, 21.72, 122.16, 26.52
SCALE = 1000000


def features(path):
    for feature in json.loads(Path(path).read_text())["features"]:
        if feature["geometry"]:
            yield shape(feature["geometry"]), feature["properties"]


def parts(geom, kind):
    if geom.is_empty:
        return
    if geom.geom_type == kind:
        yield geom
    elif hasattr(geom, "geoms"):
        for member in geom.geoms:
            yield from parts(member, kind)


def ring_data(ring):
    # Open rings are sufficient for Canvas and Three.js and reduce transfer size.
    return [[round(x * SCALE), round(y * SCALE)] for x, y in list(ring.coords)[:-1]]


def polygons_data(geom, minimum_area):
    result = []
    for polygon in parts(geom, "Polygon"):
        if polygon.area >= minimum_area:
            result.append([ring_data(polygon.exterior), *map(ring_data, polygon.interiors)])
    return result


def water_lines(path):
    selected = osmium.filter.TagFilter(("natural", "coastline"), ("waterway", "river"),
                                       ("waterway", "canal"), ("waterway", "stream"))
    processor = osmium.FileProcessor(path).with_locations().with_filter(selected)
    for way in processor:
        if not way.is_way() or len(way.nodes) < 2:
            continue
        if all(node.location.valid() for node in way.nodes):
            yield LineString([(node.lon, node.lat) for node in way.nodes]), dict(way.tags)


def build(land_path, line_path, area_path):
    outline = []
    channels = []
    for geom, tags in water_lines(line_path):
        if tags.get("natural") == "coastline":
            outline.extend(parts(geom, "LineString"))
            continue
        kind = tags.get("waterway")
        if kind not in ("river", "canal", "stream") or tags.get("tunnel") not in (None, "", "no"):
            continue
        if tags.get("intermittent") == "yes" or (kind == "stream" and not tags.get("name")):
            continue
        width = re.fullmatch(r"\s*(\d+(?:\.\d+)?)\s*m?\s*", tags.get("width") or "")
        meters = min(75, float(width[1])) if width else {"river": 14, "canal": 8, "stream": 3}[kind]
        channels.extend(parts(geom.buffer(meters / 210000, quad_segs=2), "Polygon"))

    coastline = [Polygon(line) for line in parts(linemerge(outline), "LineString") if line.is_ring]
    coastline = [p for raw in coastline for p in parts(make_valid(raw), "Polygon") if p.area > 1e-9]
    detailed = tuple(coastline)
    coast_index = STRtree(detailed)
    # Retain the regional baseline for islands and mainland sections missing from the extract.
    for geom, _ in features(land_path):
        for base in parts(make_valid(geom), "Polygon"):
            matches = [detailed[i] for i in coast_index.query(base, predicate="intersects")]
            if not any(base.intersection(local).area > base.area * .4 for local in matches):
                coastline.append(base)
    land = unary_union(coastline).simplify(.000014, preserve_topology=True)
    land = list(parts(land, "Polygon"))
    land_index = STRtree(land)

    water = []
    for geom, tags in features(area_path):
        if tags.get("intermittent") == "yes" or tags.get("water") in ("wastewater", "swimming_pool"):
            continue
        water.extend(p for p in parts(make_valid(geom), "Polygon") if p.area >= 2e-8)
    water_index = STRtree(water)
    channel_index = STRtree(channels)

    tiles = {}
    counts = Counter()
    for x in range(math.floor(MIN_X / STEP), math.ceil(MAX_X / STEP)):
        for y in range(math.floor(MIN_Y / STEP), math.ceil(MAX_Y / STEP)):
            cell = box(x * STEP, y * STEP, (x + 1) * STEP, (y + 1) * STEP)
            land_pieces = [land[i].intersection(cell) for i in land_index.query(cell, predicate="intersects")]
            sea = 1 if not land_pieces else polygons_data(cell.difference(unary_union(land_pieces)), 1e-9)
            areas = [water[i].intersection(cell) for i in water_index.query(cell, predicate="intersects")]
            strips = [channels[i].intersection(cell) for i in channel_index.query(cell, predicate="intersects")]
            # Keep mapped banks authoritative and add modeled channel width where only a line exists.
            mapped = unary_union(areas)
            inland = mapped.union(unary_union(strips)).intersection(cell)
            if land_pieces:
                inland = inland.intersection(unary_union(land_pieces))
            else:
                inland = Polygon()
            inland = polygons_data(inland.simplify(.000008, preserve_topology=True), 1e-10)
            if sea or inland:
                tiles[f"{x},{y}"] = [sea, inland]
                counts["sea"] += bool(sea)
                counts["inland"] += bool(inland)
    print(f"Coast polygons: {len(coastline)}. Tiles: {len(tiles)}. {dict(counts)}")
    return tiles


def write_packs(tiles, output):
    packs = defaultdict(dict)
    for key, tile in tiles.items():
        x, y = map(int, key.split(","))
        if x < 2000 or y >= 425:
            pack = "islands"
        else:
            pack = "north" if y >= 409 else "central" if y >= 391 else "south"
        packs[pack][key] = tile
    for pack, tiles in packs.items():
        payload = json.dumps(tiles, separators=(",", ":")).encode()
        (Path(output) / f"water-{pack}.json.gz").write_bytes(gzip.compress(payload, mtime=0))


if __name__ == "__main__":
    land, lines, areas, output = sys.argv[1:]
    write_packs(build(land, lines, areas), output)
