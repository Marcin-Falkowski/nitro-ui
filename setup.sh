cd .review-scheduler
curl -fsSL --retry 3 https://github.com/JetBrains/kotlin/releases/download/v2.2.0/kotlin-compiler-2.2.0.zip -o compiler.zip
unzip -q compiler.zip
mvn -B -ntp -s settings.xml org.apache.maven.plugins:maven-dependency-plugin:3.8.1:copy-dependencies -DoutputDirectory="$PWD/libs"
for artifact in libs/*.aar; do
  unzip -p "$artifact" classes.jar > "${artifact%.aar}-classes.jar"
done
find "$ANDROID_HOME/platforms" -name android.jar | sort -V | tail -n 1 > android-path
test -s android-path
