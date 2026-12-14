/**
 * Real DC Nodal Analysis Circuit Solver (Norton-equivalent formulation + iterative Diode/LED convergence)
 * Solves arbitrary user-built circuits: series, parallel, series-parallel,
 * multiple batteries (same or opposing polarity), switches, bulbs, fans,
 * 3-color LEDs (real polarity!), piezo buzzers, resistors, conductors, insulators,
 * and detects short circuits cleanly.
 */

export const COMPONENT_SPECS = {
  battery: {
    label: 'ถ่านไฟฉาย (1.5V)',
    short: 'ถ่าน 1.5V',
    voltage: 1.5,
    resistance: 0.3,
    emoji: '🔋',
  },
  bulb: {
    label: 'หลอดไฟฟ้า',
    short: 'หลอดไฟ',
    resistance: 3.0,
    emoji: '💡',
  },
  led_red: {
    label: 'LED สีแดง',
    short: 'LED แดง',
    resistance: 3.8,
    isLed: true,
    ledColor: '#EF4444',
    ledGlow: '#FCA5A5',
    emoji: '🔴',
  },
  led_green: {
    label: 'LED สีเขียว',
    short: 'LED เขียว',
    resistance: 3.8,
    isLed: true,
    ledColor: '#22C55E',
    ledGlow: '#86EFAC',
    emoji: '🟢',
  },
  led_blue: {
    label: 'LED สีน้ำเงิน',
    short: 'LED น้ำเงิน',
    resistance: 3.8,
    isLed: true,
    ledColor: '#3B82F6',
    ledGlow: '#93C5FD',
    emoji: '🔵',
  },
  buzzer: {
    label: 'ออดไฟฟ้า (Buzzer)',
    short: 'ออดไฟฟ้า',
    resistance: 4.5,
    emoji: '🔔',
  },
  motor: {
    label: 'พัดลมมอเตอร์จิ๋ว',
    short: 'พัดลมจิ๋ว',
    resistance: 3.5,
    emoji: '🌀',
  },
  switch: {
    label: 'สวิตช์เปิด-ปิด',
    short: 'สวิตช์',
    resistance: 0.03,
    emoji: '🔌',
  },
  resistor: {
    label: 'ตัวต้านทาน (6Ω)',
    short: 'ตัวต้านทาน',
    resistance: 6.0,
    emoji: '🎛️',
  },
  conductor: {
    label: 'คลิปโลหะ (ตัวนำ)',
    short: 'ตัวนำไฟฟ้า',
    resistance: 0.06,
    emoji: '📎',
  },
  insulator: {
    label: 'ยางลบ (ฉนวน)',
    short: 'ฉนวนไฟฟ้า',
    resistance: Infinity,
    emoji: '🩷',
  },
};

const WIRE_RESISTANCE = 0.02;

function solveLinearSystem(A, b) {
  const n = b.length;
  if (n === 0) return [];

  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let maxRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > maxVal) {
        maxVal = v;
        maxRow = r;
      }
    }

    if (maxVal < 1e-12) continue;

    if (maxRow !== col) {
      const tmp = M[col];
      M[col] = M[maxRow];
      M[maxRow] = tmp;
    }

    const pivot = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      if (Math.abs(factor) < 1e-15) continue;
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    if (Math.abs(M[r][r]) < 1e-12) {
      x[r] = 0;
      continue;
    }
    let sum = M[r][n];
    for (let c = r + 1; c < n; c++) {
      sum -= M[r][c] * x[c];
    }
    x[r] = sum / M[r][r];
  }

  return x;
}

function runNodalPass(components, wires, blockedLedIds) {
  const edges = [];
  const adj = new Map();

  const ensureNode = (id) => {
    if (!adj.has(id)) adj.set(id, []);
  };

  components.forEach((c) => {
    const t0 = `${c.id}:0`;
    const t1 = `${c.id}:1`;
    ensureNode(t0);
    ensureNode(t1);

    const spec = COMPONENT_SPECS[c.type];
    if (!spec) return;
    if (c.type === 'insulator') return;
    if (c.type === 'switch' && !c.closed) return;
    if (blockedLedIds.has(c.id)) return; // reverse-biased LED blocks current!

    const R = spec.resistance;
    if (!Number.isFinite(R) || R <= 0) return;

    const g = 1 / R;
    edges.push({
      id: c.id,
      kind: 'component',
      type: c.type,
      a: t0,
      b: t1,
      g,
      r: R,
      isBattery: c.type === 'battery',
      emf: c.type === 'battery' ? spec.voltage : 0,
    });
    adj.get(t0).push(t1);
    adj.get(t1).push(t0);
  });

  wires.forEach((w) => {
    ensureNode(w.from);
    ensureNode(w.to);
    if (w.from === w.to) return;
    const g = 1 / WIRE_RESISTANCE;
    edges.push({
      id: w.id,
      kind: 'wire',
      a: w.from,
      b: w.to,
      g,
      r: WIRE_RESISTANCE,
      isBattery: false,
      emf: 0,
    });
    adj.get(w.from).push(w.to);
    adj.get(w.to).push(w.from);
  });

  const visited = new Set();
  const nodeVoltages = {};

  for (const startNode of adj.keys()) {
    if (visited.has(startNode)) continue;

    const compNodes = [];
    const queue = [startNode];
    visited.add(startNode);
    while (queue.length > 0) {
      const cur = queue.shift();
      compNodes.push(cur);
      for (const nxt of adj.get(cur) || []) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }

    if (compNodes.length <= 1) {
      nodeVoltages[startNode] = 0;
      continue;
    }

    const nodeIndex = new Map();
    compNodes.forEach((nid, idx) => nodeIndex.set(nid, idx));

    const n = compNodes.length - 1;
    const G = Array.from({ length: n }, () => new Array(n).fill(0));
    const I = new Array(n).fill(0);

    edges.forEach((e) => {
      if (!nodeIndex.has(e.a) || !nodeIndex.has(e.b)) return;
      const ia = nodeIndex.get(e.a);
      const ib = nodeIndex.get(e.b);

      if (ia > 0) G[ia - 1][ia - 1] += e.g;
      if (ib > 0) G[ib - 1][ib - 1] += e.g;
      if (ia > 0 && ib > 0) {
        G[ia - 1][ib - 1] -= e.g;
        G[ib - 1][ia - 1] -= e.g;
      }

      if (e.isBattery) {
        const isrc = e.emf * e.g;
        if (ib > 0) I[ib - 1] += isrc;
        if (ia > 0) I[ia - 1] -= isrc;
      }
    });

    const sol = solveLinearSystem(G, I);
    nodeVoltages[compNodes[0]] = 0;
    for (let idx = 1; idx < compNodes.length; idx++) {
      nodeVoltages[compNodes[idx]] = sol[idx - 1] || 0;
    }
  }

  return nodeVoltages;
}

export function solveCircuit(components, wires) {
  // Iterative LED convergence:
  // Phase A: converge reverse-biased LEDs first so a falsely backward-conducting LED
  // cannot pull down and mistakenly cut off a forward-biased LED.
  const ledComponents = components.filter((c) => COMPONENT_SPECS[c.type]?.isLed);
  const maxPasses = ledComponents.length + 1;
  const reversedLedIds = new Set();
  const cutoffLedIds = new Set();
  const blockedLedIds = new Set();

  let nodeVoltages = runNodalPass(components, wires, blockedLedIds);

  for (let pass = 0; pass < maxPasses; pass++) {
    let addedReverse = false;
    ledComponents.forEach((c) => {
      if (blockedLedIds.has(c.id)) return;
      const va = nodeVoltages[`${c.id}:0`] ?? 0;
      const vb = nodeVoltages[`${c.id}:1`] ?? 0;
      if (va - vb < -0.05) {
        reversedLedIds.add(c.id);
        blockedLedIds.add(c.id);
        addedReverse = true;
      }
    });
    if (!addedReverse) break;
    nodeVoltages = runNodalPass(components, wires, blockedLedIds);
  }

  // Phase B: block sub-threshold forward LEDs (Vf < 0.45V) so unlit LEDs do not
  // draw phantom Ohmic current, and catch any newly reverse-biased LEDs.
  for (let pass = 0; pass < maxPasses; pass++) {
    let addedBlock = false;
    ledComponents.forEach((c) => {
      if (blockedLedIds.has(c.id)) return;
      const va = nodeVoltages[`${c.id}:0`] ?? 0;
      const vb = nodeVoltages[`${c.id}:1`] ?? 0;
      const vf = va - vb;
      if (vf < -0.05) {
        reversedLedIds.add(c.id);
        blockedLedIds.add(c.id);
        addedBlock = true;
      } else if (vf < 0.45) {
        cutoffLedIds.add(c.id);
        blockedLedIds.add(c.id);
        addedBlock = true;
      }
    });
    if (!addedBlock) break;
    nodeVoltages = runNodalPass(components, wires, blockedLedIds);
  }

  const componentResults = {};
  const rawSignedCurrents = {};
  const wireResults = {};
  const shortCircuitIds = new Set();

  components.forEach((c) => {
    const va = nodeVoltages[`${c.id}:0`] ?? 0;
    const vb = nodeVoltages[`${c.id}:1`] ?? 0;
    const vDrop = vb - va;
    const vForward = va - vb; // Anode(0) - Cathode(1)
    const spec = COMPONENT_SPECS[c.type];

    let current = 0;
    if (c.type === 'battery') {
      current = (spec.voltage - vDrop) / spec.resistance;
      if ((Math.abs(current) > 2.4 && Math.abs(vDrop) < 0.65) || current < -2.0) {
        shortCircuitIds.add(c.id);
      }
    } else if (
      c.type === 'insulator' ||
      (c.type === 'switch' && !c.closed) ||
      blockedLedIds.has(c.id)
    ) {
      current = 0;
    } else if (spec && Number.isFinite(spec.resistance)) {
      current = (va - vb) / spec.resistance;
    }

    rawSignedCurrents[c.id] = current;

    const absV = Math.abs(vDrop);
    const absI = Math.abs(current);

    let brightness = 0;
    const isReversed = reversedLedIds.has(c.id);
    const isCutoff = cutoffLedIds.has(c.id);
    if (c.type === 'bulb') {
      brightness = absV < 0.18 ? 0 : Math.min(1, Math.pow(absV / 2.25, 0.85));
    } else if (spec?.isLed) {
      brightness = !isReversed && !isCutoff && vForward >= 0.45 ? Math.min(1, Math.pow(vForward / 1.9, 0.75)) : 0;
    }

    let motorSpeed = 0;
    if (c.type === 'motor' && absV >= 0.2) {
      const mag = Math.min(1.4, absV / 2.0);
      motorSpeed = current >= 0 ? mag : -mag;
    }

    const isBuzzing = c.type === 'buzzer' && absV >= 0.65;

    componentResults[c.id] = {
      voltage: Number(absV.toFixed(2)),
      signedVoltage: Number(vDrop.toFixed(2)),
      current: Number(absI.toFixed(2)),
      signedCurrent: Number(current.toFixed(3)),
      brightness,
      isLit: brightness > 0.05,
      isReversed,
      isOverbright: (c.type === 'bulb' || spec?.isLed) && !isReversed && brightness > 0 && absV >= 3.6,
      motorSpeed,
      isSpinning: Math.abs(motorSpeed) > 0.08,
      isBuzzing,
      isShortCircuit: shortCircuitIds.has(c.id),
    };
  });

  wires.forEach((w) => {
    const va = nodeVoltages[w.from] ?? 0;
    const vb = nodeVoltages[w.to] ?? 0;
    const signedCurrent = (va - vb) / WIRE_RESISTANCE;
    wireResults[w.id] = {
      signedCurrent,
      absCurrent: Math.abs(signedCurrent),
      hasFlow: Math.abs(signedCurrent) > 0.04,
      direction: signedCurrent >= 0 ? 1 : -1,
    };
  });

  const litLights = components.filter(
    (c) => (c.type === 'bulb' || COMPONENT_SPECS[c.type]?.isLed) && componentResults[c.id]?.isLit
  ).length;
  const totalLights = components.filter(
    (c) => c.type === 'bulb' || COMPONENT_SPECS[c.type]?.isLed
  ).length;
  const spinningMotors = components.filter(
    (c) => c.type === 'motor' && componentResults[c.id]?.isSpinning
  ).length;
  const activeBuzzers = components.filter(
    (c) => c.type === 'buzzer' && componentResults[c.id]?.isBuzzing
  ).length;

  // KCL Supernode totalCurrent:
  // Group terminals joined by near-zero-resistance paths (wires, closed switches, conductors)
  // into supernodes so series battery junctions cancel (+I - I = 0) instead of double-counting.
  const makeUnionFind = () => {
    const parent = new Map();
    const find = (x) => {
      if (!parent.has(x)) parent.set(x, x);
      let root = x;
      while (parent.get(root) !== root) root = parent.get(root);
      let cur = x;
      while (cur !== root) {
        const nxt = parent.get(cur);
        parent.set(cur, root);
        cur = nxt;
      }
      return root;
    };
    const union = (a, b) => {
      const ra = find(a);
      const rb = find(b);
      if (ra !== rb) parent.set(ra, rb);
    };
    return { find, union };
  };

  const superUF = makeUnionFind();
  const islandUF = makeUnionFind();

  components.forEach((c) => {
    const t0 = `${c.id}:0`;
    const t1 = `${c.id}:1`;
    superUF.find(t0);
    superUF.find(t1);
    islandUF.find(t0);
    islandUF.find(t1);

    const isZeroOhmPass =
      c.type === 'conductor' || (c.type === 'switch' && c.closed);
    if (isZeroOhmPass) {
      superUF.union(t0, t1);
    }

    const isConductingComponent =
      c.type !== 'insulator' &&
      !(c.type === 'switch' && !c.closed) &&
      !blockedLedIds.has(c.id);
    if (isConductingComponent) {
      islandUF.union(t0, t1);
    }
  });

  wires.forEach((w) => {
    superUF.union(w.from, w.to);
    islandUF.union(w.from, w.to);
  });

  const supernodeNet = new Map(); // superRoot -> net battery current injected
  const supernodePos = new Map(); // superRoot -> positive battery current injected (for pure short loops)
  const supernodeIsland = new Map(); // superRoot -> islandRoot
  const islandHasShort = new Set();

  components.forEach((c) => {
    if (c.type !== 'battery') return;
    const ib = rawSignedCurrents[c.id] || 0;
    const t0 = `${c.id}:0`;
    const t1 = `${c.id}:1`;
    const r0 = superUF.find(t0);
    const r1 = superUF.find(t1);
    const isl = islandUF.find(t0);

    supernodeIsland.set(r0, isl);
    supernodeIsland.set(r1, isl);

    // Positive ib leaves terminal :1 (+) and enters terminal :0 (-)
    supernodeNet.set(r1, (supernodeNet.get(r1) || 0) + ib);
    supernodeNet.set(r0, (supernodeNet.get(r0) || 0) - ib);

    if (ib > 0) {
      supernodePos.set(r1, (supernodePos.get(r1) || 0) + ib);
    } else if (ib < 0) {
      supernodePos.set(r0, (supernodePos.get(r0) || 0) - ib);
    }

    if (shortCircuitIds.has(c.id)) {
      islandHasShort.add(isl);
    }
  });

  const islandLoadCurrent = new Map();
  const islandMaxPosCurrent = new Map();

  for (const [sRoot, isl] of supernodeIsland.entries()) {
    const netI = supernodeNet.get(sRoot) || 0;
    if (netI > 0) {
      islandLoadCurrent.set(isl, (islandLoadCurrent.get(isl) || 0) + netI);
    }
    const posI = supernodePos.get(sRoot) || 0;
    if (posI > (islandMaxPosCurrent.get(isl) || 0)) {
      islandMaxPosCurrent.set(isl, posI);
    }
  }

  let totalCurrent = 0;
  const countedIslands = new Set(supernodeIsland.values());
  for (const isl of countedIslands) {
    const loadI = islandLoadCurrent.get(isl) || 0;
    if (islandHasShort.has(isl)) {
      totalCurrent += Math.max(loadI, islandMaxPosCurrent.get(isl) || 0);
    } else {
      totalCurrent += loadI;
    }
  }

  return {
    componentResults,
    wireResults,
    hasShortCircuit: shortCircuitIds.size > 0,
    shortCircuitIds: Array.from(shortCircuitIds),
    litBulbs: litLights,
    totalBulbs: totalLights,
    spinningMotors,
    activeBuzzers,
    totalCurrent: Number(totalCurrent.toFixed(2)),
  };
}
