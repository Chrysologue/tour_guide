// Stable ids for list items while editing (used as React keys). Never sent to the server.
let counter = 0;

export function createLocalId() {
  counter += 1;
  return `local-${counter}`;
}
