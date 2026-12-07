# Reproduce the review experiment

The reviewer ran the same files and commands against base `139f688ff615cf681df1ef999a36f08eb89f186a` and head `1007cd4c8d319567ff7331fdee06ce469426cad4`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47781120479), run:

```sh
git worktree add --detach ../test-head 1007cd4c8d319567ff7331fdee06ce469426cad4
python3 experiment.py experiment.json ../test-head 1007cd4c8d319567ff7331fdee06ce469426cad4 b1fd1809e936a0afbed62844bc26ecdc069265cb6a99c512ea8ed50b56d150ff head.json
git worktree add --detach ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a
python3 experiment.py experiment.json ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a b1fd1809e936a0afbed62844bc26ecdc069265cb6a99c512ea8ed50b56d150ff base.json
```
