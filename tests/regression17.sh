#!/bin/bash
set -e
mkdir -p ../review17/tests
for test in unit lounge match maps options systems transit reachable preflight presentation seats roles11 pairs12 interior13 quality14 medium15 large16;do
 echo "$test";node tests/$test.js
done
node scripts/visibility16.js --check
for test in recovery17 touch17 buttons13 cache16;do
 echo "$test";python tests/$test.py
done
echo PASS
