#!/bin/bash
# Every shot, frame by frame. Finished frames are kept, so it can be stopped and started again.
P=${BPY:-python3}; cd "$(dirname "$0")/.."
export TH=.1
$P 3d/bar.py load content/3d/load 1 100 20
$P 3d/bar.py open content/3d/open 1 80 12
$P 3d/bar.py end content/3d/end 1 80 12
$P 3d/bar.py panel content/3d/panel 1 100 32
$P 3d/bar.py social content/3d/social 1 200 32
