/**
 * 16Bit PCM data stream that will post a message when a ring buffer with a size
 * of the input parameter `bufferSize` completes a full cycle
 */
class PCMStream extends AudioWorkletProcessor {
  /** Ring buffer of audio data */
  buffer;
  /** Current index of the ring buffer */
  pointer;

  constructor(config) {
    super(config);
    // Buffer size in bytes
    const bufferSize = config.parameterData.bufferSize;
    this.buffer = new Int16Array(bufferSize);
    this.pointer = 0;
  }

  process(inputs) {
    const input = inputs[0];
    // Ensure input is a stereo signal
    if (input && input.length === 2) {
      const left = input[0];
      const right = input[1];
      const frameCount = left.length;
      const buf = this.buffer;
      const len = buf.length;
      let ptr = this.pointer;

      for (let i = 0; i < frameCount; i++) {
        // Clamp and convert left channel directly into ring buffer
        let sL = left[i];
        if (sL > 1) sL = 1;
        else if (sL < -1) sL = -1;
        buf[ptr++] = sL < 0 ? sL * 0x8000 : sL * 0x7fff;

        // Clamp and convert right channel directly into ring buffer
        let sR = right[i];
        if (sR > 1) sR = 1;
        else if (sR < -1) sR = -1;
        buf[ptr++] = sR < 0 ? sR * 0x8000 : sR * 0x7fff;

        if (ptr >= len) {
          ptr = 0;
          // Copy and transfer ArrayBuffer to avoid structured-clone overhead
          const copy = new Int16Array(buf);
          this.port.postMessage(copy.buffer, [copy.buffer]);
        }
      }
      this.pointer = ptr;
    }
    return true;
  }
}

registerProcessor("pcm-stream", PCMStream);
