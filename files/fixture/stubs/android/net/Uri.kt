package android.net

class Uri private constructor(private val value: String) {
  fun normalizeScheme(): Uri = this
  override fun toString(): String = value
  companion object {
    fun parse(value: String): Uri = Uri(value)
  }
}
