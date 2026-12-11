# Reproduce the review experiment

The reviewer ran the same files and commands against base `ec0a9ef0e76edfb606914c676c0e1e1e40101a1b` and head `d06938dd3a2b4d924701f337f2dcd51fcd788b52`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48744248525), run:

```sh
git worktree add --detach ../test-head d06938dd3a2b4d924701f337f2dcd51fcd788b52
python3 experiment.py experiment.json ../test-head d06938dd3a2b4d924701f337f2dcd51fcd788b52 01d5338309053ef946ba03afe2d9e7c6a88a18bc216d8c3980b04b5acfec679d head.json
git worktree add --detach ../test-base ec0a9ef0e76edfb606914c676c0e1e1e40101a1b
python3 experiment.py experiment.json ../test-base ec0a9ef0e76edfb606914c676c0e1e1e40101a1b 01d5338309053ef946ba03afe2d9e7c6a88a18bc216d8c3980b04b5acfec679d base.json
```
