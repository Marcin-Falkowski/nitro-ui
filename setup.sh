set -e
mkdir -p /tmp/kt && cd /tmp/kt && curl -sSL -o k.zip https://github.com/JetBrains/kotlin/releases/download/v2.0.21/kotlin-compiler-2.0.21.zip && unzip -q k.zip