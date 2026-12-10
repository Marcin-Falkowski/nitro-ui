set -e
mkdir -p Fixture/Sources/Fitter
SRC=packages/nitro-ui-navigation/Sources/NitroUINavigation/HybridNavigationScreen.swift
{ echo 'import UIKit'; echo 'public enum Fitter {'; awk '/private static func fittedTabBarIcon/{f=1} f{print} f&&/^  }$/{exit}' "$SRC" | sed 's/private static func/public static func/'; echo '}'; } > Fixture/Sources/Fitter/Fitter.swift
cat Fixture/Sources/Fitter/Fitter.swift
grep -q 'fittedTabBarIcon' Fixture/Sources/Fitter/Fitter.swift