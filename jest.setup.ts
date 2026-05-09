import '@testing-library/jest-dom'
import { ReadableStream, TransformStream, WritableStream } from 'stream/web'

// Polyfill Web Streams API for test environment (required by the `ai` SDK)
if (typeof globalThis.TransformStream === 'undefined') {
  Object.assign(globalThis, { ReadableStream, TransformStream, WritableStream })
}
