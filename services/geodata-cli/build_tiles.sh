#!/usr/bin/env bash
set -euo pipefail

# Pipeline Fase 0/1: DEM Copernicus GLO-30 -> Terrarium Lossless WebP PMTiles (z6-z12, 512x512)
# Prasyarat: gdalwarp, gdal_rasterize, rio-rgbify, tippecanoe, pmtiles (go-pmtiles)

RAW_DEM="${1:-./raw/copernicus-sumut.tif}"
TOBA_WATER_MASK="${2:-./raw/lake_toba_main_only.geojson}"
OUT_DIR="./out"
mkdir -p "$OUT_DIR" work

# 1. Hydro-flattening khusus badan air utama Danau Toba (905m) - TIDAK menyentuh Danau Sidihoni (1300m)
cp "$RAW_DEM" work/dem_hydro.tif
if [[ -f "$TOBA_WATER_MASK" ]]; then
  gdal_rasterize -burn 905 "$TOBA_WATER_MASK" work/dem_hydro.tif
fi

# 2. Reproyeksi ke Web Mercator (EPSG:3857) untuk bounding box Tanah Batak [97.0, 0.3, 100.5, 4.3]
gdalwarp -t_srs EPSG:3857 -r bilinear -te_srs EPSG:4326 -te 97.0 0.3 100.5 4.3 \
  work/dem_hydro.tif work/dem_3857.tif

# 3. Encode Terrarium RGB Lossless WebP (z6-z12, 512x512) -> mbtiles -> pmtiles
rio rgbify -b -32768 -i 0.00390625 --min-z 6 --max-z 12 --format webp \
  --co LOSSLESS=TRUE work/dem_3857.tif work/sumut-terrain.mbtiles

HASH=$(sha256sum work/sumut-terrain.mbtiles | cut -c1-10)
pmtiles convert work/sumut-terrain.mbtiles "$OUT_DIR/sumut-terrain.${HASH}.pmtiles"

# 4. Vector Tiles batas 6 puak
if [[ -f "./raw/puak-boundaries.geojson" ]]; then
  tippecanoe -o work/puak-boundaries.mbtiles -Z 5 -Z12 -z 12 \
    --simplification=10 --detect-shared-borders --force \
    -l puak ./raw/puak-boundaries.geojson
  BHASH=$(sha256sum work/puak-boundaries.mbtiles | cut -c1-10)
  pmtiles convert work/puak-boundaries.mbtiles "$OUT_DIR/puak-boundaries.${BHASH}.pmtiles"
fi

echo "Selesai. Output berada di $OUT_DIR"
