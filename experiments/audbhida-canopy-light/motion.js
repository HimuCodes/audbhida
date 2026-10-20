const POSE_WIDTH = 256;
const MAX_NODES = 65535;

function validateMotion(motion) {
  if (!motion || motion.version !== 1 || !Array.isArray(motion.nodes) || motion.nodes.length < 1 || motion.nodes.length > MAX_NODES) {
    throw new TypeError('Expected version 1 motion metadata with 1–65,535 nodes.');
  }
  for (let index = 0; index < motion.nodes.length; index += 1) {
    const node = motion.nodes[index];
    if (!node || !Number.isInteger(node.parent) || (index === 0 ? node.parent !== -1 : node.parent < 0 || node.parent >= index)) {
      throw new TypeError(`Motion node ${index} has an invalid or non-topological parent.`);
    }
    if (!Array.isArray(node.pivot) || node.pivot.length !== 2 ||
        ![node.pivot[0], node.pivot[1], node.phase, node.frequency, node.amplitude].every(Number.isFinite) ||
        node.frequency < 0 || node.amplitude < 0) {
      throw new TypeError(`Motion node ${index} has invalid transform parameters.`);
    }
  }
  for (const [name, ids] of [['woodNodeIds', motion.woodNodeIds], ['leafNodeIds', motion.leafNodeIds]]) {
    if (!(ids instanceof Uint16Array)) throw new TypeError(`motion.${name} must be a Uint16Array.`);
    for (const nodeId of ids) if (nodeId >= motion.nodes.length) throw new RangeError(`motion.${name} references missing node ${nodeId}.`);
  }
  return motion;
}

export function createPoseState(motion) {
  validateMotion(motion);
  const height = Math.ceil(motion.nodes.length / POSE_WIDTH);
  const data = new Float32Array(POSE_WIDTH * height * 4);
  for (let index = 0; index < motion.nodes.length; index += 1) data[index * 4] = 1;
  return { data, width: POSE_WIDTH, height };
}

export function updatePose(state, motion, time, wind) {
  if (!motion || motion.version !== 1 || !Array.isArray(motion.nodes) || motion.nodes.length < 1 || motion.nodes.length > MAX_NODES ||
      !state || state.width !== POSE_WIDTH || state.height !== Math.ceil(motion.nodes.length / POSE_WIDTH) ||
      !(state.data instanceof Float32Array) || state.data.length !== state.width * state.height * 4) {
    throw new TypeError('Pose state dimensions do not match motion metadata.');
  }
  if (!Number.isFinite(time) || !Number.isFinite(wind)) throw new TypeError('Pose time and wind must be finite.');
  const amount = Math.max(0, Math.min(1, wind));
  const data = state.data;
  data.fill(0);
  data[0] = 1;
  for (let index = 1; index < motion.nodes.length; index += 1) {
    const node = motion.nodes[index];
    const parentOffset = node.parent * 4;
    const parentCos = data[parentOffset];
    const parentSin = data[parentOffset + 1];
    const parentTx = data[parentOffset + 2];
    const parentTy = data[parentOffset + 3];
    const angle = Math.sin(time * node.frequency + node.phase) * node.amplitude * amount;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const [pivotX, pivotY] = node.pivot;
    const localTx = pivotX - cos * pivotX + sin * pivotY;
    const localTy = pivotY - sin * pivotX - cos * pivotY;
    const offset = index * 4;
    data[offset] = parentCos * cos - parentSin * sin;
    data[offset + 1] = parentSin * cos + parentCos * sin;
    data[offset + 2] = parentCos * localTx - parentSin * localTy + parentTx;
    data[offset + 3] = parentSin * localTx + parentCos * localTy + parentTy;
  }
  return data;
}

export function transformPoint(data, nodeId, point) {
  if (!(data instanceof Float32Array) || !Number.isInteger(nodeId) || nodeId < 0 || nodeId * 4 + 3 >= data.length ||
      !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite)) {
    throw new TypeError('Expected a pose Float32Array, valid node id, and finite [x,y] point.');
  }
  const offset = nodeId * 4;
  const cos = data[offset];
  const sin = data[offset + 1];
  return [cos * point[0] - sin * point[1] + data[offset + 2],
    sin * point[0] + cos * point[1] + data[offset + 3]];
}
