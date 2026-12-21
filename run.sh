#!/bin/sh
# Website chalane ke liye:  sh run.sh
cd "$(dirname "$0")"
exec python3 server.py
