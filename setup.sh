git clone . base_checkout
(cd base_checkout && git checkout --detach HEAD~1)
git clone . head_checkout
chmod +x bench/run_ios_text_harness_compare.sh