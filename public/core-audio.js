class CoreInput extends AudioWorkletProcessor {
  constructor() {
    super();
    this.frame = new Float32Array(512);
    this.offset = 0;
  }
  process(inputs) {
    const samples = inputs[0][0];
    if (samples)
      for (const sample of samples) {
        this.frame[this.offset++] = sample;
        if (this.offset === this.frame.length) {
          this.port.postMessage(this.frame);
          this.offset = 0;
        }
      }
    return true;
  }
}
registerProcessor("core-input", CoreInput);
