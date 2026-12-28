#!/bin/bash
# USGS The National Map orthoimagery, contiguous Web Mercator tiles.
set -eu
mkdir -p refs/ortho
for j in {24887..24891}; do
  for i in {13614..13618}; do
    name=refs/ortho/$j-$i.jpg
    if [ ! -s "$name" ]; then
      curl --retry 2 -fsSL "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/16/$j/$i" -o "$name"
    fi
  done
done
montage -tile 5x5 -geometry +0+0 refs/ortho/248{87..91}-136{14..18}.jpg -quality 90 assets/hills.webp

# Regional drape between the park and downtown.
mkdir -p refs/metro
for j in {776..778}; do
  for i in {425..427}; do
    name=refs/metro/$j-$i.jpg
    if [ ! -s "$name" ]; then
      curl --retry 2 -fsSL "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/11/$j/$i" -o "$name"
    fi
  done
done
montage -tile 3x3 -geometry +0+0 refs/metro/77{6..8}-42{5..7}.jpg -quality 88 assets/metro.webp
