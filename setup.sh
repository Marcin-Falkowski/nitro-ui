set -e
mkdir -p /tmp/actionlint-bin
cd /tmp/actionlint-bin
curl -sSfL -o al.tgz https://github.com/rhysd/actionlint/releases/download/v1.7.7/actionlint_1.7.7_linux_amd64.tar.gz
tar xzf al.tgz actionlint
./actionlint -version