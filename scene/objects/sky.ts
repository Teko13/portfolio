import * as THREE from 'three';
import { rand, TAU } from '../lib/strokes';

/** Étoiles et Terre : la seule profondeur naturelle du site. */
export function createSky(mobile: boolean) {
  const group = new THREE.Group(), n = mobile ? 420 : 900, r = rand(11), pos = new Float32Array(n * 3), s = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * 46; pos[i * 3 + 1] = (r() - 0.5) * 34; pos[i * 3 + 2] = -14 - r() * 14; s[i] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uO: { value: 0 }, uT: { value: 0 }, uD: { value: 1 }, uY: { value: 0 } },
    vertexShader: 'attribute float aS; uniform float uT; uniform float uD; uniform float uY; varying float vA; void main(){ vec3 p = position; p.y = mod(p.y - uY * (.5 + aS * .5) + 17., 34.) - 17.; vA = (.25 + .75 * aS * aS) * (.75 + .25 * sin(uT * (.6 + aS * 1.7) + aS * 60.)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); gl_PointSize = uD * (1. + 2.4 * aS * aS); }',
    fragmentShader: 'uniform float uO; varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(.91, .92, 1.), uO * vA * smoothstep(.5, .18, d)); }' });
  const stars = new THREE.Points(g, m); stars.frustumCulled = false; stars.renderOrder = -5; group.add(stars);
  const R = 24, eg = new THREE.SphereGeometry(R, 128, 96), em = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vO; void main(){ vO = normalize(position); vN = normalize(normalMatrix * normal); vec4 w = modelViewMatrix * vec4(position, 1.); vV = normalize(-w.xyz); gl_Position = projectionMatrix * w; }',
    fragmentShader: `uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vO;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); }
      float n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float fb(vec3 p){ return n(p) * .5 + n(p * 2.1) * .25 + n(p * 4.3) * .13 + n(p * 8.7) * .07; }
      void main(){
        float ndv = max(dot(vN, vV), 0.), rim = pow(1. - ndv, 3.2), a = uT * .004; vec3 q = vec3(vO.x * cos(a) - vO.z * sin(a), vO.y, vO.x * sin(a) + vO.z * cos(a));
        float land = smoothstep(.5, .56, fb(q * 7.)), cloud = smoothstep(.5, .72, fb(q * 13. + 4.)), sun = smoothstep(-.35, .75, dot(vN, normalize(vec3(-.5, .75, .35))));
        vec3 c = mix(vec3(.02, .045, .15), vec3(.075, .12, .3), land); c = mix(c, vec3(.52, .58, .82), cloud * .5); c *= .25 + sun * .85;
        c += vec3(.36, .44, .95) * rim * (.35 + sun) * 1.1 + vec3(.8, .84, 1.) * pow(rim, 3.) * sun * .8; gl_FragColor = vec4(c, 1.);
      }` });
  const earth = new THREE.Mesh(eg, em); earth.rotation.x = 0.4; group.add(earth);
  return {
    group,
    update(stars01: number, alt: number, t: number, dpr: number, drift: number) { m.uniforms.uO.value = stars01; m.uniforms.uT.value = t; m.uniforms.uD.value = dpr * 1.35; m.uniforms.uY.value = drift; stars.visible = stars01 > 0.01; em.uniforms.uT.value = t; const up = 1 - (1 - alt) ** 2; earth.visible = alt > 0.02; earth.position.set(0, -R - (mobile ? 3.05 : 1.62) - (1 - up) * 9, -5.5); },
    dispose() { g.dispose(); m.dispose(); eg.dispose(); em.dispose(); },
  };
}
export type Sky = ReturnType<typeof createSky>;

/** La sphère d'un projet : elle naît dans le cercle, puis avale l'écran. */
export function createGate() {
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, uniforms: { uC: { value: new THREE.Color() }, uF: { value: 1 } }, vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-w.xyz); gl_Position = projectionMatrix * w; }', fragmentShader: 'uniform vec3 uC; uniform float uF; varying vec3 vN; varying vec3 vV; void main(){ float d = dot(normalize(vN), vV), l = dot(normalize(vN), normalize(vec3(-.45, .7, .6))); vec3 c = uC + uF * (.16 * smoothstep(.55, 1., l) - .14 * smoothstep(.1, -.8, l)) + uF * .1 * pow(1. - max(d, 0.), 3.); gl_FragColor = vec4(c, 1.); }' });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 72, 54), mat); mesh.renderOrder = -10; mesh.frustumCulled = false; mesh.visible = false;
  return { mesh, dispose() { mat.dispose(); mesh.geometry.dispose(); } };
}
export { TAU };
