import * as THREE from './vendor/three.module.js';

// Shared mesh triangulation; generator implementations load independently.
export function triangulate(part){
 const triangles=[];
 for(const face of part.faces){
  if(face.length===3){triangles.push(face);continue;}
  // Project a planar face to its dominant plane; Earcut handles concave gem tables.
  const normal=new THREE.Vector3();for(let i=0;i<face.length;i++){const p=part.vertices[face[i]],q=part.vertices[face[(i+1)%face.length]];normal.x+=(p[1]-q[1])*(p[2]+q[2]);normal.y+=(p[2]-q[2])*(p[0]+q[0]);normal.z+=(p[0]-q[0])*(p[1]+q[1]);}
  const axis=[Math.abs(normal.x),Math.abs(normal.y),Math.abs(normal.z)].indexOf(Math.max(Math.abs(normal.x),Math.abs(normal.y),Math.abs(normal.z)));
  const points=face.map(i=>new THREE.Vector2(...part.vertices[i].filter((_,j)=>j!==axis)));
  for(const indices of THREE.ShapeUtils.triangulateShape(points,[])){
   const ids=indices.map(i=>face[i]),[a,b,c]=ids.map(i=>new THREE.Vector3(...part.vertices[i]));
   if(b.sub(a).cross(c.sub(a)).dot(normal)<0)ids.reverse();triangles.push(ids);
  }
 }
 return triangles;
}
