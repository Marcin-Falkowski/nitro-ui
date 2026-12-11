# Reproduce the review experiment

The reviewer ran the same files and commands against base `ec0a9ef0e76edfb606914c676c0e1e1e40101a1b` and head `54142638e81585303e8316f85a568d87f0ac1531`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48762709843), run:

```sh
git worktree add --detach ../test-head 54142638e81585303e8316f85a568d87f0ac1531
python3 experiment.py experiment.json ../test-head 54142638e81585303e8316f85a568d87f0ac1531 0f0dcc6e182842c4fe0ce3903d3dcd4daf8a2ced2562f55fc3ebf629318c44a6 head.json
git worktree add --detach ../test-base ec0a9ef0e76edfb606914c676c0e1e1e40101a1b
python3 experiment.py experiment.json ../test-base ec0a9ef0e76edfb606914c676c0e1e1e40101a1b 0f0dcc6e182842c4fe0ce3903d3dcd4daf8a2ced2562f55fc3ebf629318c44a6 base.json
```
