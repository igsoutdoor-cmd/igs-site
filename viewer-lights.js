import {
  CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Vector3,
} from './assets/vendor/three-awning-0.183.2.min.js';

export function makeLightSpill(width, depth, floor = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  const glow = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, '#ffd29a80');
  glow.addColorStop(.55, '#ffca7b3b');
  glow.addColorStop(1, '#ffca7b00');
  context.fillStyle = glow;
  context.fillRect(0, 0, 128, 128);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const spill = new Mesh(new PlaneGeometry(width * 1.1, depth * 1.08),
    new MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  spill.rotation.x = -Math.PI / 2;
  spill.position.y = floor + .001;
  return spill;
}

// Local warm falloff on the deck, furniture, guests and adjacent wall.
// Keep the sky, city and garden outside the illuminated area. The compact
// Three bundle has no PointLight; use the same soft footprint on all surfaces.
export function installLightPool(root, kind, floor, night) {
  const narrow = kind === 'window';
  const terrace = kind === 'open' || kind === 'cassette';
  const power = { value: 0 };
  const center = { value: new Vector3(0, floor + .75, terrace ? 1.1 : narrow ? .35 : 0) };
  const radius = { value: new Vector3(terrace ? .38 : narrow ? .52 : .43, .34, narrow ? .71 : .51) };
  const materials = new Set();
  root.traverse(node => {
    if (node.material?.isMeshStandardMaterial) materials.add(node.material);
  });
  for (const mat of materials) {
    mat.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, { lampStrength: power, lampCenter: center, lampRadius: radius });
      shader.vertexShader = 'varying vec3 terracePosition;\n' + shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        terracePosition = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );
      shader.fragmentShader = `varying vec3 terracePosition;
        uniform float lampStrength;
        uniform vec3 lampCenter;
        uniform vec3 lampRadius;
      ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 lampDistance = abs(terracePosition - lampCenter) * lampRadius;
        float falloff = 1.0 - smoothstep(.32, 1.26, length(lampDistance));
        outgoingLight += diffuseColor.rgb * vec3(1.0,.65,.34) * falloff * lampStrength;
        #include <opaque_fragment>`);
    };
  }
  return on => { power.value = on ? (night ? .83 : .29) : 0; };
}
