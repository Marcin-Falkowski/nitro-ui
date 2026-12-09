set -e
curl -fsSL -o /tmp/kc.zip https://github.com/JetBrains/kotlin/releases/download/v2.1.0/kotlin-compiler-2.1.0.zip
mkdir -p /tmp/kc && unzip -q /tmp/kc.zip -d /tmp/kc
/tmp/kc/kotlinc/bin/kotlinc -version