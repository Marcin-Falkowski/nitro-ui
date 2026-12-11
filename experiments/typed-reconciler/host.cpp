// Minimal two-unit host: evaluates each .hbc in order in one runtime, as the Nitro UI runtime runs
// its framework unit before the app bytecode.
#include <hermes/hermes.h>
#include <jsi/jsi.h>
#include <fstream>
#include <iostream>
#include <sstream>

using namespace facebook;

#ifdef NATIVE_UNIT
extern "C" SHUnit *sh_export_recon(void);
#endif

int main(int argc, char **argv) {
  auto runtime = facebook::hermes::makeHermesRuntime();
  auto print = jsi::Function::createFromHostFunction(
      *runtime, jsi::PropNameID::forAscii(*runtime, "print"), 1,
      [](jsi::Runtime &rt, const jsi::Value &, const jsi::Value *args, size_t count) {
        for (size_t i = 0; i < count; i++) std::cout << (i ? " " : "") << args[i].toString(rt).utf8(rt);
        std::cout << std::endl;
        return jsi::Value::undefined();
      });
  runtime->global().setProperty(*runtime, "print", print);
#ifdef NATIVE_UNIT
  // Same call the Nitro UI runtime uses for its native framework unit.
  runtime->evaluateSHUnit(sh_export_recon);
#endif
  for (int i = 1; i < argc; i++) {
    std::string arg = argv[i];
    if (arg.rfind("--global=", 0) == 0) {
      auto eq = arg.find('=', 9);
      runtime->global().setProperty(*runtime, arg.substr(9, eq - 9).c_str(), jsi::String::createFromUtf8(*runtime, arg.substr(eq + 1)));
      continue;
    }
    std::ifstream file(arg, std::ios::binary);
    std::stringstream contents;
    contents << file.rdbuf();
    try {
      runtime->evaluateJavaScript(std::make_shared<jsi::StringBuffer>(contents.str()), arg);
    } catch (jsi::JSIException &e) {
      std::cerr << arg << ": " << e.what() << std::endl;
      return 1;
    }
  }
  return 0;
}
