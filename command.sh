cd .review-scheduler
android=$(cat android-path)
libs=$(find "$PWD/libs" -name '*.jar' | paste -sd: -)
classpath="$android:$libs"
scheduler=../packages/nitro-ui-core/android/src/main/java/com/margelo/nitro/core/HybridAnimationFrameScheduler.kt
mkdir classes
./kotlinc/bin/kotlinc "$scheduler" Bridge.kt -jvm-target 17 -cp "$classpath" -d classes
./kotlinc/bin/kotlinc SchedulerTest.kt -jvm-target 17 -cp "classes:$classpath" -d classes
export PATH="$JAVA_HOME/bin:$PATH"
java -Drobolectric.dependency.repo.url=https://maven-central.storage-download.googleapis.com/maven2 -cp "classes:kotlinc/lib/kotlin-stdlib.jar:$libs:$android" org.junit.runner.JUnitCore com.margelo.nitro.core.SchedulerTest 2>&1 | tee "$EVIDENCE_DIR/junit.txt"
