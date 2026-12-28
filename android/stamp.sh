#!/bin/bash
# Puts one version number into the pages: stamp.sh folder
set -e; V=$(date -u +%Y%m%d%H%M%S)
sed -i "s/__V__/$V/g" $1/index.html; echo -n "$V" > $1/version.txt
sed -i -E "s/const B='[0-9]+'/const B='$V'/" $1/business/index.html; grep -q "const B='$V'" $1/business/index.html
echo -n "$V" > $1/business/version.txt; echo "Version $V"
