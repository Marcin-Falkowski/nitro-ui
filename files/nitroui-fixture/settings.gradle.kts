pluginManagement {
  includeBuild("../packages/nitro-ui-cli/android/gradle-plugin")
  repositories { google(); mavenCentral(); gradlePluginPortal() }
}
dependencyResolutionManagement {
  repositories { google(); mavenCentral() }
}
rootProject.name = "nitroui-input-fixture"
include(":runtime")
val configDirectory = File(rootDir, "config").absolutePath
gradle.beforeProject {
  extensions.extraProperties.set("nitroUIConfigDirectory", configDirectory)
}
