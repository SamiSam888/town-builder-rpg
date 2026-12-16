// Keep Phaser's browser dependencies out of the Node smoke test.
export function resolve(specifier, context, nextResolve) {
  if (specifier === 'phaser') {
    return { shortCircuit: true, url: new URL('./phaser-stub.mjs', import.meta.url).href };
  }
  return nextResolve(specifier, context);
}
