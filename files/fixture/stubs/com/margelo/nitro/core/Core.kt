package com.margelo.nitro.core

class Callback<F>(val fn: F)

operator fun <A> Callback<(A) -> Unit>.invoke(a: A) { fn(a) }

class Promise<T> {
  companion object {
    fun <T> resolved(value: T): Promise<T> = Promise()
    fun <T> rejected(error: Throwable): Promise<T> = Promise()
  }
}
