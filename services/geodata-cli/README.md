# Batch Geodata CLI (`services/geodata-cli`)

Container/CLI terpisah dari runtime `services/worker` untuk mengolah DEM Copernicus GLO-30 (atau FABDEM) dan poligon batas 6 Puak menjadi arsip `.pmtiles`.

## Pipeline Ringkas
1. Letakkan DEM GeoTIFF sumber di `services/geodata-cli/raw/copernicus-sumut.tif` dan poligon `lake_toba_main.geojson` (mengecualikan Samosir + Danau Sidihoni + Sibandang).
2. Jalankan `build_tiles.sh` di container Geodata CLI (`GDAL` + `rio-rgbify` + `tippecanoe` + `go-pmtiles`).
3. Output di `services/geodata-cli/out/`:
   - `sumut-terrain.<hash>.pmtiles` (Terrarium **Lossless WebP** `512×512`, `z6–z12`)
   - `puak-boundaries.<hash>.pmtiles` (`MVT`, batas kultural 6 puak)
4. Unggah ke bucket publik S3/CDN dengan header:
   - `Cache-Control: public, max-age=31536000, immutable`
   - CORS `Allow-Headers: Range, If-Match` dan `Expose-Headers: Accept-Ranges, Content-Range, Content-Length, ETag`.
