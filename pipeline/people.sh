#!/bin/sh
# pipeline/people.sh <ara3d-data>/assets <workdir>   (python: numpy, pillow ; node: meshoptimizer installed in <workdir>/node_modules)
set -e; cd "$(dirname "$0")"; python3 -W ignore 5_people.py "$1" "$2"; node 5_people_pack.mjs "$2" ../static/people
python3 - "$2" <<'P'
from PIL import Image;import json,sys
for c in json.load(open(sys.argv[1]+'/meta.json')):Image.open(sys.argv[1]+'/'+c['id']+'.png').save('../static/people/'+c['id']+'.webp',quality=86,method=4,exact=True)
P
