#!/usr/bin/env bash
# Rounds per feature, from results.tsv. The before/after number.
# Usage: ./stats.sh
awk -F'\t' 'NR>1 && $2>0 { r[$1]++; if ($4=="undo") u[$1]++; last[$1]=$4 }
  END { for (f in r) printf "%-24s %2d rounds  %2d undone  %s\n", f, r[f], u[f], last[f] }' results.tsv
