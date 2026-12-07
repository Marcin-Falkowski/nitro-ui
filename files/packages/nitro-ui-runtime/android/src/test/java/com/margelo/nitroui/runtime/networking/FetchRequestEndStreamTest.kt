package com.margelo.nitroui.runtime.networking

import android.os.Looper
import com.margelo.nitro.core.RuntimeResources
import com.margelo.nitro.networking.FetchRequest
import java.lang.reflect.Field
import java.lang.reflect.Method
import java.nio.ByteBuffer
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.LooperMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
@LooperMode(LooperMode.Mode.PAUSED)
class FetchRequestEndStreamTest {
  @After
  fun tearDown() {
    RuntimeResources.close()
    shadowOf(Looper.getMainLooper()).idle()
  }

  @Test
  fun endStreamDeliversPendingAccumulatedBytesBeforeEof() {
    RuntimeResources.setActive(true)
    val contentResolverClass = Class.forName("com.margelo.nitro.networking.FakeContentResolver")
    val contentResolver = contentResolverClass.getDeclaredConstructor().newInstance() as android.content.ContentResolver
    val constructor = FetchRequest::class.java.getDeclaredConstructor(String::class.java, Class.forName("com.margelo.nitro.core.Promise"), android.content.ContentResolver::class.java)
    constructor.isAccessible = true
    val request = constructor.newInstance("https://example.com", null, contentResolver)

    val bytesField = field("bytes")
    val accumulator = bytesField.get(request)
    checkNotNull(accumulator)
    val didRead = accumulator.javaClass.getDeclaredMethod("didRead", ByteBuffer::class.java).apply { isAccessible = true }

    val source = ByteBuffer.allocateDirect(5)
    source.put("hello".toByteArray())
    source.flip()
    didRead.invoke(accumulator, source)

    field("readingIntoAccumulator").setBoolean(request, true)

    var delivered: Result<ByteBuffer?>? = null
    val latch = CountDownLatch(1)
    setChunkReader(request) {
      delivered = it
      latch.countDown()
    }

    endStream(request, Result.success(null))

    assertTrue("reader callback timed out", latch.await(1, TimeUnit.SECONDS))
    val result = delivered
    assertNotNull(result)
    assertTrue(result!!.isSuccess)
    val chunk = result.getOrNull()
    assertNotNull(chunk)
    val out = ByteArray(chunk!!.remaining())
    chunk.get(out)
    assertEquals("hello", String(out))
    assertFalse(field("readingIntoAccumulator").getBoolean(request))
    assertNull(bytesField.get(request))
  }

  private fun endStream(request: Any, result: Result<ByteBuffer?>) {
    val method: Method = FetchRequest::class.java.getDeclaredMethod("endStream", Result::class.java)
    method.isAccessible = true
    method.invoke(request, result)
  }

  private fun setChunkReader(request: Any, reader: (Result<ByteBuffer?>) -> Unit) {
    @Suppress("UNCHECKED_CAST")
    field("chunkReader").set(request, reader as Any)
  }

  private fun field(name: String): Field =
    FetchRequest::class.java.getDeclaredField(name).apply { isAccessible = true }
}
