/*
 * Copyright (c) 2026 Christopher Guindon
 *
 * This program and the accompanying materials are made available
 * under the terms of the Eclipse Public License 2.0,
 * which is available at https://www.eclipse.org/legal/epl-2.0/.
 *
 * SPDX-License-Identifier: EPL-2.0
 */

import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

/**
 * A photographic stadium environment, prefiltered once at start-up and shared by every view.
 *
 * Why: the procedural environment (src/render/environment.ts) lights the scene with a sky dome and
 * floodlights, which gives correct directions but almost no detail. Every PBR material — the CC0
 * bodies, the kit shader, the ball, the posts — reads as flat plastic under it, because there is
 * nothing varied in the environment for them to reflect. A captured stadium HDRI supplies that
 * variation for one fixed cost: the PMREM prefilter runs once, and sampling it is free per frame.
 *
 * The file is Poly Haven's `orlando_stadium` (CC0, see docs/governance/third-party-assets.md), stored
 * at 1k. 1k is deliberate: the environment is sampled through a heavily blurred mip chain, so a 2k or
 * 4k source is close to invisible here while costing several megabytes on a phone's first load.
 *
 * Failure is not fatal: if the file is missing or will not parse, {@link stadiumEnvironment} stays
 * null and the caller keeps the procedural environment.
 */

/** The prefiltered environment, or null until (or unless) it loads. */
let stadiumEnv: THREE.Texture | null = null;

/** The shared stadium environment, if it has loaded. */
export function stadiumEnvironment(): THREE.Texture | null {
  return stadiumEnv;
}

/** Loads and prefilters the stadium HDRI once. Safe to call again; later calls return immediately. */
export async function preloadStadiumHdri(renderer: THREE.WebGLRenderer, url: string): Promise<void> {
  if (stadiumEnv) return;
  try {
    const equirect = await new RGBELoader().loadAsync(url);
    equirect.mapping = THREE.EquirectangularReflectionMapping;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const target = pmrem.fromEquirectangular(equirect);
    pmrem.dispose();
    equirect.dispose();
    stadiumEnv = target.texture;
  } catch {
    // No HDRI: the procedural environment stays in charge.
    stadiumEnv = null;
  }
}
