import * as THREE from './vendor/three.module.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { triangulate } from './geometry.js';
import { useGemRefraction } from './gem-material.js';

// Keep meshes in world space: the Assets shader's triangle texture stores
// world-space faces. Turning moves the camera, never the meshes or those faces.
export function createRenderer(events) {
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
  const scene=new THREE.Scene(),group=new THREE.Group();
  const camera=new THREE.OrthographicCamera(-3,3,3,-3,.01,50);
  let environment=null,disposed=false,width=0,height=0;
  renderer.debug.onShaderError=()=>{throw new Error('Crystal shader could not compile.');};
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,2));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0,0);
  scene.add(group,new THREE.AmbientLight(0xffffff,.4));
  const key=new THREE.DirectionalLight(0xffffff,.6);
  key.position.set(-5,4,7);scene.add(key,key.target);
  function makeEnvironment() {
    const generator=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();
    try {
      environment?.dispose();
      environment=generator.fromScene(room,.04);
      scene.environment=environment.texture;
    } finally {room.dispose();generator.dispose();}
  }
  // Replaced meshes are disposed after the next frame. Disposing them first would
  // discard the compiled shader they share, and recompiling makes sliders stutter.
  let retired=[];
  function retire() {
    for(const mesh of [...group.children]){group.remove(mesh);retired.push(mesh);}
  }
  function disposeRetired() {
    for(const mesh of retired){mesh.geometry.dispose();mesh.material.dispose();}
    retired=[];
  }
  const lost=event=>{event.preventDefault();if(!disposed)events.lost();};
  const restored=()=>{
    if(disposed)return;
    try {makeEnvironment();events.restored();} catch(error) {events.lost();}
  };
  renderer.domElement.addEventListener('webglcontextlost',lost);
  renderer.domElement.addEventListener('webglcontextrestored',restored);
  function dispose() {
    if(disposed)return;
    disposed=true;retire();disposeRetired();environment?.dispose();
    renderer.domElement.removeEventListener('webglcontextlost',lost);
    renderer.domElement.removeEventListener('webglcontextrestored',restored);
    renderer.dispose();
  }
  try {makeEnvironment();} catch(error) {dispose();throw error;}
  return {
    canvas:renderer.domElement,
    update(parts) {
      retire();
      for(const part of parts) {
        const geometry=new THREE.BufferGeometry();
        const positions=triangulate(part).flatMap(face=>face.flatMap(i=>part.vertices[i]));
        geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
        geometry.computeVertexNormals();
        const color=new THREE.Color().setRGB(...part.color);
        const material=new THREE.MeshPhysicalMaterial({
          color,metalness:0,roughness:.06,transmission:.94,thickness:1.2,
          ior:1.76,envMapIntensity:1.5,side:THREE.FrontSide,flatShading:true
        });
        // Attach before shader setup so failures are also covered by dispose().
        group.add(new THREE.Mesh(geometry,material));
        useGemRefraction(material,part,1.1);
      }
    },
    draw(angle,w,h,fit) {
      if(disposed || fit.scale<=0 || renderer.getContext().isContextLost())return;
      if(w!==width || h!==height){renderer.setSize(w,h,false);width=w;height=h;}
      const pitch=25*Math.PI/180,center=new THREE.Vector3(0,1.08/Math.cos(pitch),0);
      // Same turn direction and ground-relative projection as the SVG fallback.
      camera.position.copy(center).add(new THREE.Vector3(-Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(12));
      camera.lookAt(center);
      camera.left=-w/(2*fit.scale);camera.right=-camera.left;
      camera.top=h/(2*fit.scale);camera.bottom=-camera.top;
      camera.updateProjectionMatrix();
      renderer.render(scene,camera);
      disposeRetired();
    },
    dispose
  };
}
