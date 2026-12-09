plugins {
  id("com.android.library")
  id("com.margelo.nitroui")
}
android {
  namespace = "com.example.nitrouifixture"
  compileSdk = 36
}
// The release variant needs an externalNativeBuild (checkNotNull in the plugin); this fixture only exercises debug.
androidComponents {
  beforeVariants(selector().withBuildType("release")) { it.enable = false }
}
