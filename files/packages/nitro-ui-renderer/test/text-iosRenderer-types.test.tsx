import { expect, test } from "bun:test";
import ts from "typescript";

function compile(source: string) {
  const fileName = "/virtual/test.tsx";
  const options: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    skipLibCheck: true,
    noEmit: true,
    types: ["react"],
    allowImportingTsExtensions: true,
    baseUrl: ".",
    paths: {
      "nitro-ui-renderer": ["./src/index.ts"],
      "nitro-ui-core": ["../nitro-ui-core/src/index.ts"],
      "nitro-ui-layout": ["../nitro-ui-layout/src/index.ts"],
      "nitro-ui-runtime": ["../nitro-ui-runtime/src/index.ts"],
      "#nitro/*": ["./nitrogen/generated/shared/javascript/*.cjs"],
    },
  };

  const host = ts.createCompilerHost(options, true);
  const originalReadFile = host.readFile.bind(host);
  const originalFileExists = host.fileExists.bind(host);
  host.readFile = (name) => name === fileName ? source : originalReadFile(name);
  host.fileExists = (name) => name === fileName ? true : originalFileExists(name);
  const program = ts.createProgram([fileName], options, host);
  return ts.getPreEmitDiagnostics(program);
}

function messages(diags: readonly ts.Diagnostic[]) {
  return diags.map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n"));
}

test("core-text requires numberOfLines={1}", () => {
  const diags = compile(`
    import { Text } from "nitro-ui-renderer";
    export const bad = <Text iosRenderer="core-text">Hello</Text>;
  `);
  expect(messages(diags).join("\n")).toContain('Property \'numberOfLines\' is missing');
});

test("core-text rejects numberOfLines other than 1", () => {
  const diags = compile(`
    import { Text } from "nitro-ui-renderer";
    export const bad = <Text iosRenderer="core-text" numberOfLines={2}>Hello</Text>;
  `);
  expect(messages(diags).join("\n")).toContain('Type \'2\' is not assignable to type \'1\'');
});

test("label renderer and core-text with numberOfLines={1} are accepted", () => {
  const diags = compile(`
    import { Text } from "nitro-ui-renderer";
    export const ok1 = <Text numberOfLines={1}>Hello</Text>;
    export const ok2 = <Text iosRenderer="label" numberOfLines={3}>Hello</Text>;
    export const ok3 = <Text iosRenderer="core-text" numberOfLines={1}>Hello</Text>;
  `);
  expect(messages(diags)).toEqual([]);
});
