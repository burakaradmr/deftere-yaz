#!/usr/bin/env bash
# Son commit'i yayına alır. Çalışma klasöründeki yarım iş yayına çıkmaz.
set -euo pipefail
cd "$(dirname "$0")"
[ -z "$(git status --porcelain)" ] || { echo "Commit edilmemiş değişiklik var."; exit 1; }
npm test --silent >/dev/null || { echo "Testler geçmedi, yayın yapılmadı."; exit 1; }
kok="$HOME/.local/share/deftere-yaz"; surum=$(git rev-parse --short HEAD)
mkdir -p "$kok/$surum"
git archive HEAD acik sunucu.mjs package.json | tar -x -C "$kok/$surum"
eski=$(readlink "$kok/canli" || true)
if [ -n "$eski" ] && [ "$eski" != "$surum" ]; then ln -sfn "$eski" "$kok/onceki"; fi
ln -sfn "$surum" "$kok/canli"
systemctl --user restart deftere-yaz
for _ in $(seq 20); do curl -fsS -o /dev/null http://127.0.0.1:8177/defter/ 2>/dev/null && { echo "Yayında: $surum"; exit 0; }; sleep .3; done
echo "Servis cevap vermiyor. Geri dönmek için: ln -sfn ${eski:-?} $kok/canli"; exit 1
