import * as THREE_NS from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  mergeGeometries,
  toTrianglesDrawMode,
} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Stick Rōnin 3D — Modern Three.js 0.172.0 Runtime Bridge
 *
 * Calibrates Three.js 0.172.0 color management and MeshLambertMaterial irradiance
 * so existing art-directed Sumi-e shaders (inkstyle.js, zmodel.js, sumi(), trMat)
 * preserve 100% identical palette, shadows, and 3-tone luminance while running
 * on modern WebGL2 Three.js 0.172.0 without any r128 CDN dependencies.
 */
THREE_NS.ColorManagement.enabled = false;

// Calibrate Lambert diffuse irradiance to match direct (non-1/PI-darkened) light units
// used across index.html, shaders.html, editor.html, modelo.html, and models/inkstyle.js.
if (THREE_NS.ShaderChunk && THREE_NS.ShaderChunk.lights_lambert_pars_fragment) {
  THREE_NS.ShaderChunk.lights_lambert_pars_fragment =
    THREE_NS.ShaderChunk.lights_lambert_pars_fragment
      .replace(
        'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
        'reflectedLight.directDiffuse += ( PI * irradiance ) * BRDF_Lambert( material.diffuseColor );'
      )
      .replace(
        'reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
        'reflectedLight.indirectDiffuse += ( PI * irradiance ) * BRDF_Lambert( material.diffuseColor );'
      );
}

const THREE = Object.assign({}, THREE_NS, {
  GLTFLoader,
  BufferGeometryUtils: {
    mergeGeometries,
    toTrianglesDrawMode,
  },
});

const SRThree = {
  VERSION: THREE_NS.REVISION,

  /**
   * Configures a WebGLRenderer for raw sRGB Sumi-e color parity on Three.js 0.172.0.
   */
  configureRenderer(renderer) {
    renderer.outputColorSpace = THREE_NS.LinearSRGBColorSpace;
    renderer.toneMapping = THREE_NS.NoToneMapping;
    return renderer;
  },

  /**
   * Modern Three.js 0.172.0 replacement for removed `BufferAttribute.updateRange`.
   */
  updateBufferRange(attr, offset, count) {
    if (!attr) return;
    if (typeof attr.clearUpdateRanges === 'function') {
      attr.clearUpdateRanges();
      attr.addUpdateRange(offset, Math.max(0, count));
    }
    attr.needsUpdate = true;
  },

  /**
   * Safely disposes geometries and materials in a Three.js Object3D subtree.
   */
  disposeHierarchy(root) {
    if (!root) return;
    root.traverse((obj) => {
      if (obj.geometry && typeof obj.geometry.dispose === 'function') {
        obj.geometry.dispose();
      }
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && typeof m.dispose === 'function') m.dispose();
        }
      }
    });
  },
};

globalThis.THREE = THREE;
globalThis.SRThree = SRThree;

export { THREE, SRThree };
