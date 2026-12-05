set -euxo pipefail
export EVIDENCE_DIR=${EVIDENCE_DIR:-$PWD/evidence}
cd packages/react-nitro-networking
swift run BuildSmoke >"$EVIDENCE_DIR/buildsmoke.stdout" 2>"$EVIDENCE_DIR/buildsmoke.stderr"