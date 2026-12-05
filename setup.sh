# Expect two sibling directories in the same checkout root: ./base and ./head containing the base and PR revisions.
# No extra setup beyond repository tooling; the script stages the repo's own harness workload, installs workspace deps, builds Release iOS example app, runs the harness 3 times, and summarizes the text workloads.
chmod +x verify_text_harness.sh