const topo=require('topojson-client'),fs=require('fs');
for (const r of ['50m','10m']){const t=JSON.parse(fs.readFileSync(`node_modules/world-atlas/land-${r}.json`));
const g=topo.feature(t,t.objects.land);const rings=[];
for(const f of (g.features||[g])){const geom=f.geometry;const polys=geom.type==='Polygon'?[geom.coordinates]:geom.coordinates;for(const p of polys)for(const ring of p)rings.push(ring.map(c=>[+c[0].toFixed(4),+c[1].toFixed(4)]));}
fs.writeFileSync(`../land-${r}.json`,JSON.stringify(rings));console.log(r,rings.length);}
