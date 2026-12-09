set -e
mkdir -p "$EVIDENCE_DIR" /tmp/out
javac -d /tmp/out probe/stub/android/animation/TimeInterpolator.java
/tmp/kt/kotlinc/bin/kotlinc -cp /tmp/out packages/nitro-ui-renderer/android/src/main/java/com/margelo/nitro/renderer/SpringInterpolator.kt probe/Probe.kt -include-runtime -d /tmp/probe.jar 2> "$EVIDENCE_DIR/kotlinc.log" || { tail -20 "$EVIDENCE_DIR/kotlinc.log"; exit 2; }
java -cp /tmp/probe.jar:/tmp/out com.margelo.nitro.renderer.ProbeKt | tee "$EVIDENCE_DIR/probe.txt"