import * as THREE from './vendor/three.module.js';
import { triangulate } from './geometry.js';

// Trace the actual cut surface: no extra facets, painted highlights or second model.
// The scene's studio environment supplies both reflections and transmitted light.
export function useGemRefraction(material, part, absorption=.45) {
 const triangles=triangulate(part),data=new Float32Array(triangles.length*12);
 triangles.forEach((face,i)=>face.forEach((index,j)=>data.set(part.vertices[index],i*12+j*4)));
 const texture=new THREE.DataTexture(data,3,triangles.length,THREE.RGBAFormat,THREE.FloatType);
 texture.needsUpdate=true;
 material.addEventListener('dispose',()=>texture.dispose());
 material.customProgramCacheKey=()=> 'cut-gem-refraction-v1';
 material.onBeforeCompile=shader=>{
  shader.uniforms.gemAbsorption={value:absorption};
  shader.uniforms.gemTriangles={value:texture};
  shader.uniforms.gemTriangleCount={value:triangles.length};
  shader.fragmentShader=shader.fragmentShader.replace('void main() {',`
   uniform sampler2D gemTriangles;
   uniform int gemTriangleCount;
   uniform float gemAbsorption;
   bool gemHit(vec3 origin,vec3 ray,out vec3 hit,out vec3 normal) {
    float closest=1e20;
    for(int i=0;i<gemTriangleCount;i++) {
     float row=(float(i)+.5)/float(gemTriangleCount);
     vec3 a=texture2D(gemTriangles,vec2(1.0/6.0,row)).xyz;
     vec3 b=texture2D(gemTriangles,vec2(.5,row)).xyz;
     vec3 c=texture2D(gemTriangles,vec2(5.0/6.0,row)).xyz;
     vec3 edge1=b-a,edge2=c-a,p=cross(ray,edge2);
     float determinant=dot(edge1,p);
     if(abs(determinant)<.000001)continue;
     vec3 t=origin-a;
     float u=dot(t,p)/determinant;
     if(u<0.0||u>1.0)continue;
     vec3 q=cross(t,edge1);
     float v=dot(ray,q)/determinant;
     if(v<0.0||u+v>1.0)continue;
     float distance=dot(edge2,q)/determinant;
     if(distance>.0001&&distance<closest){closest=distance;normal=normalize(cross(edge1,edge2));}
    }
    hit=origin+ray*closest;
    return closest<1e19;
   }
   vec3 gemLight(vec3 ray,float blur) {
    return textureCubeUV(envMap,envMapRotation*ray,blur).rgb*envMapIntensity;
   }
   vec3 gemTransmission(vec3 origin,vec3 incident,vec3 normal,float index,float blur,vec3 tint) {
    vec3 ray=refract(incident,normal,1.0/index);
    vec3 throughput=vec3(1.0),radiance=vec3(0.0);
    float f0=pow((index-1.0)/(index+1.0),2.0);
    for(int bounce=0;bounce<6;bounce++) {
     vec3 hit,faceNormal;
     if(!gemHit(origin+ray*.0002,ray,hit,faceNormal)){radiance+=throughput*gemLight(ray,blur);break;}
     throughput*=pow(max(tint,vec3(.001)),vec3(length(hit-origin)*gemAbsorption));
     // At the inside surface the normal must face back into the stone.
     if(dot(faceNormal,ray)>0.0)faceNormal=-faceNormal;
     vec3 exitRay=refract(ray,faceNormal,index);
     float fresnel=f0+(1.0-f0)*pow(1.0-max(0.0,dot(-ray,faceNormal)),5.0);
     if(dot(exitRay,exitRay)>.01){
      radiance+=throughput*(1.0-fresnel)*gemLight(exitRay,blur);
      throughput*=fresnel;
     }
     ray=reflect(ray,faceNormal);origin=hit;
     if(max(throughput.r,max(throughput.g,throughput.b))<.005)break;
    }
    // A restrained ambient transmission floor keeps fully trapped six-bounce
    // paths purple rather than black. Reflections still come from the room.
    return max(radiance, .12 * sqrt(tint));
   }
   void main() {`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <transmission_fragment>',`
   #ifdef USE_TRANSMISSION
    vec3 gemNormal=transformNormalByInverseViewMatrix(normal,viewMatrix);
    vec3 gemIncident=normalize(vec3(-viewMatrix[0][2],-viewMatrix[1][2],-viewMatrix[2][2]));
    vec3 throughGem=gemTransmission(vWorldPosition,gemIncident,gemNormal,material.ior,material.roughness,diffuse);
    material.transmissionAlpha=1.0;
    totalDiffuse=mix(totalDiffuse,throughGem,transmission);
   #endif
  `);
 };
}
