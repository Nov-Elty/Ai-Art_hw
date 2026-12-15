import { layout } from './data/layout.js';

export function asset(path) {
  if (!path) return '';
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  return import.meta.env.BASE_URL + path.replace(/^\//,'');
}
export const structures = [...layout.columns.map(s => ({...s, style:'column'})), ...layout.fixtures];

export function wallMount({wall, along = .5, y = 1.6, side = 1, offset = 0}) {
  const path = layout.walls.find(item => item.id === wall);
  if (!path) throw new Error('未知展墙 ' + wall);
  const lengths = path.points.slice(1).map(([x,z], i) => Math.hypot(x-path.points[i][0], z-path.points[i][1]));
  let distance = lengths.reduce((a,b) => a+b,0) * Math.max(0,Math.min(1,along));
  const i = lengths.findIndex(length => {
    if (distance <= length) return true;
    distance -= length;
    return false;
  });
  const j = i < 0 ? lengths.length-1 : i;
  const [a,b] = path.points.slice(j,j+2);
  const [dx,dz] = [(b[0]-a[0])/lengths[j], (b[1]-a[1])/lengths[j]];
  const [nx,nz] = [-dz*side,dx*side];
  const shift = path.thickness/2 + .014 + offset;
  return {
    position: [a[0]+dx*distance+nx*shift, y, a[1]+dz*distance+nz*shift],
    yaw: Math.atan2(nx,nz)
  };
}

export function inside(x,z,points) {
  let result = false;
  for (let i=0,j=points.length-1; i<points.length; j=i++) {
    const [ax,az]=points[i], [bx,bz]=points[j];
    if ((az > z) !== (bz > z) && x < (bx-ax)*(z-az)/(bz-az)+ax) result = !result;
  }
  return result;
}

const segments = layout.walls.flatMap(wall => wall.points.slice(1).map((b,i) => {
  const a = wall.points[i], dx = b[0]-a[0], dz = b[1]-a[1], length2 = dx*dx+dz*dz;
  return {a,dx,dz,length2,radius2:(wall.thickness/2+layout.radius)**2};
}));
const boxes = structures.map(item => ({...item, cos:Math.cos(item.angle ?? 0), sin:Math.sin(item.angle ?? 0)}));

export function canStand(x,z) {
  const [a,b] = layout.bounds, r = layout.radius;
  if (!Number.isFinite(x) || !Number.isFinite(z) || x<a[0]+r || x>b[0]-r || z<a[1]+r || z>b[1]-r) return false;
  if (layout.enclosed.some(poly => inside(x,z,poly))) return false;
  if (segments.some(({a,dx,dz,length2,radius2}) => {
    const u=x-a[0], v=z-a[1], t=Math.min(1,Math.max(0,(u*dx+v*dz)/length2));
    return (u-t*dx)**2+(v-t*dz)**2 < radius2;
  })) return false;
  return !boxes.some(({at,dimensions,cos,sin}) => {
    const dx=x-at[0], dz=z-at[1], u=dx*cos-dz*sin, v=dx*sin+dz*cos;
    return Math.max(0, Math.abs(u)-dimensions[0]/2)**2 + Math.max(0, Math.abs(v)-dimensions[2]/2)**2 < r*r;
  });
}

export function step(position, dx, dz) {
  const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.07));
  const x=dx/count, z=dz/count;
  for (let i=0;i<count;i++) {
    if (canStand(position.x+x,position.z)) position.x+=x;
    if (canStand(position.x,position.z+z)) position.z+=z;
  }
}

export function areaAt(x,z) {
  if (z>=layout.doors[0].a[1]) return 'corridor';
  const [entrance,remembrance,art,notes]=layout.areas;
  if (x>=notes.a[0]) return notes.id;
  if (x>=pointOnDiagonal(z)) return art.id;
  return x>=remembrance.a[0]?remembrance.id:entrance.id;
}

export const diagonal=[
  layout.walls.find(w=>w.id==='third-diagonal-north').points.at(-1),
  layout.walls.find(w=>w.id==='third-diagonal-south').points[0]
];
function pointOnDiagonal(z) {
  const [a,b]=diagonal;
  return a[0]+(b[0]-a[0])*Math.min(1,Math.max(0,(z-a[1])/(b[1]-a[1])));
}
