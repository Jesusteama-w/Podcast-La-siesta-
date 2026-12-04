#!/bin/sh
# Marca una versión nueva de la app: cambia el número en index.html y version.json.
# Correrlo antes de cada commit que cambie la app (desde la carpeta equipo/).
V=$(date +%Y%m%d%H%M)
sed -i "s#estilo.css?v=[0-9]*#estilo.css?v=$V#; s#config.js?v=[0-9]*#config.js?v=$V#; s#app.js?v=[0-9]*#app.js?v=$V#; s#name=\"lss-version\" content=\"[0-9]*\"#name=\"lss-version\" content=\"$V\"#" index.html
printf '{"v":"%s"}\n' "$V" > version.json
echo "versión $V"
